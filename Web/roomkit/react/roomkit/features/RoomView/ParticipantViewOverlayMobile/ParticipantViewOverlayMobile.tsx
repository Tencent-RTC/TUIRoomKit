import type { CSSProperties } from 'react';
import { DeviceStatus, VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconFlipCamera, IconMic, IconMicOff, IconRoleUser } from '../../../base';
import { useI18n } from '../../../i18n';
import { useParticipantStatus } from '../useParticipantStatus';
import { isCameraOff } from '../useParticipantStreams';
import './ParticipantViewOverlayMobile.scss';

export interface ParticipantViewOverlayMobileProps {
  participant: RoomParticipant;
  streamType: VideoStreamType;
  /** From RoomParticipantView's render prop: the stream shows no picture. */
  isStreamStopped: boolean;
  /** The camera window on the share page: no signal bars, and a smaller flip. */
  inPip?: boolean;
  /** A camera flip is still running; the flip button stays dimmed until it lands. */
  flipPending?: boolean;
  /** The stage owns the flip: it outlives the tile, which paging remounts, so the front
      camera's mirror setting survives a page turn. */
  onFlipCamera?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** The fill is a viewBox rect of the capsule (y 2, height 8.5 of 16), so the cut is
    measured on the whole icon, in percent. */
const MIC_CAPSULE_TOP = 12.5;
const MIC_CAPSULE_HEIGHT = 53.125;

export function ParticipantViewOverlayMobile({
  participant,
  streamType,
  isStreamStopped,
  inPip,
  flipPending = false,
  onFlipCamera,
  className,
  style,
}: ParticipantViewOverlayMobileProps) {
  const { t } = useI18n();
  const {
    displayName,
    initial,
    isSelf,
    isMicOn,
    isSpeaking: isVoiceActive,
    micLevel,
    isOwner,
    roleLabel,
    isNetworkPoor,
  } = useParticipantStatus(participant);

  const isScreenStream = streamType === VideoStreamType.Screen;
  /* Camera only: until its first frame lands the tile reads as camera off. Paused keeps the
     last frame (network jitter, a view moving between tiles), so only Stopped falls back. */
  const showVideoMask = isCameraOff({ participant, streamType })
    || (!isScreenStream && isStreamStopped);
  /* A share tile carries the sharer's volume, but a halo around a desktop says nothing
     about the desktop: their camera tile is where their speaking reads. */
  const isSpeaking = !isScreenStream && isVoiceActive;

  return (
    <div
      className={[
        'participant-view-overlay-mobile',
        isSpeaking ? 'is-speaking' : '',
        inPip ? 'is-pip' : '',
        className,
      ].filter(Boolean).join(' ')}
      style={style}
    >
      {showVideoMask && (
        <div className="participant-view-overlay-mobile-mask" aria-hidden="true">
          <div className="participant-view-overlay-mobile-avatar">
            {participant.avatarUrl
              ? (
                <img
                  className="participant-view-overlay-mobile-avatar-img"
                  src={participant.avatarUrl}
                  alt=""
                  draggable="false"
                />
              )
              : initial}
          </div>
        </div>
      )}

      {isSelf && participant.cameraStatus === DeviceStatus.On && !isScreenStream && (
        <button
          className={['participant-view-overlay-mobile-flip', flipPending ? 'is-pending' : ''].filter(Boolean).join(' ')}
          type="button"
          disabled={flipPending}
          aria-label={t('Device.FlipCamera')}
          onClick={(event) => {
            event.stopPropagation();
            onFlipCamera?.();
          }}
          onPointerDown={event => event.stopPropagation()}
        >
          <IconFlipCamera size={16} />
        </button>
      )}

      {!inPip && isNetworkPoor && (
        <span className="participant-view-overlay-mobile-network" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}

      <div className="participant-view-overlay-mobile-stack">
        <div className="participant-view-overlay-mobile-pill">
          <span className="participant-view-overlay-mobile-mic" aria-hidden="true">
            {isMicOn ? <IconMic size={14} /> : <IconMicOff size={14} />}
            {isSpeaking && (
              <svg
                className="participant-view-overlay-mobile-mic-core"
                viewBox="0 0 16 16"
                aria-hidden="true"
                style={{ clipPath: `inset(${(MIC_CAPSULE_TOP + (1 - micLevel) * MIC_CAPSULE_HEIGHT).toFixed(1)}% 0 0 0)` }}
              >
                <rect x="5.5" y="2" width="5" height="8.5" rx="2.5" />
              </svg>
            )}
          </span>

          {roleLabel && (
            <span
              className={['participant-view-overlay-mobile-role-mark', isOwner ? 'is-owner' : 'is-admin'].join(' ')}
              role="img"
              aria-label={roleLabel}
            >
              <IconRoleUser size={14} />
            </span>
          )}

          <span className="participant-view-overlay-mobile-name">{displayName}</span>

          {isSelf && <span className="participant-view-overlay-mobile-me">{t('Participants.Me')}</span>}
        </div>
      </div>
    </div>
  );
}

export default ParticipantViewOverlayMobile;
