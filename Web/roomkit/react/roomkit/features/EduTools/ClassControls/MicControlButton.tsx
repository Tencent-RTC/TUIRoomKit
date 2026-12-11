/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { DeviceStatus, useDeviceState } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconMic, IconMicOff, useI18n } from '../../../base';
import { useParticipantActions } from '../../Participants/participantActions';
import { useParticipantPermission } from '../../Participants/participantData';

export interface MicControlButtonProps {
  participant: RoomParticipant;
  /** The teacher may close anyone's mic and ask anyone to open it. */
  viewerIsTeacher: boolean;
  size: number;
  className?: string;
}

export function MicControlButton(props: MicControlButtonProps) {
  const { participant, viewerIsTeacher, size, className } = props;
  const { t } = useI18n();
  const { microphoneStatus } = useDeviceState();
  const { isLocal } = useParticipantPermission();
  const { toggleMic } = useParticipantActions({ education: true });

  const isSelf = isLocal(participant);
  /** The local device state is live for one's own mic; the participant record can lag behind it. */
  const isMicOn = (isSelf ? microphoneStatus : participant.microphoneStatus) === DeviceStatus.On;
  /** A student works only their own mic; anyone else's shows as status. */
  const canControl = isSelf || viewerIsTeacher;
  let label = t(isMicOn ? 'Participants.MicOnHint' : 'Participants.MicOffHint');
  if (canControl) {
    label = isMicOn
      ? t('Participants.MicClose')
      : t(viewerIsTeacher && !isSelf ? 'Education.Roster.RequestMic' : 'Participants.MicOpen');
  }
  const classes = [className, isMicOn ? 'is-on' : ''].filter(Boolean).join(' ');
  const icon = isMicOn ? <IconMic size={size} /> : <IconMicOff size={size} />;

  if (!canControl) {
    return <span className={classes} title={label} aria-label={label}>{icon}</span>;
  }
  return (
    <button className={classes} type="button" title={label} aria-label={label} onClick={() => toggleMic(participant)}>
      {icon}
    </button>
  );
}

export default MicControlButton;
