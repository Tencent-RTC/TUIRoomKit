import { useEffect, useState } from 'react';
import { IconChevron } from '../../icons';
import { addDaysToKey, canShiftWeek, isDateInRange, startOfWeek, toDateKey, weekCells } from './calendar';

const DEFAULT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface DatePickerWeekProps {
  /** `YYYY-MM-DD` in local time. */
  modelValue: string;
  min?: string;
  max?: string;
  /** Raises `min` to the current day. */
  disablePast?: boolean;
  /** Seven labels, Sunday first. Chips use the label for that weekday. */
  weekdays?: string[];
  /** Arrow labels for the previous and next week. */
  prevMonthLabel?: string;
  nextMonthLabel?: string;
  formatMonth?: (year: number, month: number) => string;
  /** First day of the strip. Controlled when set; otherwise the Sunday of `modelValue`. */
  weekStart?: string;
  markedDays?: ReadonlySet<string> | readonly string[];
  showToday?: boolean;
  todayLabel?: string;
  onUpdateModelValue?: (value: string) => void;
  onChange?: (value: string) => void;
  onShift?: (delta: number) => void;
  onUpdateWeekStart?: (value: string) => void;
  onToday?: () => void;
}

function resolveMin(disablePast: boolean, min: string | undefined, todayKey: string): string | undefined {
  if (!disablePast) return min;
  return min && min > todayKey ? min : todayKey;
}

function isMarked(iso: string, marks: DatePickerWeekProps['markedDays']): boolean {
  if (!marks) return false;
  if (Array.isArray(marks)) return marks.includes(iso);
  return (marks as ReadonlySet<string>).has(iso);
}

export function DatePickerWeek(props: DatePickerWeekProps) {
  const {
    modelValue,
    min,
    max,
    disablePast = false,
    weekdays = DEFAULT_WEEKDAYS,
    prevMonthLabel = 'Previous week',
    nextMonthLabel = 'Next week',
    formatMonth,
    weekStart,
    markedDays,
    showToday = true,
    todayLabel = 'Today',
    onUpdateModelValue,
    onChange,
    onShift,
    onUpdateWeekStart,
    onToday,
  } = props;

  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));
  const [innerWeekStart, setInnerWeekStart] = useState(() => {
    if (weekStart) return '';
    const today = toDateKey(new Date());
    const floor = resolveMin(disablePast, min, today);
    const anchor = modelValue && /^\d{4}-\d{2}-\d{2}$/.test(modelValue) && isDateInRange(modelValue, floor, max)
      ? modelValue
      : floor ?? today;
    return anchor ? startOfWeek(anchor) : '';
  });
  const isControlledWeek = !!weekStart;
  const weekAnchor = isControlledWeek ? weekStart : innerWeekStart;
  const minDate = resolveMin(disablePast, min, todayKey);

  function anchorIso(today: string): string {
    if (modelValue && /^\d{4}-\d{2}-\d{2}$/.test(modelValue) && isDateInRange(modelValue, resolveMin(disablePast, min, today), max)) {
      return modelValue;
    }
    return resolveMin(disablePast, min, today) ?? today;
  }

  useEffect(() => {
    if (weekStart) return;
    const anchor = anchorIso(todayKey);
    if (anchor) setInnerWeekStart(startOfWeek(anchor));
    // The strip follows the selected day unless the parent owns weekStart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelValue, weekStart]);

  const cells = weekAnchor ? weekCells(weekAnchor) : [];
  const canPrevWeek = canShiftWeek(weekAnchor, -1, minDate, max);
  const canNextWeek = canShiftWeek(weekAnchor, 1, minDate, max);
  const titleIso = modelValue || weekAnchor || todayKey;
  const titleYear = Number(titleIso.slice(0, 4));
  const titleMonth = Number(titleIso.slice(5, 7));
  const monthTitle = formatMonth && titleYear && titleMonth
    ? formatMonth(titleYear, titleMonth)
    : new Date(titleYear || Number(todayKey.slice(0, 4)), (titleMonth || 1) - 1, 1)
      .toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  function weekdayLabel(iso: string): string {
    const [year, month, day] = iso.split('-').map(Number);
    return weekdays[new Date(year, month - 1, day).getDay()] ?? '';
  }

  function shiftWeek(offset: number) {
    if (!canShiftWeek(weekAnchor, offset, minDate, max)) return;
    const next = addDaysToKey(weekAnchor, offset * 7);
    if (isControlledWeek) onUpdateWeekStart?.(next);
    else setInnerWeekStart(next);
    onShift?.(offset);
  }

  function pick(iso: string) {
    if (!isDateInRange(iso, minDate, max)) return;
    onUpdateModelValue?.(iso);
    onChange?.(iso);
  }

  function goToday() {
    const nextToday = toDateKey(new Date());
    setTodayKey(nextToday);
    onToday?.();
    if (!isDateInRange(nextToday, resolveMin(disablePast, min, nextToday), max)) return;
    onUpdateModelValue?.(nextToday);
    onChange?.(nextToday);
  }

  return (
    <div className="rk-date-picker is-week">
      <div className="rk-date-picker-card-head">
        <b className="rk-date-picker-card-title">{monthTitle}</b>
        <div className="rk-date-picker-card-nav">
          {showToday && (
            <button
              type="button"
              className="rk-date-picker-card-today"
              disabled={modelValue === todayKey}
              onClick={goToday}
            >
              {todayLabel}
            </button>
          )}
          {[-1, 1].map(delta => (
            <button
              key={delta}
              type="button"
              className="rk-date-picker-card-arrow"
              aria-label={delta < 0 ? prevMonthLabel : nextMonthLabel}
              disabled={delta < 0 ? !canPrevWeek : !canNextWeek}
              onClick={() => shiftWeek(delta)}
            >
              <IconChevron className={`rk-date-picker-card-arrow-icon${delta < 0 ? ' is-prev' : ''}`} />
            </button>
          ))}
        </div>
      </div>
      <div className="rk-date-picker-chips">
        {cells.map(cell => (
          <button
            key={cell.iso}
            type="button"
            className={[
              'rk-date-picker-chip',
              cell.iso < todayKey ? 'is-past' : '',
              cell.iso === todayKey ? 'is-today' : '',
              cell.iso === modelValue ? 'is-on' : '',
            ].filter(Boolean).join(' ')}
            disabled={!isDateInRange(cell.iso, minDate, max)}
            aria-pressed={cell.iso === modelValue}
            onClick={() => pick(cell.iso)}
          >
            <small>{cell.iso === todayKey ? todayLabel : weekdayLabel(cell.iso)}</small>
            <b>{cell.day}</b>
            <i aria-hidden="true" className={isMarked(cell.iso, markedDays) ? undefined : 'is-hidden'} />
          </button>
        ))}
      </div>
    </div>
  );
}
