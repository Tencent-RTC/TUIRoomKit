import type { ShareLink } from '../../../core';
import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { IconChevron, TUIPopover, TUIPopup } from '../../../base';
import { useI18n } from '../../../i18n';
import { useEduClassTimer, useRoomIdentity } from '../CurrentRoomInfoPC/useRoomInfo';
import EduRoomInfoCard from '../CurrentRoomInfoPC/EduRoomInfoCard';
import './CurrentEduRoomInfoMobile.scss';

export interface CurrentEduRoomInfoMobileProps {
  shareLink?: ShareLink;
  roomName?: string;
  orientation?: 'portrait' | 'landscape';
}

/**
 * Education H5 classroom chip. Landscape opens the classroom card under the name.
 * Portrait opens the classroom sheet. The meeting chip stays `CurrentRoomInfoMobile`.
 */
export function CurrentEduRoomInfoMobile(props: CurrentEduRoomInfoMobileProps) {
  const { roomName, orientation } = props;
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const { roomId, displayRoomName } = useRoomIdentity(roomName);

  /* Class timer shared with the PC chip: a booked class counts from the booked
     start, so an early entry shows no timer until the booked time arrives. */
  const elapsedTime = useEduClassTimer();

  useEffect(() => {
    setIsOpen(false);
  }, [orientation, roomId]);

  function toggleOpen() {
    setIsOpen(!isOpen);
  }

  /** Enter / Space act like a tap on the chip. */
  function onChipKeyDown(event: KeyboardEvent<HTMLDivElement>, press: () => void) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    event.preventDefault();
    press();
  }

  const chipContent = (
    <>
      <span className="current-room-info-mobile-title">{displayRoomName}</span>
      {elapsedTime && <span className="current-room-info-mobile-time">{elapsedTime}</span>}
      <IconChevron className="current-room-info-mobile-caret" size={12} />
    </>
  );

  // Landscape drops the classroom card under the name. Portrait uses the sheet.
  if (orientation === 'landscape') {
    return (
      <TUIPopover
        open={isOpen}
        placement="bottom-start"
        offset={5}
        unstyled
        onUpdateOpen={setIsOpen}
        contentSlot={<EduRoomInfoCard shareLink={props.shareLink} roomName={roomName} />}
      >
        <div
          className={['current-room-info-mobile', 'is-edu', 'is-landscape', isOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
          role="button"
          tabIndex={0}
          aria-label={t('Education.Info.Sheet')}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          // The popover opens on click, so Enter / Space forward a click to the chip.
          onKeyDown={event => onChipKeyDown(event, () => event.currentTarget.click())}
        >
          {chipContent}
        </div>
      </TUIPopover>
    );
  }

  return (
    <>
      <div
        className={['current-room-info-mobile', 'is-edu', isOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
        role="button"
        tabIndex={0}
        aria-label={t('Education.Info.Sheet')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={toggleOpen}
        onKeyDown={event => onChipKeyDown(event, toggleOpen)}
      >
        {chipContent}
      </div>

      <TUIPopup
        open={isOpen}
        height="auto"
        onUpdateOpen={setIsOpen}
        headerSlot={(
          <div className="edu-room-info-sheet-title">
            {t('Education.Info.Sheet')}
          </div>
        )}
      >
        <EduRoomInfoCard shareLink={props.shareLink} plain roomName={roomName} />
      </TUIPopup>
    </>
  );
}

export default CurrentEduRoomInfoMobile;
