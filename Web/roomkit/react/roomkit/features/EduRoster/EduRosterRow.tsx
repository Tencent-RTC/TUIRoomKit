import { IconBan, IconKick, TUIAvatar, useI18n } from '../../base';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import BoardAuthButton from '../EduTools/ClassControls/BoardAuthButton';
import CameraControlButton from '../EduTools/ClassControls/CameraControlButton';
import MicControlButton from '../EduTools/ClassControls/MicControlButton';
import TrophyButton from '../EduTools/ClassControls/TrophyButton';
import { useParticipantActions } from '../Participants/participantActions';
import './EduRosterRow.scss';

/** Roster cell columns; each entry renders one cell after the name. */
export type EduRosterColumnKey = 'mic' | 'cam' | 'trophy' | 'board' | 'mute' | 'kick';

/** One roster row. Offline rows are booked students who have not entered. */
export interface EduRosterRowData {
  /** Present members only. Offline rows have no room participant. */
  participant?: RoomParticipant;
  userId: string;
  name: string;
  avatarUrl: string;
  isSelf: boolean;
  /** The room owner row, pinned on top; trophy/board/mute/kick show a dash on it. */
  isTeacher: boolean;
  /** Booked for the class, but not in the room yet. Every action cell is a dash. */
  isOffline: boolean;
  trophyCount: number;
}

export interface EduRosterRowProps {
  row: EduRosterRowData;
  columns: EduRosterColumnKey[];
  /** The room owner is the teacher in the onetoone classroom. */
  viewerIsTeacher: boolean;
}

/** Columns that make no sense on the teacher row render a plain dash instead of an icon. */
const DASH_KEYS: EduRosterColumnKey[] = ['trophy', 'board', 'mute', 'kick'];

export function EduRosterRow(props: EduRosterRowProps) {
  const { row, columns, viewerIsTeacher } = props;
  const { t } = useI18n();
  const { toggleChat, kick } = useParticipantActions({ education: true });

  const isMuted = Boolean(row.participant?.isMessageDisabled);
  /** Muting and removing are the teacher's, on anyone but themselves. */
  const canModerate = viewerIsTeacher && !row.isSelf;

  function renderCell(key: EduRosterColumnKey) {
    if (row.isOffline) {
      return (
        <span key={key} className={`edu-roster-cell is-${key}`}>
          <span className="edu-roster-cell-dash" aria-hidden="true">–</span>
        </span>
      );
    }
    const { participant } = row;
    if (!participant) return null;
    if (row.isTeacher && DASH_KEYS.includes(key)) {
      return (
        <span key={key} className={`edu-roster-cell is-${key}`}>
          <span className="edu-roster-cell-dash" aria-hidden="true">–</span>
        </span>
      );
    }
    const control = { participant, viewerIsTeacher, size: 16 };
    switch (key) {
      case 'mic':
        return <MicControlButton key={key} className="edu-roster-cell is-mic" {...control} />;
      case 'cam':
        return <CameraControlButton key={key} className="edu-roster-cell is-cam" {...control} />;
      case 'trophy':
        return (
          <TrophyButton key={key} className="edu-roster-cell is-trophy" {...control}>
            {row.trophyCount > 0 && <small className="edu-roster-cell-badge">{row.trophyCount}</small>}
          </TrophyButton>
        );
      case 'board':
        return <BoardAuthButton key={key} className="edu-roster-cell is-board" {...control} />;
      default:
        break;
    }
    const isMute = key === 'mute';
    let label = t('Education.Roster.Remove');
    if (isMute) {
      label = t(isMuted ? 'Education.Roster.Unmute' : 'Education.Roster.Mute');
    }
    const className = ['edu-roster-cell', `is-${key}`, isMute && isMuted ? 'is-on' : ''].filter(Boolean).join(' ');
    const icon = isMute ? <IconBan size={16} /> : <IconKick size={16} />;
    if (!canModerate) {
      return <span key={key} className={className} title={label} aria-label={label}>{icon}</span>;
    }
    return (
      <button
        key={key}
        className={className}
        type="button"
        title={label}
        aria-label={label}
        onClick={() => (isMute ? toggleChat(participant) : kick(participant))}
      >
        {icon}
      </button>
    );
  }

  return (
    <div className={['edu-roster-row', row.isSelf ? 'is-me' : '', row.isOffline ? 'is-offline' : ''].filter(Boolean).join(' ')}>
      <div className="edu-roster-name">
        <TUIAvatar className="edu-roster-name-avatar" src={row.avatarUrl} alt={row.name} size={28} />
        <span className="edu-roster-name-text">{row.name}</span>
        {row.isTeacher && <em className="edu-roster-tag is-teacher">{t('Education.Roster.Teacher')}</em>}
        {row.isSelf && <em className="edu-roster-tag is-me">{t('Participants.Me')}</em>}
        {row.isOffline && <em className="edu-roster-tag is-away">{t('Education.Roster.Offline')}</em>}
      </div>
      {columns.map(renderCell)}
    </div>
  );
}

export default EduRosterRow;
