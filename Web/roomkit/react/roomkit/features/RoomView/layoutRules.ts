/**
 * Layout rules for the room stage, kept free of React so they can be tested on their own:
 * who comes first, who holds the speaker picture, how big a tile is, and how the phone
 * gallery pages its streams.
 */
import { DeviceStatus, RoomParticipantRole } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';

/** RoomView templates owned by RoomKit-next (not AtomicX). */
export enum RoomLayoutTemplate {
  GridLayout = 'gridLayout',
  CinemaLayout = 'cinemaLayout',
  SidebarLayout = 'sidebarLayout',
  /** One stream: share, then speaker, then self. Not offered by LayoutButton. */
  SingleLayout = 'singleLayout',
}

/**
 * Display order of camera tiles. Earlier rules rank first; a participant matching a rule
 * goes before one that does not, and ties fall through to the next rule.
 */
export function createParticipantComparator(localUserId: string) {
  const sortRules: ((participant: RoomParticipant) => boolean)[] = [
    participant => participant.role === RoomParticipantRole.Owner,
    participant => participant.userId === localUserId,
    participant => participant.role === RoomParticipantRole.Admin,
    participant => participant.screenShareStatus === DeviceStatus.On,
    participant => participant.cameraStatus === DeviceStatus.On && participant.microphoneStatus === DeviceStatus.On,
    participant => participant.cameraStatus === DeviceStatus.On,
    participant => participant.microphoneStatus === DeviceStatus.On,
  ];

  return (a: RoomParticipant, b: RoomParticipant) => {
    for (const matches of sortRules) {
      const order = Number(matches(b)) - Number(matches(a));
      if (order !== 0) {
        return order;
      }
    }
    return 0;
  };
}

/** Silence grace for the current speaker before the picture may move to someone else. */
const SPEAKER_HOLD = 1000;

export interface SpeakerState {
  /** Empty until anyone speaks. */
  speakerId: string;
  /** When the current speaker was last heard, in milliseconds. */
  lastHeardAt: number;
}

function findLoudestId(volumes: Map<string, number>): string {
  let loudestId = '';
  let loudest = 0;
  volumes.forEach((volume, userId) => {
    if (volume > loudest) {
      loudest = volume;
      loudestId = userId;
    }
  });
  return loudestId;
}

/**
 * The next speaker after a volume report. The current speaker keeps the picture while
 * audible and through SPEAKER_HOLD of silence; going quiet never hands it back to nobody.
 * @param volumes Engine volumes by userId; 0 means silent, and people who left drop out.
 * @param mutedLocalUserId The local user while muted: a muted track still reports volume.
 */
export function nextSpeakerState(
  state: SpeakerState,
  volumes: Map<string, number>,
  now: number,
  mutedLocalUserId: string,
): SpeakerState {
  // Someone who left the room no longer holds the picture.
  const current = volumes.has(state.speakerId) ? state : { speakerId: '', lastHeardAt: 0 };

  const candidates = new Map(volumes);
  candidates.delete(mutedLocalUserId);

  if (current.speakerId && (candidates.get(current.speakerId) ?? 0) > 0) {
    return { speakerId: current.speakerId, lastHeardAt: now };
  }

  const loudestId = findLoudestId(candidates);
  if (loudestId && (!current.speakerId || now - current.lastHeardAt >= SPEAKER_HOLD)) {
    return { speakerId: loudestId, lastHeardAt: now };
  }
  return current;
}

/**
 * Largest tile of the given aspect ratio that fits columns x rows into the box
 * once the gaps are taken out. Shared by the desktop (16:9) and phone (9:16) grids.
 */
export function fitTileSize(
  boxWidth: number,
  boxHeight: number,
  columns: number,
  rows: number,
  gap: number,
  /** Tile width divided by tile height: 16 / 9 for a landscape tile, 9 / 16 for a portrait one. */
  aspectRatio: number,
) {
  const widthByWidth = (boxWidth - (columns - 1) * gap) / columns;
  const widthByHeight = ((boxHeight - (rows - 1) * gap) / rows) * aspectRatio;
  const width = Math.max(0, Math.floor(Math.min(widthByWidth, widthByHeight)));
  return { width, height: Math.floor(width / aspectRatio) };
}

/*
 * Phone gallery. The grid holds 3 columns by 2 rows of 9:16 tiles. A remote share owns
 * page 0 by itself and the people start on page 1; the local share is the first cell of the grid.
 */
const MOBILE_MAX_COLUMN = 3;
const MOBILE_MAX_ROW = 2;
const MOBILE_PAGE_SIZE = MOBILE_MAX_COLUMN * MOBILE_MAX_ROW;

/**
 * Columns follow min(ceil(sqrt(n)), 3) and rows ceil(n / columns): 2 people sit 2 x 1,
 * 3 and 4 sit 2 x 2, 5 and 6 sit 3 x 2. A paged grid keeps the full 3 x 2 on every page
 * so the last page does not grow its tiles.
 */
export function packMobileGrid(count: number, lockFull: boolean) {
  if (lockFull) {
    return { columns: MOBILE_MAX_COLUMN, rows: MOBILE_MAX_ROW };
  }
  const n = Math.max(1, Math.min(count, MOBILE_PAGE_SIZE));
  const columns = Math.min(MOBILE_MAX_COLUMN, Math.ceil(Math.sqrt(n)));
  const rows = Math.min(MOBILE_MAX_ROW, Math.ceil(n / columns));
  return { columns, rows };
}

export interface MobilePageInput<T> {
  /** Camera streams in display order. */
  cameras: T[];
  /** The screen stream, if anyone is sharing. */
  screen: T | null;
  /** True when the sharer is someone other than the local user. */
  remoteShare: boolean;
  /** Requested page; it is clamped to the pages that exist. */
  page: number;
}

export interface MobilePage<T> {
  items: T[];
  /** The clamped page index actually shown. */
  page: number;
  pages: number;
  /** Page 0 of a remote share: the share alone, filling the stage. */
  sharePage: boolean;
  /** More streams than one page holds, so every page keeps the full 3 x 2 size. */
  lockFull: boolean;
  /** One stream on an unpaged grid, or the share page: drop the 9:16 lock and fill. */
  fill: boolean;
  /** Exactly three on an unpaged grid sit 2 + 1 with the last one centered. */
  centerLast: boolean;
  /** Exactly five on an unpaged grid sit 3 + 2 with the last two centered as a pair. */
  centerLastPair: boolean;
  columns: number;
  rows: number;
}

export function paginateMobileStreams<T>(input: MobilePageInput<T>): MobilePage<T> {
  const { cameras, screen, remoteShare } = input;
  const watching = remoteShare && !!screen;
  const streams = !watching && screen ? [screen, ...cameras] : cameras;
  const streamPages = Math.ceil(streams.length / MOBILE_PAGE_SIZE);
  const pages = watching ? 1 + streamPages : Math.max(1, streamPages);
  const page = Math.min(pages - 1, Math.max(0, input.page));

  if (watching && page === 0) {
    return {
      items: [screen as T],
      page,
      pages,
      sharePage: true,
      lockFull: false,
      fill: true,
      centerLast: false,
      centerLastPair: false,
      columns: 1,
      rows: 1,
    };
  }

  const streamPage = watching ? page - 1 : page;
  const items = streams.slice(streamPage * MOBILE_PAGE_SIZE, (streamPage + 1) * MOBILE_PAGE_SIZE);
  const lockFull = streams.length > MOBILE_PAGE_SIZE;
  const { columns, rows } = packMobileGrid(items.length, lockFull);
  return {
    items,
    page,
    pages,
    sharePage: false,
    lockFull,
    fill: !lockFull && items.length === 1,
    centerLast: !lockFull && items.length === 3,
    centerLastPair: !lockFull && items.length === 5,
    columns,
    rows,
  };
}

/**
 * A head count change sends the viewer back to page 0, except a single join, which keeps
 * the page and only nudges the pager. A viewer who has left the page of a share stays put.
 */
export function pageAfterRosterChange(previousCount: number, nextCount: number, sharing: boolean, page: number): number {
  if (nextCount === previousCount || nextCount === previousCount + 1) {
    return page;
  }
  if (sharing && page > 0) {
    return page;
  }
  return 0;
}
