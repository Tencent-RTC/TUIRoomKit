import type { CSSProperties, ReactNode } from 'react';
import { VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { useFlipCamera } from '../../Device/useFlipCamera';
import ParticipantViewOverlayMobile from '../ParticipantViewOverlayMobile/ParticipantViewOverlayMobile';
import GridLayoutMobile from './GridLayoutMobile';
import './RoomViewMobile.scss';

type MobileTileSlotScope = {
  participant: RoomParticipant;
  streamType: VideoStreamType;
  isStreamStopped: boolean;
  inPip?: boolean;
};

export interface RoomViewMobileProps {
  /** Drops the built-in overlay so a host-supplied participantViewUI replaces it. */
  hideOverlay?: boolean;
  /** Drawing on the share owns its touches: no zoom, no page swipe. */
  shareLocked?: boolean;
  /** Whose camera the share page's corner window shows; no window when omitted. */
  pipParticipant?: RoomParticipant | null;
  participantViewUISlot?: (scope: MobileTileSlotScope) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * The phone stage is always the 9:16 gallery. It takes no layout template: the
 * speaker and cinema layouts are desktop-only, and a share gets a page of its own
 * inside the gallery instead of switching layouts. Who the share page's corner
 * window follows is the host's call, passed in as `pipParticipant`.
 */
export function RoomViewMobile({
  hideOverlay,
  shareLocked,
  pipParticipant,
  participantViewUISlot,
  className,
  style,
}: RoomViewMobileProps) {
  /* The stage owns the flip rather than the tile: paging remounts the tile, which would
     forget the front camera's mirror setting. */
  const { isFlipping, flipCamera } = useFlipCamera();

  const renderParticipantViewUI = (slotProps: MobileTileSlotScope) => (
    <>
      {!hideOverlay && slotProps.streamType !== VideoStreamType.Screen && (
        <ParticipantViewOverlayMobile
          participant={slotProps.participant}
          streamType={slotProps.streamType}
          isStreamStopped={slotProps.isStreamStopped}
          inPip={slotProps.inPip}
          flipPending={isFlipping}
          onFlipCamera={() => {
            void flipCamera();
          }}
        />
      )}
      {participantViewUISlot?.(slotProps)}
    </>
  );

  return (
    <div className={['room-view-mobile', className].filter(Boolean).join(' ')} style={style}>
      <GridLayoutMobile
        shareLocked={shareLocked}
        pipParticipant={pipParticipant}
        participantViewUISlot={renderParticipantViewUI}
      />
    </div>
  );
}

export default RoomViewMobile;
