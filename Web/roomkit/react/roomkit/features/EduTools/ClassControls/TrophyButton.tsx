/* Renders only the icon button; the roster cell and the seat overlay style it from outside. */
import type { ReactNode } from 'react';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconTrophyUi, useI18n } from '../../../base';
import { useParticipantPermission } from '../../Participants/participantData';
import { readTrophyCount, useSendTrophy } from '../Trophy/trophyActions';

export interface TrophyButtonProps {
  /** A student: only students receive trophies. */
  participant: RoomParticipant;
  viewerIsTeacher: boolean;
  size: number;
  className?: string;
  /** Room for a count badge; the roster puts the student's trophy count here. */
  children?: ReactNode;
}

export function TrophyButton(props: TrophyButtonProps) {
  const { participant, viewerIsTeacher, size, className, children } = props;
  const { t } = useI18n();
  const { isLocal } = useParticipantPermission();
  const sendTrophy = useSendTrophy();

  const hasTrophy = readTrophyCount(participant) > 0;
  /** Only the teacher awards, and never to themselves. */
  const canControl = viewerIsTeacher && !isLocal(participant);
  const label = t(canControl ? 'Education.Roster.GiveTrophy' : 'Education.Roster.Trophy');
  const classes = [className, hasTrophy ? 'is-on' : ''].filter(Boolean).join(' ');

  if (!canControl) {
    return (
      <span className={classes} title={label} aria-label={label}>
        <IconTrophyUi size={size} />
        {children}
      </span>
    );
  }
  return (
    <button className={classes} type="button" title={label} aria-label={label} onClick={() => sendTrophy(participant)}>
      <IconTrophyUi size={size} />
      {children}
    </button>
  );
}

export default TrophyButton;
