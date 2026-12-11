import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
} from 'tuikit-atomicx-react/room';
import { IconChevron } from '../../../base/icons';
import { useI18n } from '../../../i18n';
import { fitTileSize } from '../layoutRules';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo, TileSlotScope } from '../useParticipantStreams';
import './GridLayout.scss';

export interface GridLayoutProps {
  onStreamDoubleClick?: (streamInfo: StreamInfo) => void;
  participantViewUISlot?: (scope: TileSlotScope) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

const MAX_COLUMN = 3;
const MAX_ROW = 3;
const PAGE_SIZE = MAX_COLUMN * MAX_ROW;
const GAP = 8;
const TILE_RATIO = 16 / 9;

export function GridLayout({
  onStreamDoubleClick,
  participantViewUISlot,
  className,
  style,
}: GridLayoutProps) {
  const { t } = useI18n();
  const { participantStreamList } = useParticipantStreams();

  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const pageCount = Math.max(1, Math.ceil(participantStreamList.length / PAGE_SIZE));
  const isPaged = pageCount > 1;
  const currentPageStreamList = participantStreamList.slice(
    currentPageIndex * PAGE_SIZE,
    (currentPageIndex + 1) * PAGE_SIZE,
  );

  /** A page that empties out moves the viewer back to the last page left. */
  useEffect(() => {
    setCurrentPageIndex(index => Math.min(index, pageCount - 1));
  }, [pageCount]);

  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodySize, setBodySize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const resizeObserver = new ResizeObserver(([entry]) => {
      setBodySize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    resizeObserver.observe(bodyRef.current as HTMLElement);
    return () => resizeObserver.disconnect();
  }, []);

  /** The grid is sized to its tiles, so a short last row can center. */
  const contentStyle = ((): CSSProperties => {
    const count = Math.max(1, Math.min(participantStreamList.length, PAGE_SIZE));
    const columns = Math.min(Math.ceil(Math.sqrt(count)), MAX_COLUMN);
    const rows = Math.min(Math.ceil(count / columns), MAX_ROW);
    const { width: tileWidth, height: tileHeight } = fitTileSize(
      bodySize.width, bodySize.height, columns, rows, GAP, TILE_RATIO,
    );
    if (!tileWidth) {
      return {};
    }
    return {
      '--grid-layout-tile-width': `${tileWidth}px`,
      '--grid-layout-tile-height': `${tileHeight}px`,
      'width': `${tileWidth * columns + (columns - 1) * GAP}px`,
      'height': `${tileHeight * rows + (rows - 1) * GAP}px`,
    } as CSSProperties;
  })();

  return (
    <div className={['grid-layout', className].filter(Boolean).join(' ')} style={style}>
      <div ref={bodyRef} className="grid-layout-body">
        <div
          className={['grid-layout-content', isPaged ? '' : 'is-center-last'].filter(Boolean).join(' ')}
          style={contentStyle}
        >
          {currentPageStreamList.map(streamInfo => (
            <div
              key={`${streamInfo.participant.userId}_${streamInfo.streamType}`}
              className="grid-layout-tile"
              onDoubleClick={() => onStreamDoubleClick?.(streamInfo)}
            >
              <div
                className={[
                  'grid-layout-video',
                  streamInfo.streamType === VideoStreamType.Screen && 'is-screen',
                ].filter(Boolean).join(' ')}
              >
                <RoomParticipantView
                  participant={streamInfo.participant}
                  streamType={streamInfo.streamType}
                  fillMode={FillMode.Fit}
                  lazyLoad={streamInfo.streamType === VideoStreamType.Screen ? { enable: false } : undefined}
                  renderParticipantView={({ isStreamStopped }) => participantViewUISlot?.({
                    ...streamInfo,
                    tileRole: 'thumb',
                    isStreamStopped,
                  })}
                />
              </div>
            </div>
          ))}
        </div>

        {isPaged && (
          <div className="grid-layout-pager">
            <button
              className="grid-layout-page-btn"
              type="button"
              aria-label={t('RoomView.PrevPage')}
              disabled={currentPageIndex <= 0}
              onClick={() => setCurrentPageIndex(index => index - 1)}
            >
              <IconChevron className="grid-layout-page-icon is-prev" size={14} />
            </button>
            <button
              className="grid-layout-page-btn"
              type="button"
              aria-label={t('RoomView.NextPage')}
              disabled={currentPageIndex >= pageCount - 1}
              onClick={() => setCurrentPageIndex(index => index + 1)}
            >
              <IconChevron className="grid-layout-page-icon is-next" size={14} />
            </button>
          </div>
        )}
      </div>
      {isPaged && (
        <div className="grid-layout-page-ind">
          {currentPageIndex + 1}
          {' / '}
          {pageCount}
        </div>
      )}
    </div>
  );
}

export default GridLayout;
