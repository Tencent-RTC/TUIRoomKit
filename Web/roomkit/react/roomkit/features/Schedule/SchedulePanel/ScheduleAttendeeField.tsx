import type { ContactListProvider } from '../../../core';
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  IconClose,
  IconInfo,
  IconPlus,
  IconUserPlus,
  TUIAvatar,
  TUIButton,
  TUIEmptyState,
  TUIInput,
  useFloating,
  useOverlay,
} from '../../../base';
import { useI18n } from '../../../i18n';
import UserPickerPC from '../../Participants/UserPickerPC/UserPickerPC';
import { useScheduleAttendees } from '../useScheduleAttendees';
import './ScheduleAttendeeField.scss';

export interface ScheduleAttendeeFieldProps {
  contactList?: ContactListProvider;
  modelValue: string[];
  knownNames?: Record<string, string>;
  onUpdateModelValue?: (value: string[]) => void;
}

export interface ScheduleAttendeeFieldExpose {
  flushInput: () => void;
}

const NO_KNOWN_NAMES: Record<string, string> = {};

export const ScheduleAttendeeField = forwardRef<ScheduleAttendeeFieldExpose, ScheduleAttendeeFieldProps>((props, ref) => {
  const { modelValue, knownNames = NO_KNOWN_NAMES, onUpdateModelValue } = props;
  const { t } = useI18n();
  const attendeeId = `meeting-participant-${useId()}`;
  const {
    searchKeyword, setSearchKeyword, isAttendeeMenuOpen, setIsAttendeeMenuOpen, attendeeHits,
    isContactsOpen, setIsContactsOpen, scheduleAttendees,
    typedUserId, canAddTypedUserId, isUserIdChecking, attendeeEmptyText, addTypedUserId,
    searchAttendees, openContacts, applyContacts, pickAttendee, removeAttendee, addAttendee, flushInput,
  } = useScheduleAttendees({ modelValue, knownNames, contactList: props.contactList }, userIds => onUpdateModelValue?.(userIds));
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuWidth, setMenuWidth] = useState(0);
  const { host, zIndex } = useOverlay({
    lane: 'dropdown',
    open: isAttendeeMenuOpen,
    onClose: () => setIsAttendeeMenuOpen(false),
  }, [fieldRef, menuRef]);
  const { x, y } = useFloating({
    reference: fieldRef,
    floating: menuRef,
    placement: 'bottom-start',
    offset: 4,
    enabled: isAttendeeMenuOpen,
  });
  useEffect(() => {
    if (isAttendeeMenuOpen) {
      setMenuWidth(fieldRef.current?.offsetWidth ?? 0);
    }
  }, [isAttendeeMenuOpen]);
  useImperativeHandle(ref, () => ({ flushInput }));

  return (
    <>
      <div className="sch-field is-attendee">
        <label className="sch-label" htmlFor={attendeeId}>{t('Schedule.Participants')}</label>
        <div className="sch-attendee">
          <div ref={fieldRef} className="sch-attendee-field">
            <TUIInput
              id={attendeeId}
              modelValue={searchKeyword}
              className="sch-participant-input"
              type="text"
              clearable
              {...{ autoComplete: 'off' }}
              placeholder={t('Schedule.ParticipantsPlaceholder')}
              aria-label={t('Schedule.ParticipantsLabel')}
              onUpdateModelValue={value => setSearchKeyword(String(value ?? ''))}
              onInput={value => searchAttendees(String(value ?? ''))}
              onFocus={() => searchAttendees()}
              onEnter={addAttendee}
              suffixSlot={(
                <TUIButton
                  className="sch-attendee-add"
                  variant="ghost"
                  size="sm"
                  title={t('Schedule.PickContacts')}
                  aria-label={t('Schedule.PickContacts')}
                  onClick={openContacts}
                >
                  <IconUserPlus size={16} />
                </TUIButton>
              )}
            />
          </div>
          {host && isAttendeeMenuOpen && createPortal(
            <div
              ref={menuRef}
              className="rk-float sch-attendee-menu"
              style={{ left: `${x}px`, top: `${y}px`, zIndex, width: `${menuWidth}px` }}
            >
              {!attendeeHits.length && !canAddTypedUserId && isUserIdChecking && (
                <div className="sch-attendee-empty">{attendeeEmptyText}</div>
              )}
              {!attendeeHits.length && !canAddTypedUserId && !isUserIdChecking && (
                <TUIEmptyState compact title={attendeeEmptyText} />
              )}
              {attendeeHits.map(hit => (
                <div key={hit.userId} className="sch-attendee-hit" onClick={() => pickAttendee(hit.userId)}>
                  <TUIAvatar className="sch-attendee-hit-av" size={15} src={hit.avatarUrl} alt={hit.displayName} />
                  <span className="sch-attendee-hit-name">{hit.displayName}</span>
                </div>
              ))}
              {canAddTypedUserId && (
                <>
                  {attendeeHits.length > 0
                    ? <div className="sch-attendee-uid-sep" />
                    : (
                      <p className="sch-attendee-uid-hint">
                        <IconInfo size={12} />
                        <span>{t('UserPicker.UserIdNotInContacts', { id: typedUserId })}</span>
                      </p>
                    )}
                  <div
                    className="sch-attendee-hit sch-attendee-uid-action"
                    role="button"
                    tabIndex={0}
                    onClick={addTypedUserId}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addTypedUserId();
                      }
                    }}
                  >
                    <span className="sch-attendee-uid-icon"><IconUserPlus size={18} /></span>
                    <span className="sch-attendee-uid-text">
                      <span className="sch-attendee-uid-title">
                        {t('UserPicker.UserIdAddTitle')}
                        <code>{typedUserId}</code>
                      </span>
                      <span className="sch-attendee-uid-desc">{t('UserPicker.UserIdAddDesc')}</span>
                    </span>
                    <span className="sch-attendee-uid-btn">
                      <IconPlus size={10} />
                      {t('UserPicker.UserIdAdd')}
                    </span>
                  </div>
                </>
              )}
            </div>,
            host,
          )}
          {scheduleAttendees.length > 0 && (
            <div className="sch-attendee-chips">
              {scheduleAttendees.map(attendee => (
                <span key={attendee.userId} className="sch-attendee-chip">
                  <TUIAvatar className="sch-attendee-chip-av" size={20} src={attendee.avatarUrl} alt={attendee.displayName} />
                  <span className="sch-attendee-chip-name">{attendee.displayName}</span>
                  <TUIButton
                    className="sch-attendee-chip-x"
                    variant="ghost"
                    size="sm"
                    aria-label={t('Schedule.RemoveParticipant', { userId: attendee.displayName })}
                    onClick={() => removeAttendee(attendee.userId)}
                  >
                    <IconClose size={10} />
                  </TUIButton>
                </span>
              ))}
              <span className="sch-attendee-count">{t('Schedule.AttendeeCount', { count: scheduleAttendees.length })}</span>
            </div>
          )}
        </div>
      </div>
      <UserPickerPC
        contactList={props.contactList}
        open={isContactsOpen}
        onUpdateOpen={setIsContactsOpen}
        mode="schedule"
        canAddByUserId
        selectedIds={modelValue}
        onConfirm={applyContacts}
      />
    </>
  );
});

ScheduleAttendeeField.displayName = 'ScheduleAttendeeField';

export default ScheduleAttendeeField;
