/* eslint-disable class-methods-use-this */
import { Suspense, useLayoutEffect } from 'react';
import type { ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import {
  KickedOutOfRoomReason,
  LoginStatus,
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-react/room';
import type { RoomInfo, RoomParticipantRole } from 'tuikit-atomicx-react/room';
import { TUIMessageBox, i18n } from '../base';
import type { RoomEntryKind } from './session';
import { RoomScene } from './types';
import type { CoursewareItem, RoomContainer } from './types';

/** Session-exit alerts outlive the conference tree. */
const EXIT_NOTICE_TARGET = 'body';

const OVERLAY_RADIUS = '12px';
const OVERLAY_SHADOW = '0 0 0 0.5px color-mix(in srgb, black 24%, transparent), 0 24px 64px -12px color-mix(in srgb, black 45%, transparent)';
const MAX_Z_INDEX = 2147483647;

/**
 * i18n key of the notice for each kick reason. A scene rewords these in its i18n
 * namespace, so core never needs to know which scenes exist.
 */
const KICKED_OUT_NOTICE_KEYS: Partial<Record<KickedOutOfRoomReason, string>> = {
  [KickedOutOfRoomReason.KickedByAdmin]: 'RoomNotifications.KickedByAdmin',
  [KickedOutOfRoomReason.ReplacedByAnotherDevice]: 'RoomNotifications.ReplacedByAnotherDevice',
  [KickedOutOfRoomReason.KickedByServer]: 'RoomNotifications.KickedByServer',
  [KickedOutOfRoomReason.ConnectionTimeout]: 'RoomNotifications.ConnectionTimeout',
  [KickedOutOfRoomReason.InvalidStatusOnReconnect]: 'RoomNotifications.InvalidStatusOnReconnect',
  [KickedOutOfRoomReason.RoomLimitExceeded]: 'RoomNotifications.RoomLimitExceeded',
};
const DEFAULT_KICKED_OUT_NOTICE_KEY = 'RoomNotifications.DefaultKickedOut';

function isFullSize(value: number | string | undefined): boolean {
  if (value === undefined) {
    return true;
  }
  if (typeof value === 'number') {
    return false;
  }
  const normalized = value.trim().toLowerCase();
  return normalized === '100%' || normalized === '100vw' || normalized === '100vh';
}

function getNextZIndex(): number {
  let highest = 0;
  document.querySelectorAll('*').forEach((element) => {
    const zIndex = Number.parseInt(window.getComputedStyle(element).zIndex, 10);
    if (Number.isFinite(zIndex)) {
      highest = Math.max(highest, zIndex);
    }
  });
  return Math.min(highest + 1, MAX_Z_INDEX);
}

/** Freeze the host page while a fullscreen overlay covers the viewport. */
function lockPageScroll(): () => void {
  const html = document.documentElement;
  const { body } = document;
  const previous = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    htmlOverscroll: html.style.overscrollBehavior,
  };
  html.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  return () => {
    html.style.overflow = previous.htmlOverflow;
    body.style.overflow = previous.bodyOverflow;
    html.style.overscrollBehavior = previous.htmlOverscroll;
  };
}

function toCssSize(value: number | string | undefined): string {
  return typeof value === 'number' ? `${value}px` : value ?? '100%';
}

function createHostElement(container: RoomContainer): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('data-roomkit-host', '');
  host.style.cssText = 'position:relative;overflow:hidden;box-sizing:border-box;';
  host.style.width = toCssSize(container.width);
  host.style.height = toCssSize(container.height);
  return host;
}

/** Mounting the host on `body` turns it into a viewport overlay. */
function applyOverlayStyle(host: HTMLElement, isFullscreen: boolean): void {
  const { style } = host;
  host.setAttribute('data-roomkit-overlay', '');
  style.position = 'fixed';
  style.inset = '0';
  style.margin = 'auto';
  style.zIndex = String(getNextZIndex());
  // Keep wheel/touch overscroll from chaining to the host page.
  style.overscrollBehavior = 'contain';
  if (!isFullscreen) {
    style.borderRadius = OVERLAY_RADIUS;
    style.boxShadow = OVERLAY_SHADOW;
  }
}

export interface SceneViewProps {
  roomName?: string;
  onLeave?: () => void;
  coursewareList?: CoursewareItem[];
}

/** The view each scene mounts. Lazy views render inside a `Suspense` boundary. */
export type SceneViews = Record<RoomScene, ComponentType<SceneViewProps>>;

let sceneViews: SceneViews | undefined;

/**
 * Called once by the package entry. The views layer decides which component each
 * scene renders, so core never imports views.
 */
export function registerSceneViews(views: SceneViews): void {
  sceneViews = views;
}

function getSceneView(scene: RoomScene): ComponentType<SceneViewProps> {
  if (!sceneViews) {
    throw new Error('[RoomKit] Scene views are not registered. Import RoomKit from the package entry, not from a core module.');
  }
  return sceneViews[scene];
}

export interface MountOptions {
  mountTarget: HTMLElement;
  container: RoomContainer;
  roomName: string;
  scene?: RoomScene;
  coursewareList?: CoursewareItem[];
}

export class SceneViewMount {
  private hostElement?: HTMLElement;
  private root?: Root;
  private restorePageScroll?: () => void;
  /** Outlives unmount: exit notices are raised as the view tears down and stay open after it. */
  private scene = RoomScene.Conference;

  get isMounted(): boolean {
    return this.root !== undefined;
  }

  mount({ mountTarget, container, roomName, scene = RoomScene.Conference, coursewareList }: MountOptions): void {
    this.unmount();

    const host = createHostElement(container);
    const isOverlay = mountTarget === document.body;
    const isFullscreen = isOverlay && isFullSize(container.width) && isFullSize(container.height);
    if (isOverlay) {
      applyOverlayStyle(host, isFullscreen);
    }
    mountTarget.appendChild(host);
    if (isFullscreen) {
      this.restorePageScroll = lockPageScroll();
    }
    this.hostElement = host;
    this.scene = scene;

    try {
      const root = createRoot(host);
      this.root = root;
      const SceneView = getSceneView(scene);
      flushSync(() => {
        root.render(
          <Suspense fallback={null}>
            <SceneView roomName={roomName} coursewareList={coursewareList} />
          </Suspense>,
        );
      });
    } catch (error) {
      this.unmount();
      throw error;
    }
  }

  unmount(): void {
    try {
      this.root?.unmount();
    } finally {
      this.root = undefined;
      this.hostElement?.remove();
      this.hostElement = undefined;
      this.restorePageScroll?.();
      this.restorePageScroll = undefined;
    }
  }

  notifyEnterFailed(kind: RoomEntryKind, messageKey: string): void {
    this.alertNotice(kind === 'create' ? 'RoomEntry.CreateFailed' : 'RoomEntry.JoinFailed', messageKey);
  }

  notifyKickedOut(reason: KickedOutOfRoomReason): void {
    this.alertNotice('Room.Notify', KICKED_OUT_NOTICE_KEYS[reason] ?? DEFAULT_KICKED_OUT_NOTICE_KEY);
  }

  notifyRoomEnded(): void {
    this.alertNotice('Room.Notify', 'Room.RoomEnded');
  }

  /** Notices are raised while the view tears down, so they read the scene namespace directly. */
  private alertNotice(titleKey: string, messageKey: string): void {
    const t = i18n.getFixedT(null, this.scene);
    TUIMessageBox.alert({
      title: t(titleKey),
      message: t(messageKey),
      closable: false,
      appendTo: EXIT_NOTICE_TARGET,
    });
  }
}

/** Resolve the selector already checked by the public API parameter decorator. */
export function resolveMountTarget(appendTo: string | HTMLElement): HTMLElement {
  return typeof appendTo === 'string'
    ? document.querySelector(appendTo) as HTMLElement
    : appendTo;
}

/**
 * Read-only view of the AtomicX room/login state for the `RoomKit` class.
 *
 * AtomicX React only exposes state through hooks, and `RoomKit` runs outside any
 * component. A detached root keeps those hooks subscribed for the page lifetime.
 */
export interface AtomicStateMirror {
  readonly currentRoomId: string | undefined;
  readonly currentRoom: RoomInfo | null;
  readonly loginStatus: LoginStatus;
  readonly loginUserId: string | undefined;
  /** Undefined until the local participant is fetched, which happens after the join resolves. */
  readonly localParticipantRole: RoomParticipantRole | undefined;
  /** Fires after any mirrored value changes. */
  subscribe: (listener: () => void) => () => void;
}

let roomStateRef: { currentRoom: RoomInfo | null } | null = null;
let loginSnapshot: { loginStatus: LoginStatus; loginUserId: string | undefined } = {
  loginStatus: LoginStatus.UNKNOWN,
  loginUserId: undefined,
};
let lastRoomId: string | undefined;
let localRoleSnapshot: RoomParticipantRole | undefined;
const mirrorListeners = new Set<() => void>();
let bridgeRoot: Root | undefined;

function notifyMirror(): void {
  [...mirrorListeners].forEach(listener => listener());
}

function AtomicStateBridge() {
  const roomState = useRoomState();
  const { loginStatus, loginUserInfo } = useLoginState();
  const { localParticipant } = useRoomParticipantState();
  roomStateRef = roomState;
  const roomId = roomState.currentRoom?.roomId;
  const loginUserId = loginUserInfo?.userId;
  const localRole = localParticipant?.role;

  useLayoutEffect(() => {
    const changed = loginSnapshot.loginStatus !== loginStatus
      || loginSnapshot.loginUserId !== loginUserId
      || lastRoomId !== roomId
      || localRoleSnapshot !== localRole;
    loginSnapshot = { loginStatus, loginUserId };
    lastRoomId = roomId;
    localRoleSnapshot = localRole;
    if (changed) {
      notifyMirror();
    }
  }, [loginStatus, loginUserId, roomId, localRole]);

  return null;
}

function ensureBridge(): void {
  if (bridgeRoot) {
    return;
  }
  const root = createRoot(document.createElement('div'));
  bridgeRoot = root;
  // HomeView calls RoomKit.getInstance() while rendering. flushSync from there
  // warns and nests an update into that render. The microtask still commits
  // before passive effects. The first room id read in that gap is empty, and
  // handleRoomIdChange ignores an empty previous id.
  queueMicrotask(() => {
    flushSync(() => {
      root.render(<AtomicStateBridge />);
    });
  });
}

export const atomicState: AtomicStateMirror = {
  get currentRoomId() {
    ensureBridge();
    // Filled when the bridge commits. After that this reads the live store.
    return roomStateRef?.currentRoom?.roomId;
  },
  get currentRoom() {
    ensureBridge();
    return roomStateRef?.currentRoom ?? null;
  },
  get loginStatus() {
    ensureBridge();
    return loginSnapshot.loginStatus;
  },
  get loginUserId() {
    ensureBridge();
    return loginSnapshot.loginUserId;
  },
  get localParticipantRole() {
    ensureBridge();
    return localRoleSnapshot;
  },
  subscribe(listener: () => void) {
    ensureBridge();
    mirrorListeners.add(listener);
    return () => {
      mirrorListeners.delete(listener);
    };
  },
};
