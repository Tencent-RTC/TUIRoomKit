import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '../../../base';
import { formatDurationToClock } from '../../../utils/formatTimestamp';

const CLOCK_TICK = 1000;

export interface TimeCountDown {
  overdue: boolean;
  label: string;
  time: string;
}

/**
 * Time until / since a booked start. Before `startAt` it counts down; after it,
 * it counts up as overdue. `getStartAt` reads epoch seconds; undefined hides the
 * countdown and keeps the plain "visible only to you" tag.
 */
export function useTimeCountDown(getStartAt: () => number | undefined) {
  const nowMs = ref(Date.now());

  const countdown = computed<TimeCountDown | null>(() => {
    const startAt = getStartAt();
    if (!startAt) return null;
    const gap = nowMs.value - startAt * 1000;
    const overdue = gap >= 0;
    return {
      overdue,
      label: overdue ? 'Preclass.PrecheckOverdue' : 'Preclass.PrecheckUntil',
      // Edu mock: "31 天 00:08:52" once the gap crosses a day.
      time: formatDurationToClock(
        Math.abs(gap),
        days => t('Preclass.TimerDays', { n: days }),
      ),
    };
  });

  const tagKey = computed(() => ((getStartAt() ?? 0) * 1000 > nowMs.value
    ? 'Preclass.SelfOnlyBeforeStart'
    : 'Preclass.SelfOnly'));

  let clock: ReturnType<typeof setInterval> | undefined;

  onMounted(() => {
    clock = setInterval(() => {
      nowMs.value = Date.now();
    }, CLOCK_TICK);
  });

  onBeforeUnmount(() => {
    if (clock) clearInterval(clock);
  });

  return { countdown, tagKey };
}
