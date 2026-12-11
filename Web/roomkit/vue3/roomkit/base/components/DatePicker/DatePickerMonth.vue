<template>
  <div v-if="popover" class="rk-date-picker">
    <TUIPopover
      :open="isOpen"
      placement="bottom-start"
      :offset="4"
      :padded="false"
      :disabled="disabled"
      @update:open="setOpen"
    >
      <slot :open="isOpen" />
      <template #content>
        <div class="rk-date-picker-panel">
          <div class="rk-date-picker-head">
            <TUIButton
              class="rk-date-picker-nav"
              variant="ghost"
              size="sm"
              :aria-label="prevMonthLabel"
              :disabled="!canPrevMonth"
              @click="shiftMonth(-1)"
            >
              <IconChevron
                class="rk-date-picker-prev"
                :size="14"
              />
            </TUIButton>
            <div class="rk-date-picker-title">
              {{ monthTitle }}
            </div>
            <TUIButton
              class="rk-date-picker-nav"
              variant="ghost"
              size="sm"
              :aria-label="nextMonthLabel"
              :disabled="!canNextMonth"
              @click="shiftMonth(1)"
            >
              <IconChevron
                class="rk-date-picker-next"
                :size="14"
              />
            </TUIButton>
          </div>
          <div class="rk-date-picker-week">
            <span
              v-for="(label, index) in weekdays"
              :key="index"
            >{{ label }}</span>
          </div>
          <div class="rk-date-picker-grid">
            <div
              v-for="cell in cells"
              :key="cell.iso"
              class="rk-date-picker-day"
              :class="{
                'is-muted': cell.muted,
                'is-disabled': !isSelectable(cell.iso),
                'is-today': cell.iso === todayKey,
                'is-active': cell.iso === modelValue,
              }"
              @click="pick(cell.iso)"
            >
              {{ cell.day }}
            </div>
          </div>
        </div>
      </template>
    </TUIPopover>
  </div>

  <div v-else class="rk-date-picker is-card">
    <div class="rk-date-picker-card-head">
      <b class="rk-date-picker-card-title">{{ monthTitle }}</b>
      <div class="rk-date-picker-card-nav">
        <button
          v-if="showToday"
          type="button"
          class="rk-date-picker-card-today"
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
          :disabled="delta < 0 ? !canPrevMonth : !canNextMonth"
          @click="shiftMonth(delta)"
        >
          <IconChevron
            class="rk-date-picker-card-arrow-icon"
            :class="{ 'is-prev': delta < 0 }"
          />
        </button>
      </div>
    </div>
    <div class="rk-date-picker-week" aria-hidden="true">
      <span
        v-for="(label, index) in weekdays"
        :key="index"
      >{{ label }}</span>
    </div>
    <div class="rk-date-picker-grid">
      <button
        v-for="cell in cells"
        :key="cell.iso"
        type="button"
        class="rk-date-picker-day"
        :class="{
          'is-out': cell.muted,
          'is-past': cell.iso < todayKey,
          'is-today': cell.iso === todayKey,
          'is-on': cell.iso === modelValue,
          'is-disabled': !isSelectable(cell.iso),
        }"
        :aria-pressed="cell.iso === modelValue"
        :disabled="!isSelectable(cell.iso)"
        @click="pick(cell.iso)"
      >
        <b>{{ cell.day }}</b>
        <i
          v-if="isMarked(cell.iso)"
          class="rk-date-picker-dot"
          aria-hidden="true"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IconChevron } from '../../icons';
import TUIButton from '../Button/index.vue';
import TUIPopover from '../Popover/index.vue';
import { calendarCells, canShiftMonth, isDateInRange, toDateKey } from './calendar';

defineOptions({ name: 'DatePickerMonth' });

const props = withDefaults(defineProps<{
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
}>(), {
  popover: false,
  min: undefined,
  max: undefined,
  formatMonth: undefined,
  weekdays: () => ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  prevMonthLabel: 'Previous month',
  nextMonthLabel: 'Next month',
  markedDays: undefined,
  showToday: true,
  todayLabel: 'Today',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'change': [value: string];
  'today': [];
}>();

const isOpen = ref(false);
const todayKey = ref(toDateKey(new Date()));
const innerYear = ref(0);
const innerMonth = ref(0);

const minDate = computed(() => {
  if (!props.disablePast) return props.min;
  return props.min && props.min > todayKey.value ? props.min : todayKey.value;
});
const cells = computed(() => calendarCells(innerYear.value, innerMonth.value));
const canPrevMonth = computed(() =>
  canShiftMonth(innerYear.value, innerMonth.value, -1, minDate.value, props.max),
);
const canNextMonth = computed(() =>
  canShiftMonth(innerYear.value, innerMonth.value, 1, minDate.value, props.max),
);
const monthTitle = computed(() => (
  props.formatMonth
    ? props.formatMonth(innerYear.value, innerMonth.value)
    : new Date(innerYear.value, innerMonth.value - 1, 1).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    })
));

function isSelectable(iso: string): boolean {
  return isDateInRange(iso, minDate.value, props.max);
}

function isMarked(iso: string): boolean {
  const marks = props.markedDays;
  if (!marks) return false;
  return marks instanceof Set ? marks.has(iso) : marks.includes(iso);
}

/** Shows the selected month, or the first selectable one when the value is out of range. */
function syncView() {
  const value = props.modelValue;
  const anchor = value && /^\d{4}-\d{2}-\d{2}$/.test(value) && isSelectable(value)
    ? value
    : minDate.value ?? todayKey.value;
  const [year, month] = anchor.split('-').map(Number);
  innerYear.value = year;
  innerMonth.value = month;
}

watch(() => props.modelValue, syncView, { immediate: true });

function setOpen(open: boolean) {
  isOpen.value = open;
  if (open) {
    todayKey.value = toDateKey(new Date());
    syncView();
  }
}

function shiftMonth(offset: number) {
  if (!canShiftMonth(innerYear.value, innerMonth.value, offset, minDate.value, props.max)) return;
  const cursor = new Date(innerYear.value, innerMonth.value - 1 + offset, 1);
  innerYear.value = cursor.getFullYear();
  innerMonth.value = cursor.getMonth() + 1;
}

function pick(iso: string) {
  if (!isSelectable(iso)) return;
  emit('update:modelValue', iso);
  emit('change', iso);
  if (props.popover) isOpen.value = false;
}

function goToday() {
  todayKey.value = toDateKey(new Date());
  emit('today');
  pick(todayKey.value);
}
</script>

<style scoped lang="scss">
.rk-date-picker {
  display: flex;
  min-width: 0;
}

.rk-date-picker :deep(.rk-popover-anchor) {
  width: 100%;
  min-width: 0;
}

.rk-date-picker.is-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.rk-date-picker-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rk-date-picker-card-title {
  font-size: 18px;
  font-weight: 600;
}

.rk-date-picker-card-nav {
  display: flex;
  gap: 6px;
}

.rk-date-picker-card-today,
.rk-date-picker-card-arrow {
  display: inline-grid;
  place-items: center;
  height: 28px;
  font: inherit;
  font-size: 14px;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-text-primary) 9%, transparent);
  border: 0;
  border-radius: 8px;
}

.rk-date-picker-card-today {
  padding: 0 10px;
}

.rk-date-picker-card-arrow {
  width: 28px;
}

.rk-date-picker-card-today:disabled,
.rk-date-picker-card-arrow:disabled {
  cursor: default;
  opacity: 0.45;
}

.rk-date-picker-card-today:hover:not(:disabled),
.rk-date-picker-card-arrow:hover:not(:disabled) {
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 13%, transparent);
}

/* IconChevron points down; the arrows run horizontally. */
.rk-date-picker-card-arrow-icon {
  transform: rotate(-90deg);
}

.rk-date-picker-card-arrow-icon.is-prev {
  transform: rotate(90deg);
}

.rk-date-picker-panel {
  box-sizing: border-box;
  width: 292px;
  min-width: 292px;
  padding: 10px 8px 8px;
}

.rk-date-picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.rk-date-picker-title {
  font-size: var(--rk-fs-md);
  font-weight: 600;
  color: var(--rk-text-primary);
}

.rk-date-picker-nav {
  width: 28px;
  min-width: 28px;
  height: 28px;
  padding: 0;
  color: var(--rk-text-secondary);
  border: 0;
  border-radius: 8px;
}

.rk-date-picker-nav:hover:not(:disabled) {
  color: var(--rk-text-primary);
  background: var(--rk-bg-muted);
}

.rk-date-picker-prev {
  transform: rotate(90deg);
}

.rk-date-picker-next {
  transform: rotate(-90deg);
}

.rk-date-picker-panel .rk-date-picker-week,
.rk-date-picker-panel .rk-date-picker-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.rk-date-picker-panel .rk-date-picker-week span {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  color: var(--rk-text-tertiary);
}

.rk-date-picker-panel .rk-date-picker-day {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  color: var(--rk-text-primary);
  cursor: pointer;
  border-radius: 8px;
}

.rk-date-picker-panel .rk-date-picker-day:hover {
  background: var(--rk-bg-muted);
}

.rk-date-picker-panel .rk-date-picker-day.is-muted,
.rk-date-picker-panel .rk-date-picker-day.is-disabled {
  color: var(--rk-text-tertiary);
  opacity: 0.45;
}

.rk-date-picker-panel .rk-date-picker-day.is-disabled {
  pointer-events: none;
  cursor: default;
}

.rk-date-picker-panel .rk-date-picker-day.is-today {
  color: var(--rk-brand);
}

.rk-date-picker-panel .rk-date-picker-day.is-active {
  color: var(--rk-on-accent);
  background: var(--rk-brand);
}

.rk-date-picker.is-card .rk-date-picker-week {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0 4px;
}

.rk-date-picker.is-card .rk-date-picker-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px 4px;
}

.rk-date-picker.is-card .rk-date-picker-week span {
  display: grid;
  place-items: center;
  height: 28px;
  font-size: 14px;
  font-weight: 400;
  color: var(--rk-text-tertiary);
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 40px;
  font: inherit;
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 10px;
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day b {
  font-size: 16px;
  font-weight: 500;
  line-height: 18px;
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rk-text-primary) 5%, transparent);
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-past {
  color: var(--rk-text-tertiary);
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-out {
  color: color-mix(in srgb, var(--rk-text-primary) 22%, transparent);
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-disabled {
  pointer-events: none;
  cursor: default;
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-on {
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 10%, transparent);
  box-shadow: inset 0 0 0 1.5px var(--rk-brand);
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-today,
.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-today:hover {
  color: color-mix(in srgb, var(--rk-brand) 12%, #000);
  background: var(--rk-brand);
  box-shadow: none;
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-today b {
  font-weight: 700;
}

.rk-date-picker-dot {
  position: absolute;
  bottom: 5px;
  width: 4px;
  height: 4px;
  background: var(--rk-brand);
  border-radius: 50%;
}

.rk-date-picker.is-card .rk-date-picker-grid .rk-date-picker-day.is-today .rk-date-picker-dot {
  background: currentcolor;
}

@media (width <= 520px) {
  .rk-date-picker-panel {
    width: 100%;
    min-width: 0;
  }
}
</style>
