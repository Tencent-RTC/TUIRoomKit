import type { ContactListProvider } from '../../../core';
import { useEffect, useId, useRef } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import type { RoomInfo } from 'tuikit-atomicx-react/room';
import { IconCalendar, TUIButton, TUICheckbox, TUIDatePicker, TUIDialog, TUIInput, TUIOption, TUISelect } from '../../../base';
import { useI18n } from '../../../i18n';
import ScheduleShareDialog from '../ScheduledListPC/ScheduleShareDialog';
import { useScheduleForm } from '../useScheduleForm';
import ScheduleAttendeeField from './ScheduleAttendeeField';
import type { ScheduleAttendeeFieldExpose } from './ScheduleAttendeeField';
import { PASSWORD_LENGTH, TOPIC_MAX } from './scheduleForm';
import type { ScheduleOutcome, ScheduleRoomInput } from './scheduleForm';
import {
  DURATION_MINUTES, TIMEZONE_VALUES, WEEKDAY_SHORT_KEYS, durationLabel,
  formatScheduleDate, formatScheduleMonth, timeSlots, timezoneLabel,
} from './scheduleUtils';
import type { TimezoneValue } from './scheduleUtils';
import './SchedulePanel.scss';

export interface SchedulePanelProps {
  contactList?: ContactListProvider;
  open: boolean;
  userName: string;
  defaultRoomName?: string;
  onClosed?: () => void;
  meeting?: RoomInfo | null;
  /** Replaces the built-in booking and update; omit it to let RoomKit call the engine. */
  schedule?: (input: ScheduleRoomInput) => Promise<ScheduleOutcome>;
  className?: string;
  style?: CSSProperties;
  onUpdateOpen?: (open: boolean) => void;
  onScheduled?: (roomId: string, input: ScheduleRoomInput) => void;
}

const slots = timeSlots();

export function SchedulePanel(props: SchedulePanelProps) {
  const { open, userName, className, style, onUpdateOpen } = props;
  const { t } = useI18n();
  const topicId = `meeting-topic-${useId()}`;
  const attendeeField = useRef<ScheduleAttendeeFieldExpose>(null);
  const {
    form, setForm, isSubmitting, isEditing, knownAttendeeNames, isShareOpen, setIsShareOpen, shareMeeting,
    setPasswordProtected, setPassword, submit,
  } = useScheduleForm(props, () => attendeeField.current?.flushInput());
  const weekdays = WEEKDAY_SHORT_KEYS.map(key => t(key));

  const visible = open || isShareOpen;
  const wasVisible = useRef(visible);
  useEffect(() => {
    if (wasVisible.current && !visible) {
      props.onClosed?.();
    }
    wasVisible.current = visible;
  }, [visible, props.onClosed]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function submitText() {
    if (isSubmitting) return t('Schedule.Submitting');
    return isEditing ? t('Schedule.Save') : t('Schedule.Confirm');
  }

  return (
    <div className={['schedule-dialog', className ?? ''].filter(Boolean).join(' ')} style={style}>
      <TUIDialog
        open={open}
        title={isEditing ? t('Schedule.EditTitle') : t('Schedule.Title')}
        width="540px"
        confirmText=""
        cancelText=""
        closable={!isSubmitting}
        closeOnOverlay={!isSubmitting}
        closeOnEsc={!isSubmitting}
        onUpdateOpen={value => onUpdateOpen?.(value)}
        footerSlot={(
          <div className="schedule-footer">
            <TUIButton className="footer-button" variant="secondary" disabled={isSubmitting} onClick={() => onUpdateOpen?.(false)}>
              {t('Schedule.Cancel')}
            </TUIButton>
            <TUIButton className="footer-button is-primary" variant="primary" disabled={isSubmitting} onClick={() => void submit()}>
              {submitText()}
            </TUIButton>
          </div>
        )}
      >
        <form className="schedule-body" onSubmit={onSubmit}>
          <fieldset className="schedule-fields" disabled={isSubmitting}>
            <div className="sch-field">
              <label className="sch-label" htmlFor={topicId}>{t('Schedule.Topic')}</label>
              <TUIInput
                id={topicId}
                modelValue={form.roomName}
                className="sch-topic-card"
                placeholder={t('Schedule.TopicPlaceholder')}
                maxlength={TOPIC_MAX}
                onUpdateModelValue={value => setForm({ roomName: String(value ?? '') })}
              />
            </div>
            <div className="sch-field">
              <span className="sch-label">{t('Schedule.Start')}</span>
              <div className="sch-time-row">
                <TUIDatePicker
                  modelValue={form.date}
                  disablePast
                  weekdays={weekdays}
                  prevMonthLabel={t('Schedule.PrevMonth')}
                  nextMonthLabel={t('Schedule.NextMonth')}
                  formatMonth={formatScheduleMonth}
                  onChange={value => setForm({ date: value })}
                >
                  {({ open: isDatePickerOpen }) => (
                    <div className={['sch-time-card', isDatePickerOpen ? 'is-open' : ''].filter(Boolean).join(' ')}>
                      <span className="sch-time-icon"><IconCalendar size={14} /></span>
                      <span className="sch-time-value-text">{formatScheduleDate(form.date)}</span>
                    </div>
                  )}
                </TUIDatePicker>
                <TUISelect className="sch-select" modelValue={form.time} onChange={value => setForm({ time: String(value) })}>
                  {slots.map(slot => <TUIOption key={slot} value={slot} />)}
                </TUISelect>
              </div>
            </div>
            <div className="sch-field">
              <span className="sch-label">{t('Schedule.Duration')}</span>
              <TUISelect className="sch-select" modelValue={form.duration} onChange={value => setForm({ duration: Number(value) })}>
                {DURATION_MINUTES.map(minutes => (
                  <TUIOption key={minutes} value={minutes} label={durationLabel(minutes)} />
                ))}
              </TUISelect>
            </div>
            <div className="sch-field">
              <span className="sch-label">{t('Schedule.Timezone')}</span>
              <TUISelect
                className="sch-select"
                modelValue={form.timezone}
                onChange={value => setForm({ timezone: value as TimezoneValue })}
              >
                {TIMEZONE_VALUES.map(zone => <TUIOption key={zone} value={zone} label={timezoneLabel(zone)} />)}
              </TUISelect>
            </div>
            <ScheduleAttendeeField
              contactList={props.contactList}
              ref={attendeeField}
              modelValue={form.scheduleAttendees}
              knownNames={knownAttendeeNames}
              onUpdateModelValue={scheduleAttendees => setForm({ scheduleAttendees })}
            />
            {!isEditing && (
              <div className="sch-policy">
                <div className="sch-field sch-field-opts">
                  <span className="sch-label">{t('Schedule.Security')}</span>
                  <div className="sch-check-col">
                    <TUICheckbox modelValue={form.isPasswordProtected} onChange={() => setPasswordProtected(!form.isPasswordProtected)}>
                      {t('Schedule.RoomPassword')}
                    </TUICheckbox>
                    {form.isPasswordProtected && (
                      <div className="sch-pw-wrap">
                        <TUIInput
                          className="sch-pw-field"
                          modelValue={form.password}
                          type="password"
                          showPassword
                          status={form.hasPasswordError ? 'error' : 'default'}
                          maxlength={PASSWORD_LENGTH}
                          placeholder={t('Schedule.PasswordPlaceholder', { length: PASSWORD_LENGTH })}
                          onUpdateModelValue={setPassword}
                        />
                        {form.hasPasswordError && (
                          <div className="sch-pw-hint is-on">
                            {t('Schedule.Error.Password', { length: PASSWORD_LENGTH })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="sch-field sch-field-opts">
                  <span className="sch-label">{t('Schedule.Members')}</span>
                  <div className="sch-check-col">
                    <TUICheckbox
                      modelValue={form.isAllMicrophoneDisabled}
                      onUpdateModelValue={value => setForm({ isAllMicrophoneDisabled: value })}
                    >
                      {t('Schedule.OptionMuteAll')}
                    </TUICheckbox>
                    <TUICheckbox
                      modelValue={form.isAllCameraDisabled}
                      onUpdateModelValue={value => setForm({ isAllCameraDisabled: value })}
                    >
                      {t('Schedule.MuteVideo')}
                    </TUICheckbox>
                  </div>
                </div>
              </div>
            )}
          </fieldset>
        </form>
      </TUIDialog>
      <ScheduleShareDialog open={isShareOpen} onUpdateOpen={setIsShareOpen} meeting={shareMeeting} mode="success" hostName={userName} />
    </div>
  );
}

export default SchedulePanel;
