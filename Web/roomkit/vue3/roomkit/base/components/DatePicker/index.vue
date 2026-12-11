<template>
  <DatePickerWeek
    v-if="mode === 'week'"
    :model-value="modelValue"
    :min="min"
    :max="max"
    :disable-past="disablePast"
    :weekdays="weekdays"
    :prev-month-label="prevMonthLabel"
    :next-month-label="nextMonthLabel"
    :format-month="formatMonth"
    :week-start="weekStart"
    :marked-days="markedDays"
    :show-today="showToday"
    :today-label="todayLabel"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
    @shift="emit('shift', $event)"
    @update:week-start="emit('update:weekStart', $event)"
    @today="emit('today')"
  />
  <DatePickerMonth
    v-else
    :popover="mode === 'popover'"
    :disabled="disabled"
    :model-value="modelValue"
    :min="min"
    :max="max"
    :disable-past="disablePast"
    :weekdays="weekdays"
    :prev-month-label="prevMonthLabel"
    :next-month-label="nextMonthLabel"
    :format-month="formatMonth"
    :marked-days="markedDays"
    :show-today="showToday"
    :today-label="todayLabel"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
    @today="emit('today')"
  >
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </DatePickerMonth>
</template>

<script setup lang="ts">
import DatePickerMonth from './DatePickerMonth.vue';
import DatePickerWeek from './DatePickerWeek.vue';

defineOptions({ name: 'TUIDatePicker' });

withDefaults(defineProps<{
  /**
   * `popover` — trigger slot + dropdown month grid (form fields).
   * `card` — always-visible month board (lobby calendar).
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
}>(), {
  mode: 'popover',
  min: undefined,
  max: undefined,
  formatMonth: undefined,
  weekdays: () => ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  prevMonthLabel: 'Previous month',
  nextMonthLabel: 'Next month',
  weekStart: undefined,
  markedDays: undefined,
  showToday: true,
  todayLabel: 'Today',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'change': [value: string];
  /** Week arrow moves the strip by one week. The month board turns its own page. */
  'shift': [delta: number];
  'update:weekStart': [value: string];
  'today': [];
}>();
</script>
