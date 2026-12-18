import type { ShareLink } from '../../../core';
import { useEffect, useState } from 'react';
import { IconCheck, IconChevron, TUIButton, TUICopyButton, TUIPopup } from '../../../base';
import { useI18n } from '../../../i18n';
import { useMeetingInfo, useRoomElapsed } from '../CurrentRoomInfoPC/useRoomInfo';
import './CurrentRoomInfoMobile.scss';

export interface CurrentRoomInfoMobileProps {
  shareLink?: ShareLink;
  roomName?: string;
}

export function CurrentRoomInfoMobile(props: CurrentRoomInfoMobileProps) {
  const { roomName } = props;
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const {
    roomId,
    displayRoomName,
    ownerName,
    fields,
    copiedKeys,
    isCopyFailed,
    copyField,
    copyInvitation,
  } = useMeetingInfo(roomName, props.shareLink);
  const elapsedTime = useRoomElapsed();
  const isInvitationCopied = copiedKeys.has('invitation');

  useEffect(() => {
    setIsOpen(false);
  }, [roomId]);

  return (
    <>
      <div
        className={['current-room-info-mobile', isOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
        role="button"
        tabIndex={0}
        aria-label={t('RoomInfo.Details')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsOpen(!isOpen);
          }
        }}
      >
        <span className="current-room-info-mobile-title">{displayRoomName}</span>
        <span className="current-room-info-mobile-time">{elapsedTime}</span>
        <IconChevron className="current-room-info-mobile-caret" size={11} />
      </div>

      <TUIPopup
        open={isOpen}
        height="auto"
        onUpdateOpen={setIsOpen}
        headerSlot={(
          <div className="room-info-sheet-head">
            <div className="room-info-sheet-name">
              {displayRoomName}
            </div>
            <div className="room-info-sheet-divider" />
          </div>
        )}
        footerSlot={(
          <div className="room-info-sheet-footer">
            <TUIButton
              className={['room-info-sheet-invite', isInvitationCopied ? 'is-copied' : ''].filter(Boolean).join(' ')}
              variant="primary"
              size="lg"
              block
              icon={isInvitationCopied ? IconCheck : undefined}
              disabled={!roomId}
              onClick={() => {
                void copyInvitation();
              }}
            >
              {t(isInvitationCopied ? 'RoomInfo.Copied' : 'RoomInfo.Invitation')}
            </TUIButton>
          </div>
        )}
      >
        <div className="room-info-sheet-fields">
          <div className="room-info-sheet-row">
            <span className="room-info-sheet-label">{t('RoomInfo.Host')}</span>
            <span className="room-info-sheet-value">{ownerName}</span>
          </div>
          {fields.map(field => (
            <div key={field.key} className="room-info-sheet-row">
              <span className="room-info-sheet-label">{field.label}</span>
              <span className="room-info-sheet-value" title={field.raw}>{field.raw || '—'}</span>
              {field.raw && (
                <TUICopyButton
                  className="room-info-sheet-copy"
                  copied={copiedKeys.has(field.key)}
                  size="lg"
                  tone="brand"
                  aria-label={t('RoomInfo.Copy', { field: field.label })}
                  onClick={() => {
                    void copyField(field.key, field.raw);
                  }}
                />
              )}
            </div>
          ))}
        </div>
        {isCopyFailed && (
          <p className="room-info-sheet-error" role="alert">
            {t('RoomInfo.CopyFailed')}
          </p>
        )}
      </TUIPopup>
    </>
  );
}

export default CurrentRoomInfoMobile;
