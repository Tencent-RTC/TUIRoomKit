import { useRoomKitState } from '../../core/useRoomKitState';
import { VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import {
  IconEduWaitStudent,
  IconEduWaitTeacher,
  IconMic,
  IconMicOff,
  IconNet,
  IconTrophyUi,
  TUIAvatar,
  useI18n,
} from '../../base';
import BoardAuthButton from '../../features/EduTools/ClassControls/BoardAuthButton';
import CameraControlButton from '../../features/EduTools/ClassControls/CameraControlButton';
import MicControlButton from '../../features/EduTools/ClassControls/MicControlButton';
import TrophyButton from '../../features/EduTools/ClassControls/TrophyButton';
import { readBoardAuthorized } from '../../features/EduTools/classroomProtocol';
import { readTrophyCount } from '../../features/EduTools/Trophy/trophyActions';
import { useParticipantStatus } from '../../features/RoomView/useParticipantStatus';
import type { SeatRole } from './hooks/useClassroom';
import './EducationParticipantOverlay.scss';

export interface EducationParticipantOverlayProps {
  /** Unset while the seat is empty: the tile then shows the waiting placeholder. */
  participant?: RoomParticipant;
  role: SeatRole;
  faceSize: number;
  /** The viewer is the teacher: a student's tile then carries the teacher's controls on hover. */
  viewerIsTeacher?: boolean;
  /** Smaller mic and text; placeholder sizes follow the tile width, as the mobile rail switches between 4:3 and 16:9. */
  isMobile?: boolean;
  /** A green halo around the tile while this participant speaks. */
  showSpeakingHalo?: boolean;
  /** Placeholder figure only, for tiles too small to fit the text. */
  hideLabel?: boolean;
}

/** The capsule of IconMic in its 16-unit viewBox: the level fill is cut on the icon, not on the rect. */
const CAPSULE_TOP = (2 / 16) * 100;
const CAPSULE_HEIGHT = (8.5 / 16) * 100;

/** The camera tile overlay of a classroom seat, and the waiting figure while the seat is empty. */
export function EducationParticipantOverlay(props: EducationParticipantOverlayProps) {
  const {
    participant,
    role,
    faceSize,
    viewerIsTeacher = false,
    isMobile = false,
    showSpeakingHalo = false,
    hideLabel = false,
  } = props;
  const { t } = useI18n();
  const uiConfig = useRoomKitState();
  const {
    displayName,
    isMicOn,
    isCameraOn,
    isSpeaking,
    micLevel,
    isNetworkPoor,
  } = useParticipantStatus(participant);

  if (!participant) {
    return (
      <div className={['education-participant-placeholder', isMobile ? 'is-mobile' : ''].filter(Boolean).join(' ')}>
        {role === 'teacher'
          ? <IconEduWaitTeacher className="education-participant-placeholder-figure" />
          : <IconEduWaitStudent className="education-participant-placeholder-figure" />}
        {!hideLabel && (
          <span className="education-participant-placeholder-label">
            {t('Education.Coming', { name: t(role === 'teacher' ? 'Education.Teacher' : 'Education.Student') })}
          </span>
        )}
      </div>
    );
  }

  // A host-supplied participantViewUI replaces the built-in overlay.
  const CustomUI = uiConfig.participantViewUI;
  if (CustomUI) {
    return <CustomUI participant={participant} streamType={VideoStreamType.Camera} />;
  }

  const showActions = viewerIsTeacher && role === 'student';
  const micSize = isMobile ? 12 : 14;
  /* Trophies are student-only classroom state. */
  const trophyCount = role === 'student' ? readTrophyCount(participant) : 0;
  const waveInset = (CAPSULE_TOP + (1 - micLevel) * CAPSULE_HEIGHT).toFixed(1);

  return (
    <div
      className={[
        'education-participant-overlay',
        isMobile ? 'is-mobile' : '',
        showSpeakingHalo && isSpeaking ? 'has-speaking-halo' : '',
      ].filter(Boolean).join(' ')}
    >
      {!isCameraOn && (
        <div className="education-participant-overlay-mask">
          <div className="education-participant-overlay-face">
            <TUIAvatar src={participant.avatarUrl} alt={displayName} size={faceSize} />
          </div>
        </div>
      )}

      {role === 'student' && readBoardAuthorized(participant) && (
        <span className="education-participant-overlay-board">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="M10.6 2.4l3 3-6.9 6.9-3.6.9.9-3.6 6.6-7.2z" fill="currentColor" />
            <path d="M9.4 3.6l3 3" stroke="#3b82f6" strokeWidth="1.2" />
            <path d="M2.5 14h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </span>
      )}

      {isNetworkPoor && (
        <span className="education-participant-overlay-net" aria-label={t('Education.WeakNetwork')}>
          <IconNet size={12} />
        </span>
      )}

      {trophyCount > 0 && (
        <span className="education-participant-overlay-trophy">
          <IconTrophyUi size={10} />
          <b>{`×${trophyCount}`}</b>
        </span>
      )}

      <div className="education-participant-overlay-meta">
        <span className="education-participant-overlay-mic" aria-label={t(isMicOn ? 'Education.MicOn' : 'Education.MicOff')}>
          {isMicOn ? <IconMic size={micSize} /> : <IconMicOff size={micSize} />}
          {isSpeaking && (
            <svg
              className="education-participant-overlay-mic-core"
              viewBox="0 0 16 16"
              aria-hidden="true"
              style={{ clipPath: `inset(${waveInset}% 0 0 0)` }}
            >
              <rect x="5.5" y="2" width="5" height="8.5" rx="2.5" />
            </svg>
          )}
        </span>
        <span className="education-participant-overlay-name">{displayName}</span>
        {role === 'teacher' && <em className="education-participant-overlay-tag">{t('Education.Teacher')}</em>}
      </div>

      {/* Shown on tile hover: this layer lets presses through, so the hover is read off its parent. */}
      {showActions && (
        <div className="education-participant-overlay-actions">
          <BoardAuthButton className="is-board" participant={participant} viewerIsTeacher size={14} />
          <TrophyButton participant={participant} viewerIsTeacher size={14} />
          <MicControlButton participant={participant} viewerIsTeacher size={14} />
          <CameraControlButton participant={participant} viewerIsTeacher size={14} />
        </div>
      )}
    </div>
  );
}

export default EducationParticipantOverlay;
