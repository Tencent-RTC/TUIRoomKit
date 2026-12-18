import type { ShareLink } from '../../../core';
import { useEffect, useState } from 'react';
import { IconChevron, IconInfo, TUIPopover } from '../../../base';
import { useI18n } from '../../../i18n';
import { useEduClassTimer, useRoomIdentity } from './useRoomInfo';
import EduRoomInfoCard from './EduRoomInfoCard';
import './CurrentEduRoomInfoPC.scss';

/**
 * Education classroom info chip and card: the chip carries an info mark and a
 * class timer, and the card shows the five class rows (title / time / length /
 * room id / room link) with hover copy buttons, per the design. The meeting
 * variant stays `CurrentRoomInfoPC`.
 */
export function CurrentEduRoomInfoPC(props: { shareLink?: ShareLink }) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const { roomId, displayRoomName } = useRoomIdentity();

  /* Class timer shared with the Mobile chip: a booked class counts from the
     booked start, so an early entry shows no timer until the booked time
     arrives. */
  const elapsedTime = useEduClassTimer();

  useEffect(() => {
    setIsOpen(false);
  }, [roomId]);

  return (
    /* Offset 5 drops the card onto the topbar's bottom edge (34px chip in a 44px bar). */
    <TUIPopover
      open={isOpen}
      placement="bottom-start"
      offset={5}
      unstyled
      onUpdateOpen={setIsOpen}
      contentSlot={<EduRoomInfoCard shareLink={props.shareLink} />}
    >
      <div
        className={['edu-room-info', isOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
        role="button"
        tabIndex={0}
        aria-label={t('Education.Info.Sheet')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <IconInfo className="edu-room-info-mark" size={14} />
        <span className="edu-room-info-title" title={displayRoomName}>{displayRoomName}</span>
        {elapsedTime && <span className="edu-room-info-time" title={t('RoomInfo.Duration')}>{elapsedTime}</span>}
        <IconChevron className="edu-room-info-caret" size={12} />
      </div>
    </TUIPopover>
  );
}

export default CurrentEduRoomInfoPC;
