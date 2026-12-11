import type { CSSProperties } from 'react';
import { VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconMic, IconMicOff, IconMore, IconShare } from '../../../base/icons';
import { useI18n } from '../../../i18n';
import ParticipantMoreMenu from '../../Participants/ParticipantListPC/ParticipantMoreMenu';
import { useParticipantStatus } from '../useParticipantStatus';
import { isCameraOff } from '../useParticipantStreams';
import './ParticipantViewOverlayPC.scss';

export interface ParticipantViewOverlayPCProps {
  participant: RoomParticipant;
  streamType: VideoStreamType;
  /** From RoomParticipantView's render prop: the stream shows no picture. */
  isStreamStopped: boolean;
  /** Drop the more menu where the tile is too small to act on, like the mini window. */
  hideActions?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ParticipantViewOverlayPC({
  participant,
  streamType,
  isStreamStopped,
  hideActions,
  className,
  style,
}: ParticipantViewOverlayPCProps) {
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
      className={['participant-view-overlay', isSpeaking ? 'is-speaking' : '', className].filter(Boolean).join(' ')}
      style={style}
    >
      {showVideoMask && (
        <div className="participant-view-overlay-mask" aria-hidden="true">
          <div className="participant-view-overlay-avatar">
            {participant.avatarUrl
              ? (
                <img
                  className="participant-view-overlay-avatar-img"
                  src={participant.avatarUrl}
                  alt=""
                  draggable="false"
                />
              )
              : initial}
          </div>
        </div>
      )}

      {isScreenStream && (
        <div className="participant-view-overlay-share-badge">
          <IconShare />
          <span>{t('RoomView.SharingScreen')}</span>
        </div>
      )}

      {/* Share tiles, screen or board alike, carry no participant actions; the sharer's camera tile does. */}
      {!hideActions && !isScreenStream && (
        <ParticipantMoreMenu participant={participant} placement="bottom-end">
          {({ open }: { open: boolean }) => (
            <div
              className={['participant-view-overlay-more', open ? 'is-open' : ''].filter(Boolean).join(' ')}
              title={t('Participants.More')}
              aria-label={t('Participants.More')}
              onDoubleClick={event => event.stopPropagation()}
            >
              <IconMore size={14} />
            </div>
          )}
        </ParticipantMoreMenu>
      )}

      <div className="participant-view-overlay-footer">
        <div className="participant-view-overlay-pill">
          <span className="participant-view-overlay-mic" aria-hidden="true">
            {isMicOn ? <IconMic size={16} /> : <IconMicOff size={16} />}
            {/* The bar is the sign of speech, not of an open mic: an idle one sitting in
                every tile reads as everyone talking at once. The level is cut from the top. */}
            {isSpeaking && (
              <span
                className="participant-view-overlay-mic-core"
                style={{ clipPath: `inset(${((1 - micLevel) * 100).toFixed(1)}% 0 0 0)` }}
              />
            )}
          </span>

          <span className="participant-view-overlay-name" title={displayName}>{displayName}</span>

          {isSelf && (
            <span className="participant-view-overlay-role participant-view-overlay-role-me">
              {t('Participants.Me')}
            </span>
          )}
          {roleLabel && (
            <span className={['participant-view-overlay-role', isOwner ? 'is-owner' : 'is-admin'].join(' ')}>
              {roleLabel}
            </span>
          )}
        </div>

        {isNetworkPoor && (
          <span className="participant-view-overlay-network" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
    </div>
  );
}

export default ParticipantViewOverlayPC;
