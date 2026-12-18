<template>
  <section
    class="edu-room-info-card"
    :class="{ 'is-plain': plain }"
    role="dialog"
    :aria-label="t('Education.Info.Sheet')"
  >
    <div class="edu-room-info-rows">
      <div v-for="row in rows" :key="row.key" class="edu-room-info-row">
        <span class="edu-room-info-label">{{ row.label }}</span>
        <span v-if="!row.copyTarget" class="edu-room-info-value" :title="row.title">{{ row.value }}</span>
        <div v-else class="edu-room-info-copyable">
          <span class="edu-room-info-value" :title="row.title">{{ row.value }}</span>
          <TUICopyButton
            class="edu-room-info-copy"
            :copied="copiedKeys.has(row.key)"
            :size="plain ? 'lg' : 'sm'"
            :aria-label="copiedKeys.has(row.key) ? row.copyTarget.copiedLabel : row.copyTarget.label"
            @click="copy(row.key, row.copyTarget.text)"
          />
        </div>
      </div>
    </div>
    <p v-if="isCopyFailed" class="edu-room-info-error" role="alert">
      {{ t('RoomInfo.CopyFailed') }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import { TUICopyButton, t, useCopyFeedback, useI18n } from '../../../base';
import { formatRoomId, useRoomIdentity } from './useRoomInfo';

/**
 * Classroom detail card shared by the PC popover, the education H5 landscape
 * dropdown, and the portrait sheet: title, time, length, room id, and room link.
 */
const props = defineProps<{
  shareLink: string;
  roomName?: string;
  /** H5 portrait sheet: larger rows and copy targets. The popup owns the surface. */
  plain?: boolean;
}>();

const { currentRoom } = useRoomState();
const { language } = useI18n();
const { roomId, displayRoomName } = useRoomIdentity(toRef(props, 'roomName'));
const { copiedKeys, isCopyFailed, copy } = useCopyFeedback(roomId);

const scheduledRange = computed(() => {
  const start = currentRoom.value?.scheduledStartTime;
  const end = currentRoom.value?.scheduledEndTime;
  if (!start || !end) {
    return null;
  }
  return { start: start * 1000, end: end * 1000 };
});

/** `2026/10/28 周三 15:49 – 16:34`; an ad-hoc class drops the end. */
const classTimeText = computed(() => {
  const start = scheduledRange.value?.start ?? currentRoom.value?.createTime ?? 0;
  if (!start) {
    return '—';
  }
  const locale = language.value;
  const date = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(start).replace(/-/g, '/');
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(start);
  const clockFormat = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const begin = clockFormat.format(start);
  const range = scheduledRange.value;
  if (range) {
    return `${date} ${weekday} ${begin} – ${clockFormat.format(range.end)}`;
  }
  return `${date} ${weekday} ${begin}`;
});

const classDurationText = computed(() => {
  const range = scheduledRange.value;
  return range
    ? t('Education.Info.Minutes', { count: Math.round((range.end - range.start) / 60_000) })
    : '—';
});

/** The five class rows; room id and link carry a copy button. */
const rows = computed(() => [
  {
    key: 'title',
    label: t('Education.Info.Title'),
    value: displayRoomName.value || t('Education.Info.Untitled'),
    title: displayRoomName.value,
  },
  { key: 'time', label: t('Education.Info.Time'), value: classTimeText.value },
  { key: 'duration', label: t('Education.Info.Duration'), value: classDurationText.value },
  {
    key: 'id',
    label: t('Education.Info.RoomId'),
    value: formatRoomId(roomId.value),
    copyTarget: {
      text: roomId.value,
      label: t('Education.Info.CopyRoomId'),
      copiedLabel: t('Education.Info.RoomIdCopied'),
    },
  },
  ...(props.shareLink
    ? [{
      key: 'link',
      label: t('Education.Info.RoomLink'),
      value: props.shareLink,
      title: props.shareLink,
      copyTarget: {
        text: props.shareLink,
        label: t('Education.Info.CopyRoomLink'),
        copiedLabel: t('Education.Info.RoomLinkCopied'),
      },
    }]
    : []),
]);
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as mixins;

.edu-room-info-card {
  display: flex;
  flex-direction: column;
  width: 330px;
  max-width: min(330px, calc(100vw - 40px));
  overflow: hidden;
  color: var(--rk-text-primary);
  letter-spacing: -0.005em;
  pointer-events: auto;
  background: var(--rk-bg-surface);
  border: 1px solid var(--rk-border-strong);
  border-radius: 14px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
}

.edu-room-info-card.is-plain {
  width: auto;
  max-width: none;
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.edu-room-info-rows {
  padding: 12px 18px;
}

.edu-room-info-card.is-plain .edu-room-info-rows {
  padding: 0 0 4px;
}

.edu-room-info-row {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding: 9px 0;
  font-size: var(--rk-fs-md);
  border-bottom: 1px dashed var(--rk-border);
}

.edu-room-info-row:last-child {
  border-bottom: none;
}

.edu-room-info-card.is-plain .edu-room-info-row {
  padding: 12px 0;
  font-size: 14px;
}

:global(html[lang='en-US']) .edu-room-info-card.is-plain .edu-room-info-row {
  gap: 16px;
}

.edu-room-info-label {
  flex-shrink: 0;
  font-size: var(--rk-fs-sm);
  color: var(--rk-text-tertiary);
  white-space: nowrap;
}

.edu-room-info-card.is-plain .edu-room-info-label {
  margin-right: 8px;
  font-size: 14px;
  color: var(--rk-text-secondary);
}

.edu-room-info-value {
  @include mixins.ellipsis;

  min-width: 0;
  color: var(--rk-text-primary);
  text-align: right;
}

.edu-room-info-copyable {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
}

.edu-room-info-row:hover .edu-room-info-copy:not(.is-copied, :hover) {
  color: var(--rk-text-secondary);
}

.edu-room-info-error {
  padding: 0 18px 10px;
  margin: 0;
  font-size: var(--rk-fs-sm);
  color: var(--rk-danger);
}
</style>
