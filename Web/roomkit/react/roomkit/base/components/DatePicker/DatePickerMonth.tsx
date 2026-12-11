import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { IconChevron } from '../../icons';
import { TUIButton } from '../Button';
import { TUIPopover } from '../Popover';
import { calendarCells, canShiftMonth, isDateInRange, toDateKey } from './calendar';

const DEFAULT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface DatePickerMonthProps {
  /** Dropdown around the same month grid. Card board when false. */
  popover?: boolean;
  /** Disables the dropdown trigger. */
  disabled?: boolean;
  /** `YYYY-MM-DD` in local time. */
  modelValue: string;
  min?: string;
  max?: string;
  /** Raises `min` to the current day. Re-read when the dropdown opens. */
  disablePast?: boolean;
  /** Seven labels, Sunday first. */
  weekdays?: string[];
  prevMonthLabel?: string;
  nextMonthLabel?: string;
  formatMonth?: (year: number, month: number) => string;
  markedDays?: ReadonlySet<string> | readonly string[];
  showToday?: boolean;
  todayLabel?: string;
  onUpdateModelValue?: (value: string) => void;
  onChange?: (value: string) => void;
  onToday?: () => void;
  /** Anchor content; a function receives the panel open state. */
  children?: ReactNode | ((scope: { open: boolean }) => ReactNode);
}

interface MonthView {
  year: number;
  month: number;
}

function resolveMin(disablePast: boolean, min: string | undefined, todayKey: string): string | undefined {
  if (!disablePast) return min;
  return min && min > todayKey ? min : todayKey;
}

function resolveView(
  modelValue: string,
  minDate: string | undefined,
  max: string | undefined,
  todayKey: string,
): MonthView {
  const anchor = modelValue && /^\d{4}-\d{2}-\d{2}$/.test(modelValue) && isDateInRange(modelValue, minDate, max)
    ? modelValue
    : minDate ?? todayKey;
  const [year, month] = anchor.split('-').map(Number);
  return { year, month };
}

function isMarked(iso: string, marks: DatePickerMonthProps['markedDays']): boolean {
  if (!marks) return false;
  if (Array.isArray(marks)) return marks.includes(iso);
  return (marks as ReadonlySet<string>).has(iso);
}

export function DatePickerMonth(props: DatePickerMonthProps) {
  const {
    popover = false,
    disabled = false,
    modelValue,
    min,
    max,
    disablePast = false,
    weekdays = DEFAULT_WEEKDAYS,
    prevMonthLabel = 'Previous month',
    nextMonthLabel = 'Next month',
    formatMonth,
    markedDays,
    showToday = true,
    todayLabel = 'Today',
    onUpdateModelValue,
    onChange,
    onToday,
    children,
  } = props;

  const [isOpen, setIsOpen] = useState(false);
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));
  const [view, setView] = useState<MonthView>(() => {
    const today = toDateKey(new Date());
    return resolveView(modelValue, resolveMin(disablePast, min, today), max, today);
  });

  const minDate = resolveMin(disablePast, min, todayKey);
  const cells = calendarCells(view.year, view.month);
  const canPrevMonth = canShiftMonth(view.year, view.month, -1, minDate, max);
  const canNextMonth = canShiftMonth(view.year, view.month, 1, minDate, max);
  const monthTitle = formatMonth
    ? formatMonth(view.year, view.month)
    : new Date(view.year, view.month - 1, 1).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });

  function syncView(today: string = todayKey) {
    setView(resolveView(modelValue, resolveMin(disablePast, min, today), max, today));
  }

  useEffect(() => {
    syncView();
    // Paging stays put until the selected day changes, matching the Vue watch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelValue]);

  function setOpen(open: boolean) {
    setIsOpen(open);
    if (open) {
      const nextToday = toDateKey(new Date());
      setTodayKey(nextToday);
      syncView(nextToday);
    }
  }

  function shiftMonth(offset: number) {
    if (!canShiftMonth(view.year, view.month, offset, minDate, max)) return;
    const cursor = new Date(view.year, view.month - 1 + offset, 1);
    setView({ year: cursor.getFullYear(), month: cursor.getMonth() + 1 });
  }

  function pick(iso: string) {
    if (!isDateInRange(iso, minDate, max)) return;
    onUpdateModelValue?.(iso);
    onChange?.(iso);
    if (popover) setIsOpen(false);
  }

  function goToday() {
    const nextToday = toDateKey(new Date());
    setTodayKey(nextToday);
    onToday?.();
    const nextMin = resolveMin(disablePast, min, nextToday);
    if (!isDateInRange(nextToday, nextMin, max)) return;
    onUpdateModelValue?.(nextToday);
    onChange?.(nextToday);
    if (popover) setIsOpen(false);
  }

  function dayClass(iso: string, muted: boolean): string {
    let outside = '';
    if (muted) outside = popover ? 'is-muted' : 'is-out';
    let selected = '';
    if (iso === modelValue) selected = popover ? 'is-active' : 'is-on';
    return [
      'rk-date-picker-day',
      outside,
      !isDateInRange(iso, minDate, max) ? 'is-disabled' : '',
      !popover && iso < todayKey ? 'is-past' : '',
      iso === todayKey ? 'is-today' : '',
      selected,
    ].filter(Boolean).join(' ');
  }

  const grid = (
    <>
      <div className="rk-date-picker-week" aria-hidden={popover ? undefined : true}>
        {weekdays.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </div>
      <div className="rk-date-picker-grid">
        {cells.map((cell) => {
          if (popover) {
            return (
              <div
                key={cell.iso}
                className={dayClass(cell.iso, cell.muted)}
                onClick={() => pick(cell.iso)}
              >
                {cell.day}
              </div>
            );
          }
          return (
            <button
              key={cell.iso}
              type="button"
              className={dayClass(cell.iso, cell.muted)}
              aria-pressed={cell.iso === modelValue}
              disabled={!isDateInRange(cell.iso, minDate, max)}
              onClick={() => pick(cell.iso)}
            >
              <b>{cell.day}</b>
              {isMarked(cell.iso, markedDays) && <i className="rk-date-picker-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </>
  );

  if (!popover) {
    return (
      <div className="rk-date-picker is-card">
        <div className="rk-date-picker-card-head">
          <b className="rk-date-picker-card-title">{monthTitle}</b>
          <div className="rk-date-picker-card-nav">
            {showToday && (
              <button type="button" className="rk-date-picker-card-today" onClick={goToday}>
                {todayLabel}
              </button>
            )}
            {[-1, 1].map(delta => (
              <button
                key={delta}
                type="button"
                className="rk-date-picker-card-arrow"
                aria-label={delta < 0 ? prevMonthLabel : nextMonthLabel}
                disabled={delta < 0 ? !canPrevMonth : !canNextMonth}
                onClick={() => shiftMonth(delta)}
              >
                <IconChevron className={`rk-date-picker-card-arrow-icon${delta < 0 ? ' is-prev' : ''}`} />
              </button>
            ))}
          </div>
        </div>
        {grid}
      </div>
    );
  }

  const anchor = typeof children === 'function' ? children({ open: isOpen }) : children;

  return (
    <div className="rk-date-picker">
      <TUIPopover
        open={isOpen}
        placement="bottom-start"
        offset={4}
        padded={false}
        disabled={disabled}
        onUpdateOpen={setOpen}
        contentSlot={(
          <div className="rk-date-picker-panel">
            <div className="rk-date-picker-head">
              <TUIButton
                className="rk-date-picker-nav"
                variant="ghost"
                size="sm"
                aria-label={prevMonthLabel}
                disabled={!canPrevMonth}
                onClick={() => shiftMonth(-1)}
              >
                <IconChevron className="rk-date-picker-prev" size={14} />
              </TUIButton>
              <div className="rk-date-picker-title">{monthTitle}</div>
              <TUIButton
                className="rk-date-picker-nav"
                variant="ghost"
                size="sm"
                aria-label={nextMonthLabel}
                disabled={!canNextMonth}
                onClick={() => shiftMonth(1)}
              >
                <IconChevron className="rk-date-picker-next" size={14} />
              </TUIButton>
            </div>
            {grid}
          </div>
        )}
      >
        {anchor}
      </TUIPopover>
    </div>
  );
}
