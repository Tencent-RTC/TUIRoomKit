import type { ShareLink } from '../../../core';
import { useEffect, useState } from 'react';
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconCopy,
  TUIAvatar,
  TUICopyButton,
  TUIIconButton,
  TUIPopover,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { useMeetingInfo, useRoomElapsed } from './useRoomInfo';
import './CurrentRoomInfoPC.scss';

export interface CurrentRoomInfoPCProps {
  shareLink?: ShareLink;
  narrow?: boolean;
}

export function CurrentRoomInfoPC(props: CurrentRoomInfoPCProps) {
  const { narrow } = props;
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const {
    roomId,
    displayRoomName,
    owner,
    ownerName,
    fields,
    copiedKeys,
    isCopyFailed,
    copyField,
    copyInvitation,
  } = useMeetingInfo(undefined, props.shareLink);
  const elapsedTime = useRoomElapsed();
  const isInvitationCopied = copiedKeys.has('invitation');

  useEffect(() => {
    setIsOpen(false);
  }, [roomId]);

  return (
    <TUIPopover
      open={isOpen}
      placement="bottom-start"
      offset={6}
      unstyled
      onUpdateOpen={setIsOpen}
      contentSlot={(
        <section
          className={['room-info-card', narrow ? 'is-narrow' : ''].filter(Boolean).join(' ')}
          role="dialog"
          aria-label={t('RoomInfo.Details')}
        >
          <header className="room-info-card-header">
            <h2 title={displayRoomName}>
              {displayRoomName}
            </h2>
            <TUIIconButton
              className="room-info-card-close"
              aria-label={t('RoomInfo.Close')}
              onClick={() => setIsOpen(false)}
            >
              <IconClose size={12} />
            </TUIIconButton>
          </header>
          <div className="room-info-card-body">
            <div className="room-info-card-fields">
              {fields.map(field => (
                <div key={field.key} className="room-info-card-field">
                  <span className="room-info-card-label">{field.label}</span>
                  <span
                    className={['room-info-card-value', field.key === 'link' ? 'link' : 'num'].join(' ')}
                    title={field.raw}
                  >
                    {field.value || '—'}
                  </span>
                  {field.raw && (
                    <TUICopyButton
                      className="room-info-card-icon"
                      copied={copiedKeys.has(field.key)}
                      aria-label={t('RoomInfo.Copy', { field: field.label })}
                      title={t('RoomInfo.Copy', { field: field.label })}
                      onClick={() => {
                        void copyField(field.key, field.raw);
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="room-info-card-host">
              <TUIAvatar src={owner?.avatarUrl} alt={owner?.userName || owner?.userId} size={22} />
              <div className="room-info-card-host-info">
                <div className="room-info-card-host-name" title={ownerName}>
                  {ownerName}
                </div>
                <div className="room-info-card-host-label">
                  {t('RoomInfo.Host')}
                </div>
              </div>
            </div>
            <button
              className={['room-info-card-copy', isInvitationCopied ? 'is-copied' : ''].filter(Boolean).join(' ')}
              type="button"
              disabled={!roomId}
              onClick={() => {
                void copyInvitation();
              }}
            >
              {isInvitationCopied
                ? <IconCheck key="check-invitation" className="room-info-card-check" size={12} />
                : <IconCopy key="copy-invitation" size={12} />}
              <span className="room-info-card-button-label">
                {t(isInvitationCopied ? 'RoomInfo.Copied' : 'RoomInfo.Invitation')}
              </span>
            </button>
            {isCopyFailed && (
              <p className="room-info-card-error" role="alert">
                {t('RoomInfo.CopyFailed')}
              </p>
            )}
            <span className="room-info-card-announcement" role="status">
              {copiedKeys.size ? t('RoomInfo.Copied') : ''}
            </span>
          </div>
        </section>
      )}
    >
      <div
        className={[
          'current-room-info',
          isOpen ? 'is-open' : '',
          narrow ? 'is-narrow' : '',
        ].filter(Boolean).join(' ')}
        role="button"
        tabIndex={0}
        aria-label={t('RoomInfo.Details')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span className="current-room-info-title" title={displayRoomName}>
          {displayRoomName}
        </span>
        <span className="current-room-info-time" title={t('RoomInfo.Duration')}>
          {elapsedTime}
        </span>
        <IconChevron className="current-room-info-caret" size={12} />
      </div>
    </TUIPopover>
  );
}

export default CurrentRoomInfoPC;
