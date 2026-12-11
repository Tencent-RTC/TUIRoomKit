import type { CSSProperties } from 'react';
import { IconMembers } from '../../../base';
import { useI18n } from '../../../i18n';
import ToolbarButtonPC from '../../../layouts/ToolbarButtonPC/ToolbarButtonPC';
import { useParticipantAutoLoad, useParticipantCount } from '../participantData';
import './ParticipantButtonPC.scss';

export interface ParticipantButtonPCProps {
  active?: boolean;
  label?: string;
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
}

export function ParticipantButtonPC(props: ParticipantButtonPCProps) {
  const { active = false, label = '', onClick, className, style } = props;
  const { t } = useI18n();

  const { refreshParticipants } = useParticipantAutoLoad();
  const { count, countLabel } = useParticipantCount();

  /** The room watch can miss the first empty load if the engine is not ready yet. */
  function handleClick() {
    void refreshParticipants();
    onClick?.();
  }

  return (
    <ToolbarButtonPC
      className={className}
      style={style}
      label={label || t('Participants.Panel')}
      icon={IconMembers}
      active={active}
      onClick={handleClick}
      badgeSlot={count > 0 && (
        <span className="participant-button-badge" aria-hidden="true">{countLabel}</span>
      )}
    />
  );
}

export default ParticipantButtonPC;
