import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
  useLoginState,
} from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconChevron, IconShare, TUISwiper, TUISwiperItem, usePinchZoom, useTap } from '../../../base';
import type { SwiperExpose } from '../../../base/components/Swiper/Swiper';
import { useI18n } from '../../../i18n';
import { participantDisplayName } from '../../Participants/participantData';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo } from '../useParticipantStreams';
import SharePipWindow from './SharePipWindow';
import {
  fitTileSize,
  pageAfterRosterChange,
  paginateMobileStreams,
} from '../layoutRules';
import type { MobilePage } from '../layoutRules';
import './GridLayoutMobile.scss';

export interface GridLayoutMobileProps {
  /** Drawing on the share owns its touches: no zoom, no page swipe. */
  shareLocked?: boolean;
  /** Whose camera the share page's corner window shows; no window when omitted. */
  pipParticipant?: RoomParticipant | null;
  participantViewUISlot?: (scope: {
    participant: RoomParticipant;
    streamType: VideoStreamType;
    isStreamStopped: boolean;
    inPip?: boolean;
  }) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

const GAP = 4;
/** Width over height of a phone tile. */
const TILE_RATIO = 9 / 16;

export function GridLayoutMobile({
  shareLocked = false,
  pipParticipant = null,
  participantViewUISlot,
  className,
  style,
}: GridLayoutMobileProps) {
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const { cameraStreamList, screenStream } = useParticipantStreams();

  const [requestedPage, setRequestedPage] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const swiperRef = useRef<SwiperExpose | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [chromeVisible, setChromeVisible] = useState(false);

  /** Empty for no share or a local share; the sharer's id for a remote share. */
  const sharerId = screenStream?.participant.userId ?? '';
  const remoteSharerId = sharerId === loginUserInfo?.userId ? '' : sharerId;

  function buildPage(page: number) {
    return paginateMobileStreams<StreamInfo>({
      cameras: cameraStreamList,
      screen: screenStream,
      remoteShare: !!remoteSharerId,
      page,
    });
  }

  const view = buildPage(requestedPage);
  const isPaged = view.pages > 1;
  const pageList = Array.from({ length: view.pages }, (_, page) => buildPage(page));

  function tileStyle(pageView: MobilePage<StreamInfo>): CSSProperties {
    if (pageView.fill) {
      return {};
    }
    const { width, height } = fitTileSize(stageSize.width, stageSize.height, pageView.columns, pageView.rows, GAP, TILE_RATIO);
    if (!width) {
      return {};
    }
    return {
      '--grid-layout-mobile-tile-width': `${width}px`,
      '--grid-layout-mobile-gap': `${GAP}px`,
      'gridTemplateColumns': `repeat(${pageView.columns}, ${width}px)`,
      'gridTemplateRows': `repeat(${pageView.rows}, ${height}px)`,
      'gap': `${GAP}px`,
    } as CSSProperties;
  }

  /* The current page and its neighbours pull streams, so a swipe never lands on a blank grid.
     Every lazy tile must share the stage as its root: the player keeps one observer, and
     a tile asking for another root drops every tile observed before it. */
  function tileLazyLoad(page: number) {
    if (Math.abs(page - view.page) > 1) {
      return { enable: true, viewport: stageRef.current ?? undefined };
    }
    return { enable: false };
  }

  /* The share tile remounts across pages; the zoom hook reads this ref after
     commit so its listeners follow the currently mounted share tile. */
  const screenTileRef = useRef<HTMLDivElement | null>(null);

  function bindScreenTile(tile: HTMLDivElement | null, streamInfo: StreamInfo, isCurrentPage: boolean) {
    if (isCurrentPage && streamInfo.streamType === VideoStreamType.Screen) {
      screenTileRef.current = tile;
    }
  }

  const pinchZoom = usePinchZoom(screenTileRef, {
    enabled: view.sharePage && !shareLocked,
  });
  /* `reset` gets a new identity every render; keep it behind a ref so the
     stage observer stays mount-once, like the Vue original's. */
  const resetPinchZoomRef = useRef(pinchZoom.reset);
  resetPinchZoomRef.current = pinchZoom.reset;

  const previousSharerIdRef = useRef(remoteSharerId);
  useEffect(() => {
    const previous = previousSharerIdRef.current;
    if (previous === remoteSharerId) {
      return;
    }
    previousSharerIdRef.current = remoteSharerId;
    // A different remote sharer sends the viewer back to the share page.
    if (remoteSharerId) {
      setRequestedPage(0);
    }
    resetPinchZoomRef.current();
  }, [remoteSharerId]);

  /** Keep the requested page in range, so a page that empties out does not leave a stale index. */
  useEffect(() => {
    setRequestedPage(view.page);
  }, [view.page]);

  /** Drawing only happens on the share page, and a share pages away from stops playing. */
  useEffect(() => {
    if (shareLocked && remoteSharerId) {
      setRequestedPage(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareLocked]);

  useEffect(() => {
    if (!isPaged) {
      setChromeVisible(false);
    }
  }, [isPaged]);

  /** Someone joining nudges the pager into view, so a new page is not missed. */
  const cameraCount = cameraStreamList.length;
  const previousCameraCountRef = useRef(cameraCount);
  useEffect(() => {
    const previous = previousCameraCountRef.current;
    if (previous === cameraCount) {
      return;
    }
    previousCameraCountRef.current = cameraCount;
    setRequestedPage(page => pageAfterRosterChange(previous, cameraCount, !!screenStream, page));
    if (cameraCount === previous + 1) {
      setChromeVisible(isPaged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraCount]);

  /* A tap on empty stage shows the pager, and the next one hides it. Any control on the
     stage stops its own pointerdown, so a press on it never toggles the pager. */
  const pagerTap = useTap(() => {
    setChromeVisible(visible => isPaged && !visible);
  });

  /** A zoomed or annotated share takes one finger; the swiper must not turn that into a page change. */
  function holdZoomedShare(event: ReactPointerEvent<HTMLDivElement>) {
    if (view.sharePage && (pinchZoom.isZoomed.current || shareLocked)) {
      event.stopPropagation();
    }
  }

  useEffect(() => {
    const resizeObserver = new ResizeObserver(([entry]) => {
      setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      resetPinchZoomRef.current();
    });
    resizeObserver.observe(stageRef.current as HTMLElement);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div
      className={['grid-layout-mobile', chromeVisible ? 'is-chrome' : '', className].filter(Boolean).join(' ')}
      style={style}
      onPointerDown={pagerTap.onPointerDown}
      onPointerUp={pagerTap.onPointerUp}
      onPointerCancel={pagerTap.onPointerCancel}
    >
      <div ref={stageRef} className="grid-layout-mobile-body">
        <TUISwiper
          ref={swiperRef}
          modelValue={requestedPage}
          indicator={false}
          gap={8}
          onUpdateModelValue={setRequestedPage}
          onChange={() => setChromeVisible(isPaged)}
        >
          {pageList.map(pageView => (
            <TUISwiperItem key={pageView.page}>
              <div className="grid-layout-mobile-page">
                <div
                  className={[
                    'grid-layout-mobile-content',
                    pageView.fill ? 'is-fill' : '',
                    pageView.sharePage ? 'is-share-page' : '',
                  ].filter(Boolean).join(' ')}
                  style={tileStyle(pageView)}
                  onPointerDown={holdZoomedShare}
                >
                  {pageView.items.map((streamInfo, index) => (
                    <div
                      key={`${pageView.page}_${streamInfo.participant.userId}_${streamInfo.streamType}`}
                      ref={tile => bindScreenTile(tile, streamInfo, pageView.page === view.page)}
                      className={[
                        'grid-layout-mobile-tile',
                        pageView.centerLast && index === pageView.items.length - 1 ? 'is-centered' : '',
                        pageView.centerLastPair && index >= 3 ? 'is-pair-shifted' : '',
                        pageView.sharePage && streamInfo.streamType === VideoStreamType.Screen ? 'is-zoomable' : '',
                      ].filter(Boolean).join(' ')}
                    >
                      <div
                        className={[
                          'grid-layout-mobile-video',
                          streamInfo.streamType === VideoStreamType.Screen && 'is-screen',
                        ].filter(Boolean).join(' ')}
                      >
                        <RoomParticipantView
                          participant={streamInfo.participant}
                          streamType={streamInfo.streamType}
                          fillMode={streamInfo.streamType === VideoStreamType.Screen ? FillMode.Fit : FillMode.Fill}
                          lazyLoad={tileLazyLoad(pageView.page)}
                          renderParticipantView={({ isStreamStopped }) => participantViewUISlot?.({
                            ...streamInfo,
                            isStreamStopped,
                          })}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TUISwiperItem>
          ))}
        </TUISwiper>

        {isPaged && (
          <div className="grid-layout-mobile-pager">
            <button
              className="grid-layout-mobile-page-btn"
              type="button"
              aria-label={t('RoomView.PrevPage')}
              disabled={view.page <= 0}
              onClick={() => swiperRef.current?.slideTo(view.page - 1)}
              onPointerDown={event => event.stopPropagation()}
            >
              <IconChevron className="grid-layout-mobile-page-icon is-prev" size={14} />
            </button>
            <button
              className="grid-layout-mobile-page-btn"
              type="button"
              aria-label={t('RoomView.NextPage')}
              disabled={view.page >= view.pages - 1}
              onClick={() => swiperRef.current?.slideTo(view.page + 1)}
              onPointerDown={event => event.stopPropagation()}
            >
              <IconChevron className="grid-layout-mobile-page-icon is-next" size={14} />
            </button>
          </div>
        )}
      </div>
      {isPaged && (
        <div className="grid-layout-mobile-page-ind">
          {view.page + 1}
          {' / '}
          {view.pages}
        </div>
      )}

      {view.sharePage && screenStream && (
        <>
          <div className="grid-layout-mobile-share-who">
            <IconShare size={12} />
            <span className="grid-layout-mobile-share-who-text">
              {t('RoomView.SharingBy', { name: participantDisplayName(screenStream.participant) })}
            </span>
          </div>

          {/* Keyed by the sharer, so a new share brings the window back to its corner. */}
          {pipParticipant && (
            <SharePipWindow
              key={remoteSharerId}
              participant={pipParticipant}
              participantViewUISlot={participantViewUISlot}
            />
          )}
        </>
      )}
    </div>
  );
}

export default GridLayoutMobile;
