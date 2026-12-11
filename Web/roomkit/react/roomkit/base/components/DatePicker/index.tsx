import type { ReactNode } from 'react';
import { DatePickerMonth } from './DatePickerMonth';
import { DatePickerWeek } from './DatePickerWeek';
import './index.scss';

export interface TUIDatePickerProps {
  /**
   * `popover` — trigger plus a dropdown month grid.
   * `card` — always-visible month board.
   * `week` — seven-day strip. Pass `weekStart` to own the window.
   */
  mode?: 'popover' | 'card' | 'week';
  /** `YYYY-MM-DD` in local time. */
  modelValue: string;
  min?: string;
  max?: string;
  /** Raises `min` to the current day, re-read every time the dropdown opens. */
  disablePast?: boolean;
  disabled?: boolean;
  /** Seven labels, Sunday first. Week chips use the label for that weekday. */
  weekdays?: string[];
  /**
   * Arrow labels. Month names in popover and card; pass week names in week mode.
   */
  prevMonthLabel?: string;
  nextMonthLabel?: string;
  formatMonth?: (year: number, month: number) => string;
  /** First day of the week strip. Controlled when set; otherwise the Sunday of `modelValue`. */
  weekStart?: string;
  /** Date keys that show a mark under the day (`mode="card"` or `mode="week"`). */
  markedDays?: ReadonlySet<string> | readonly string[];
  /** Shows the today chip in card and week mode. */
  showToday?: boolean;
  todayLabel?: string;
  onUpdateModelValue?: (value: string) => void;
  onChange?: (value: string) => void;
  /** Week arrow moves the strip by one week. The month board turns its own page. */
  onShift?: (delta: number) => void;
  onUpdateWeekStart?: (value: string) => void;
  onToday?: () => void;
  /** Popover anchor. A function receives the panel open state. */
  children?: ReactNode | ((scope: { open: boolean }) => ReactNode);
}

export function TUIDatePicker({
  mode = 'popover',
  modelValue,
  min,
  max,
  disablePast,
  disabled,
  weekdays,
  prevMonthLabel,
  nextMonthLabel,
  formatMonth,
  weekStart,
  markedDays,
  showToday,
  todayLabel,
  onUpdateModelValue,
  onChange,
  onShift,
  onUpdateWeekStart,
  onToday,
  children,
}: TUIDatePickerProps) {
  if (mode === 'week') {
    return (
      <DatePickerWeek
        modelValue={modelValue}
        min={min}
        max={max}
        disablePast={disablePast}
        weekdays={weekdays}
        prevMonthLabel={prevMonthLabel}
        nextMonthLabel={nextMonthLabel}
        formatMonth={formatMonth}
        weekStart={weekStart}
        markedDays={markedDays}
        showToday={showToday}
        todayLabel={todayLabel}
        onUpdateModelValue={onUpdateModelValue}
        onChange={onChange}
        onShift={onShift}
        onUpdateWeekStart={onUpdateWeekStart}
        onToday={onToday}
      />
    );
  }

  return (
    <DatePickerMonth
      popover={mode !== 'card'}
      disabled={disabled}
      modelValue={modelValue}
      min={min}
      max={max}
      disablePast={disablePast}
      weekdays={weekdays}
      prevMonthLabel={prevMonthLabel}
      nextMonthLabel={nextMonthLabel}
      formatMonth={formatMonth}
      markedDays={markedDays}
      showToday={showToday}
      todayLabel={todayLabel}
      onUpdateModelValue={onUpdateModelValue}
      onChange={onChange}
      onToday={onToday}
    >
      {children}
    </DatePickerMonth>
  );
}

export default TUIDatePicker;
