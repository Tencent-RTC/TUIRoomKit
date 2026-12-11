<template>
  <div class="chat-notice-card">
    <button
      v-if="canModerate"
      type="button"
      class="chat-notice-edit"
      :aria-label="t('Education.Notice.EditTooltip')"
      :title="t('Education.Notice.EditTooltip')"
      @click="openEditor"
    >
      <IconEduNoticeEdit :size="14" />
    </button>
    <div class="chat-notice-top">
      <span class="chat-notice-badge">{{ t('Education.Notice.Badge') }}</span>
      <strong class="chat-notice-title">{{ notice.title }}</strong>
    </div>
    <div v-if="notice.lines.length" class="chat-notice-list-scroll">
      <p class="chat-notice-list">{{ notice.lines.join('\n') }}</p>
    </div>
    <TUIDialog
      v-model:open="editorOpen"
      :title="t('Education.Notice.EditTitle')"
      width="340px"
      :close-on-overlay="false"
      :confirm-text="t('Education.Notice.Save')"
      :cancel-text="t('Room.Cancel')"
      @confirm="onConfirm"
    >
      <p class="chat-notice-edit-hint">{{ t('Education.Notice.EditHint') }}</p>
      <label class="chat-notice-edit-field">
        <span>{{ t('Education.Notice.TitleLabel') }}</span>
        <TUIInput
          v-model="draftTitle"
          variant="filled"
          :maxlength="NOTICE_TITLE_MAX"
          :placeholder="t('Education.Notice.TitlePlaceholder')"
        />
      </label>
      <label class="chat-notice-edit-field">
        <span>{{ t('Education.Notice.ContentLabel') }}</span>
        <TUIInput
          v-model="draftContent"
          variant="filled"
          type="textarea"
          :rows="3"
          :maxlength="NOTICE_CONTENT_MAX"
          max-height="72px"
          resize="none"
        />
      </label>
    </TUIDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useChatContext } from 'tuikit-atomicx-vue3/chat';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import { IconEduNoticeEdit, TUIDialog, TUIInput, t } from '../../../base';
import { useParticipantPermission } from '../../Participants/participantData';
import { EDU_CLASS_EVENT_ID, latestProtocolEvent, sendNotice } from '../customMessage';
import { selfDisplayName } from '../memberNotice';

/** Classroom notice content shown on the card. */
interface ClassroomNotice {
  readonly title: string;
  readonly lines: string[];
}

const props = defineProps<{
  /**
   * Chat channel (room id). The notice derives from this channel's history,
   * so the card must live under RoomChat's `:key="channel"` subtree.
   */
  channel: string;
}>();

/** Card title length. The notice sits in a narrow chat column. */
const NOTICE_TITLE_MAX = 20;

/** Content length. The field itself stays a fixed height and scrolls inside it. */
const NOTICE_CONTENT_MAX = 200;

const { currentRoom } = useRoomState();
const { messageList } = useChatContext(props.channel);
const { isHostOrAdmin: canModerate } = useParticipantPermission();

/** Welcome copy the class starts with, before the teacher publishes one. */
function defaultClassroomNotice(): ClassroomNotice {
  return {
    title: t('Education.Notice.WelcomeTitle'),
    lines: t('Education.Notice.WelcomeLines').split('\n').filter(Boolean),
  };
}

// Read side: the latest `notice-update` class event in the loaded history
// wins; a notice older than the history pages falls back to the welcome copy.
const noticeProtocol = computed(() => (
  latestProtocolEvent(messageList.value ?? [], EDU_CLASS_EVENT_ID, ['notice-update'])
));
const notice = computed<ClassroomNotice>(() => {
  const protocol = noticeProtocol.value;
  return protocol
    ? {
      title: noticeTitle(String(protocol.data.title ?? '')),
      lines: Array.isArray(protocol.data.lines)
        ? protocol.data.lines.map(line => String(line))
        : [],
    }
    : defaultClassroomNotice();
});

// Write side: publishing rides the same timeline, so every member,
// including late joiners, converges on the last notice.
async function updateNotice(next: ClassroomNotice): Promise<void> {
  const roomId = currentRoom.value?.roomId || '';
  try {
    await sendNotice(EDU_CLASS_EVENT_ID, roomId, 'notice-update', {
      title: next.title,
      lines: next.lines,
      actor: selfDisplayName(),
    });
  } catch (error) {
    console.error('[RoomKit.noticeCard] notice update send failed:', error);
  }
}

const editorOpen = ref(false);
const draftTitle = ref('');
const draftContent = ref('');

function openEditor(): void {
  // Seed from the card the teacher is looking at. Before anyone publishes,
  // that card is the welcome copy; leaving the fields blank made the dialog
  // look empty while the card beside it still listed the welcome items.
  const current = notice.value;
  draftTitle.value = current.title.replace(/[:：]$/, '').slice(0, NOTICE_TITLE_MAX);
  draftContent.value = current.lines.join('\n').slice(0, NOTICE_CONTENT_MAX);
  editorOpen.value = true;
}

/** Drop a trailing colon left by older saves that appended one. */
function noticeTitle(title: string): string {
  return title.replace(/[:：]$/, '');
}

/** Empty input falls back to the default title. The card shows the title as written. */
function composeNoticeTitle(title: string): string {
  return title.trim().slice(0, NOTICE_TITLE_MAX) || t('Education.Notice.DefaultTitle');
}

function onConfirm(): void {
  void updateNotice({
    title: composeNoticeTitle(draftTitle.value),
    lines: draftContent.value
      .slice(0, NOTICE_CONTENT_MAX)
      .split(/\n+/)
      .map(line => line.trim())
      .filter(Boolean),
  });
  editorOpen.value = false;
}
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;

/* Classroom notice card pinned above the chat message list
   (views-edu [classroom] .rk-chat-notice). */
.chat-notice-card {
  position: relative;
  flex-shrink: 0;
  padding: 12px 14px;
  margin: 10px 10px 0;
  color: var(--rk-text-primary);
  background: var(--rk-bg-raised);
  border: 1px solid var(--rk-border);
  border-radius: 12px;
}

.chat-notice-top {
  display: flex;
  gap: 8px;
  align-items: center;
  padding-right: 28px;
  margin-bottom: 8px;
}

.chat-notice-badge {
  flex: 0 0 auto;
  padding: 2px 8px;
  font-size: var(--rk-fs-xs);
  font-weight: 600;
  line-height: 14px;
  color: var(--rk-text-secondary);
  background: var(--rk-border);
  border-radius: var(--rk-radius-pill);
}

.chat-notice-title {
  min-width: 0;
  font-size: var(--rk-fs-md);
  font-weight: 600;
  line-height: var(--rk-lh-md, 1.5);
  overflow-wrap: break-word;
}

.chat-notice-list-scroll {
  max-height: 6em;
  overflow: hidden auto;
  overscroll-behavior: contain;
  font-size: var(--rk-fs-sm);
  line-height: var(--rk-lh-sm, 1.5);
  color: var(--rk-text-secondary);
}

.chat-notice-list {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.chat-notice-edit {
  @include icon-button(28px);

  position: absolute;
  top: 8px;
  right: 8px;
  overflow: hidden;
  color: var(--rk-text-secondary);
  pointer-events: none;
  background: var(--rk-bg-hover);
  border-radius: 8px;
  opacity: 0;
  transition: opacity 0.15s, color 0.15s, background 0.15s;

  &:hover {
    color: var(--rk-text-primary);
    background: var(--rk-border);
  }
}

/* Revealed only while the card is in reach (views-edu behavior). */
.chat-notice-card:hover .chat-notice-edit,
.chat-notice-card:focus-within .chat-notice-edit {
  pointer-events: auto;
  opacity: 1;
}

/* Notice editor dialog (views-edu #noticeEditDialog .edu-dialog-*). */
.chat-notice-edit-hint {
  margin: 0 0 14px;
  font-size: var(--rk-fs-sm);
  line-height: 1.5;
  color: var(--rk-text-secondary);
}

.chat-notice-edit-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 0 12px;
}

.chat-notice-edit-field > span {
  font-size: var(--rk-fs-sm);
  font-weight: 500;
  line-height: 1.5;
  color: var(--rk-text-secondary);
}
</style>
