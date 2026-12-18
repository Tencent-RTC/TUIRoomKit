import { useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import {
  FillMode,
  RoomParticipantView,
  VideoStreamType,
} from 'tuikit-atomicx-react/room';
import { IconCollapse } from '../../../base';
import { RoomLayoutTemplate } from '../layoutRules';
import { useParticipantStreams } from '../useParticipantStreams';
import type { StreamInfo, TileSlotScope } from '../useParticipantStreams';
import './SpeakerLayout.scss';

export interface SpeakerLayoutProps {
  layoutTemplate: RoomLayoutTemplate;
  /** The stage picture; the first stream in display order when omitted. */
  stageStream?: StreamInfo | null;
  onStreamDoubleClick?: (streamInfo: StreamInfo) => void;
  participantViewUISlot?: (scope: TileSlotScope) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

function videoClassName(streamInfo: StreamInfo) {
  return [
    'speaker-layout-video',
    streamInfo.streamType === VideoStreamType.Screen && 'is-screen',
  ].filter(Boolean).join(' ');
}

export function SpeakerLayout({
  layoutTemplate,
  stageStream,
  onStreamDoubleClick,
  participantViewUISlot,
  className,
  style,
}: SpeakerLayoutProps) {
  const { cameraStreamList, screenStream, participantStreamList } = useParticipantStreams();
  /** Collapsing the member strip is this layout's own display state. */
  const [stripCollapsed, setStripCollapsed] = useState(false);

  const mainStream = stageStream ?? participantStreamList[0] ?? null;
  const isSidebar = layoutTemplate !== RoomLayoutTemplate.CinemaLayout;

  /** The share sits in the strip unless it holds the stage; every camera tile stays in the
      strip, matching AtomicX SpeakerLayout. */
  const stripStreamList = screenStream && mainStream?.streamType !== VideoStreamType.Screen
    ? [screenStream, ...cameraStreamList]
    : cameraStreamList;

  function toggleStrip() {
    setStripCollapsed(previous => !previous);
  }

  function handleStripDoubleClick(streamInfo: StreamInfo, event: ReactMouseEvent) {
    // Capture runs before a covering whiteboard can stop the click. The more chip
    // still opts out, so opening that menu does not also swap the stage.
    if ((event.target as Element).closest('.participant-view-overlay-more')) {
      return;
    }
    onStreamDoubleClick?.(streamInfo);
  }

  return (
    <div
      className={[
        'speaker-layout',
        isSidebar ? 'is-sidebar' : 'is-cinema',
        isSidebar && stripCollapsed ? 'is-strip-collapsed' : '',
        className,
      ].filter(Boolean).join(' ')}
      style={style}
    >
      {mainStream && (
        <div className="speaker-layout-main">
          <div className="speaker-layout-tile speaker-layout-tile-main">
            <div className={videoClassName(mainStream)}>
              <RoomParticipantView
                participant={mainStream.participant}
                streamType={mainStream.streamType}
                fillMode={FillMode.Fit}
                lazyLoad={{ enable: false }}
                renderParticipantView={({ isStreamStopped }) => participantViewUISlot?.({
                  ...mainStream,
                  tileRole: 'stage',
                  isStreamStopped,
                })}
              />
            </div>
            {/* Only the right-column strip can be collapsed, and only when it holds tiles. */}
            {isSidebar && stripStreamList.length > 0 && (
              <button type="button" className="speaker-strip-rail" onClick={toggleStrip}>
                <span className="speaker-strip-rail-knob">
                  <IconCollapse className="speaker-strip-rail-icon" size={16} />
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="speaker-layout-list">
        <div className="speaker-layout-list-content">
          {stripStreamList.map(streamInfo => (
            <div
              key={`${streamInfo.participant.userId}_${streamInfo.streamType}`}
              className="speaker-layout-tile"
              onDoubleClickCapture={event => handleStripDoubleClick(streamInfo, event)}
            >
              <div className={videoClassName(streamInfo)}>
                <RoomParticipantView
                  participant={streamInfo.participant}
                  streamType={streamInfo.streamType}
                  fillMode={FillMode.Fit}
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
      </div>
    </div>
  );
}

export default SpeakerLayout;
