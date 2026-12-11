/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import { DeviceStatus, useDeviceState } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconCam, IconCamOff, useI18n } from '../../../base';
import { useParticipantActions } from '../../Participants/participantActions';
import { useParticipantPermission } from '../../Participants/participantData';

export interface CameraControlButtonProps {
  participant: RoomParticipant;
  /** The teacher may close anyone's camera and ask anyone to open it. */
  viewerIsTeacher: boolean;
  size: number;
  className?: string;
}

export function CameraControlButton(props: CameraControlButtonProps) {
  const { participant, viewerIsTeacher, size, className } = props;
  const { t } = useI18n();
  const { cameraStatus } = useDeviceState();
  const { isLocal } = useParticipantPermission();
  const { toggleCam } = useParticipantActions({ education: true });

  const isSelf = isLocal(participant);
  /** The local device state is live for one's own camera; the participant record can lag behind it. */
  const isCameraOn = (isSelf ? cameraStatus : participant.cameraStatus) === DeviceStatus.On;
  /** A student works only their own camera; anyone else's shows as status. */
  const canControl = isSelf || viewerIsTeacher;
  let label = t(isCameraOn ? 'Participants.CamOnHint' : 'Participants.CamOffHint');
  if (canControl) {
    label = isCameraOn
      ? t('Participants.CamClose')
      : t(viewerIsTeacher && !isSelf ? 'Education.Roster.RequestCamera' : 'Participants.CamOpen');
  }
  const classes = [className, isCameraOn ? 'is-on' : ''].filter(Boolean).join(' ');
  const icon = isCameraOn ? <IconCam size={size} /> : <IconCamOff size={size} />;

  if (!canControl) {
    return <span className={classes} title={label} aria-label={label}>{icon}</span>;
  }
  return (
    <button className={classes} type="button" title={label} aria-label={label} onClick={() => toggleCam(participant)}>
      {icon}
    </button>
  );
}

export default CameraControlButton;
