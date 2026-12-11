/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconEduWhiteboardAuth, IconEduWhiteboardAuthOff, useI18n } from '../../../base';
import { participantDisplayName, useParticipantPermission } from '../../Participants/participantData';
import { useClassroomProtocol } from '../classroomProtocol';

export interface BoardAuthButtonProps {
  /** A student: only students are granted drawing on the shared content. */
  participant: RoomParticipant;
  viewerIsTeacher: boolean;
  size: number;
  className?: string;
}

export function BoardAuthButton(props: BoardAuthButtonProps) {
  const { participant, viewerIsTeacher, size, className } = props;
  const { t } = useI18n();
  const { isLocal } = useParticipantPermission();
  const { isBoardAuthorized, setBoardAuthorized } = useClassroomProtocol();

  const isAuthorized = isBoardAuthorized(participant);
  /** Only the teacher grants, and never to themselves. */
  const canControl = viewerIsTeacher && !isLocal(participant);
  const label = t(isAuthorized ? 'Education.Roster.RevokeBoard' : 'Education.Roster.AuthorizeBoard');
  const classes = [className, isAuthorized ? 'is-on' : ''].filter(Boolean).join(' ');
  const icon = isAuthorized ? <IconEduWhiteboardAuth size={size} /> : <IconEduWhiteboardAuthOff size={size} />;

  if (!canControl) {
    return <span className={classes} title={label} aria-label={label}>{icon}</span>;
  }
  return (
    <button
      className={classes}
      type="button"
      title={label}
      aria-label={label}
      onClick={() => setBoardAuthorized(participant, participantDisplayName(participant), !isAuthorized)}
    >
      {icon}
    </button>
  );
}

export default BoardAuthButton;
