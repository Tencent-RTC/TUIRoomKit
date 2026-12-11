import { useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { FillMode, RoomParticipantView, VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { participantDisplayName } from '../../Participants/participantData';
import './SharePipWindow.scss';

export interface SharePipWindowProps {
  participant: RoomParticipant;
  participantViewUISlot?: (scope: {
    participant: RoomParticipant;
    streamType: VideoStreamType;
    isStreamStopped: boolean;
    inPip: true;
  }) => ReactNode;
}

/** Smallest distance the window keeps from the stage edge. */
const EDGE_INSET = 16;

interface DragState {
  pointerId: number;
  offsetX: number;
  offsetY: number;
}

/**
 * The camera window that rides on a remote share page. It can be dragged anywhere inside
 * the stage and settles on the nearer side edge when released.
 */
export function SharePipWindow({ participant, participantViewUISlot }: SharePipWindowProps) {
  /** Null keeps the window at its top-right corner; a drag pins it to a stage offset. */
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  /** Animates the release onto the side edge; the drag itself follows the finger. */
  const [isSnapping, setIsSnapping] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);

  const positionStyle: CSSProperties = position
    ? { left: `${position.x}px`, top: `${position.y}px`, right: 'auto' }
    : {};

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    event.preventDefault();
    const pip = event.currentTarget;
    const rect = pip.getBoundingClientRect();
    setDrag({ pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top });
    setIsSnapping(false);
    pip.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerId !== drag?.pointerId) {
      return;
    }
    const pip = event.currentTarget;
    const stage = (pip.offsetParent as HTMLElement).getBoundingClientRect();
    const maxX = stage.width - pip.offsetWidth - EDGE_INSET;
    const maxY = stage.height - pip.offsetHeight - EDGE_INSET;
    setPosition({
      x: Math.max(EDGE_INSET, Math.min(maxX, event.clientX - stage.left - drag.offsetX)),
      y: Math.max(EDGE_INSET, Math.min(maxY, event.clientY - stage.top - drag.offsetY)),
    });
  }

  /** A released window settles on the nearer side edge and keeps its height. */
  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerId !== drag?.pointerId) {
      return;
    }
    setDrag(null);
    if (!position) {
      return;
    }
    const pip = event.currentTarget;
    const stageWidth = (pip.offsetParent as HTMLElement).clientWidth;
    const isLeftHalf = position.x + pip.offsetWidth / 2 < stageWidth / 2;
    const x = isLeftHalf ? EDGE_INSET : stageWidth - pip.offsetWidth - EDGE_INSET;
    if (x !== position.x) {
      setIsSnapping(true);
      setPosition({ x, y: position.y });
    }
  }

  return (
    <div
      className={['share-pip-window', isSnapping ? 'is-snapping' : ''].filter(Boolean).join(' ')}
      role="group"
      style={positionStyle}
      aria-label={participantDisplayName(participant)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget) {
          setIsSnapping(false);
        }
      }}
    >
      <div className="share-pip-window-video">
        <RoomParticipantView
          key={participant.userId}
          participant={participant}
          streamType={VideoStreamType.Camera}
          fillMode={FillMode.Fill}
          lazyLoad={{ enable: false }}
          renderParticipantView={({ isStreamStopped }) => participantViewUISlot?.({
            participant,
            streamType: VideoStreamType.Camera,
            isStreamStopped,
            inPip: true,
          })}
        />
      </div>
    </div>
  );
}

export default SharePipWindow;
