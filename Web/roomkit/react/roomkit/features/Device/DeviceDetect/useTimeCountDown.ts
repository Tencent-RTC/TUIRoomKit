import { useEffect, useState } from 'react';
import { useI18n } from '../../../base';
import { formatDurationToClock } from '../../../utils/formatTimestamp';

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
  const { t } = useI18n();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const clock = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(clock);
  }, []);

  const startAt = getStartAt();
  const countdown: TimeCountDown | null = (() => {
    if (!startAt) return null;
    const gap = nowMs - startAt * 1000;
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
  })();

  const tagKey = (startAt ?? 0) * 1000 > nowMs
    ? 'Preclass.SelfOnlyBeforeStart'
    : 'Preclass.SelfOnly';

  return { countdown, tagKey };
}
