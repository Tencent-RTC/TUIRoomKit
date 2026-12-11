<template>
  <div class="rk-date-picker is-week">
    <div class="rk-date-picker-card-head">
      <b class="rk-date-picker-card-title">{{ monthTitle }}</b>
      <div class="rk-date-picker-card-nav">
        <button
          v-if="showToday"
          type="button"
          class="rk-date-picker-card-today"
          :disabled="modelValue === todayKey"
          @click="goToday"
        >
          {{ todayLabel }}
        </button>
        <button
          v-for="delta in [-1, 1]"
          :key="delta"
          type="button"
          class="rk-date-picker-card-arrow"
          :aria-label="delta < 0 ? prevMonthLabel : nextMonthLabel"
          :disabled="delta < 0 ? !canPrevWeek : !canNextWeek"
          @click="shiftWeek(delta)"
        >
          <IconChevron
            class="rk-date-picker-card-arrow-icon"
            :class="{ 'is-prev': delta < 0 }"
          />
        </button>
      </div>
    </div>
    <div class="rk-date-picker-chips">
      <button
        v-for="cell in weekDayCells"
        :key="cell.iso"
        type="button"
        class="rk-date-picker-chip"
        :class="{
          'is-past': cell.iso < todayKey,
          'is-today': cell.iso === todayKey,
          'is-on': cell.iso === modelValue,
        }"
        :disabled="!isSelectable(cell.iso)"
        :aria-pressed="cell.iso === modelValue"
        @click="pick(cell.iso)"
      >
        <small>{{ cell.iso === todayKey ? todayLabel : weekdayLabel(cell.iso) }}</small>
        <b>{{ cell.day }}</b>
        <i aria-hidden="true" :class="{ 'is-hidden': !isMarked(cell.iso) }" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IconChevron } from '../../icons';
import { addDaysToKey, canShiftWeek, isDateInRange, startOfWeek, toDateKey, weekCells } from './calendar';

defineOptions({ name: 'DatePickerWeek' });

const props = withDefaults(defineProps<{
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
}>(), {
  min: undefined,
  max: undefined,
  formatMonth: undefined,
  weekdays: () => ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  prevMonthLabel: 'Previous week',
  nextMonthLabel: 'Next week',
  weekStart: undefined,
  markedDays: undefined,
  showToday: true,
  todayLabel: 'Today',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'change': [value: string];
  'shift': [delta: number];
  'update:weekStart': [value: string];
  'today': [];
}>();

const todayKey = ref(toDateKey(new Date()));
const innerWeekStart = ref('');

const isControlledWeek = computed(() => !!props.weekStart);
const weekAnchor = computed(() => (isControlledWeek.value ? props.weekStart! : innerWeekStart.value));

const minDate = computed(() => {
  if (!props.disablePast) return props.min;
  return props.min && props.min > todayKey.value ? props.min : todayKey.value;
});
const weekDayCells = computed(() => (weekAnchor.value ? weekCells(weekAnchor.value) : []));
const canPrevWeek = computed(() => canShiftWeek(weekAnchor.value, -1, minDate.value, props.max));
const canNextWeek = computed(() => canShiftWeek(weekAnchor.value, 1, minDate.value, props.max));

const titleParts = computed(() => {
  const iso = props.modelValue || weekAnchor.value;
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  return { year, month };
});
const monthTitle = computed(() => (
  props.formatMonth && titleParts.value.year && titleParts.value.month
    ? props.formatMonth(titleParts.value.year, titleParts.value.month)
    : new Date(titleParts.value.year || todayKey.value.slice(0, 4), (titleParts.value.month || 1) - 1, 1)
      .toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
));

function isSelectable(iso: string): boolean {
  return isDateInRange(iso, minDate.value, props.max);
}

function isMarked(iso: string): boolean {
  const marks = props.markedDays;
  if (!marks) return false;
  return marks instanceof Set ? marks.has(iso) : marks.includes(iso);
}

function weekdayLabel(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return props.weekdays[new Date(year, month - 1, day).getDay()] ?? '';
}

function anchorIso(): string {
  const value = props.modelValue;
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && isSelectable(value)) return value;
  return minDate.value ?? todayKey.value;
}

function syncView() {
  if (isControlledWeek.value) return;
  const anchor = anchorIso();
  if (anchor) innerWeekStart.value = startOfWeek(anchor);
}

watch(
  () => [props.modelValue, props.weekStart] as const,
  syncView,
  { immediate: true },
);

function shiftWeek(offset: number) {
  const anchor = weekAnchor.value;
  if (!canShiftWeek(anchor, offset, minDate.value, props.max)) return;
  const next = addDaysToKey(anchor, offset * 7);
  if (isControlledWeek.value) emit('update:weekStart', next);
  else innerWeekStart.value = next;
  emit('shift', offset);
}

function pick(iso: string) {
  if (!isSelectable(iso)) return;
  emit('update:modelValue', iso);
  emit('change', iso);
}

function goToday() {
  todayKey.value = toDateKey(new Date());
  emit('today');
  pick(todayKey.value);
}
</script>

<style scoped lang="scss">
.rk-date-picker.is-week {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.rk-date-picker-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rk-date-picker-card-title {
  font-size: var(--rk-fs-lg);
  font-weight: 600;
  color: var(--rk-text-primary);
}

.rk-date-picker-card-nav {
  display: flex;
  gap: 6px;
}

.rk-date-picker-card-today,
.rk-date-picker-card-arrow {
  display: inline-grid;
  place-items: center;
  height: 30px;
  font: inherit;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: var(--rk-bg-hover);
  border: 0;
  border-radius: var(--rk-radius-sm);
}

.rk-date-picker-card-today {
  padding: 0 10px;
}

.rk-date-picker-card-arrow {
  width: 30px;
}

.rk-date-picker-card-today:disabled {
  cursor: default;
}

.rk-date-picker-card-arrow:disabled {
  cursor: default;
  opacity: var(--rk-disabled-opacity);
}

.rk-date-picker-card-today:hover:not(:disabled),
.rk-date-picker-card-arrow:hover:not(:disabled) {
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 8%, var(--rk-bg-hover));
}

/* IconChevron points down; the arrows run horizontally. */
.rk-date-picker-card-arrow-icon {
  transform: rotate(-90deg);
}

.rk-date-picker-card-arrow-icon.is-prev {
  transform: rotate(90deg);
}

.rk-date-picker-chips {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.rk-date-picker-chip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  justify-content: center;
  height: 58px;
  padding: 0;
  font: inherit;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: var(--rk-bg-hover);
  border: 0;
  border-radius: 14px;
}

.rk-date-picker-chip:disabled {
  cursor: default;
  opacity: var(--rk-disabled-opacity);
}

.rk-date-picker-chip small {
  overflow: hidden;
  font-size: var(--rk-fs-sm);
  line-height: 14px;
  color: var(--rk-text-tertiary);
  white-space: nowrap;
}

.rk-date-picker-chip b {
  font-size: var(--rk-fs-lg);
  font-weight: 600;
  line-height: 20px;
}

.rk-date-picker-chip i {
  width: var(--rk-space-1);
  height: var(--rk-space-1);
  background: var(--rk-brand);
  border-radius: var(--rk-radius-pill);
}

.rk-date-picker-chip i.is-hidden {
  visibility: hidden;
}

.rk-date-picker-chip.is-past b {
  color: var(--rk-text-tertiary);
}

.rk-date-picker-chip.is-on {
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 10%, transparent);
  box-shadow: inset 0 0 0 1.5px var(--rk-brand);
}

.rk-date-picker-chip.is-on small,
.rk-date-picker-chip.is-on b {
  color: var(--rk-brand);
}

.rk-date-picker-chip.is-today,
.rk-date-picker-chip.is-today:hover {
  background: var(--rk-brand);
  box-shadow: none;
}

.rk-date-picker-chip.is-today small,
.rk-date-picker-chip.is-today b {
  color: color-mix(in srgb, var(--rk-brand) 12%, #000);
}

.rk-date-picker-chip.is-today i {
  background: color-mix(in srgb, var(--rk-brand) 12%, #000);
}
</style>
