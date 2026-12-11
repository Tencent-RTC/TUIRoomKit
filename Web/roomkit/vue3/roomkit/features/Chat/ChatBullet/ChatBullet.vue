<template>
  <div
    class="chat-bullet"
    :class="{
      'is-muted': inputDisabled,
      'is-collapsible': collapsible,
      'is-fold-mode': foldMode,
      'is-collapsed': collapsed,
    }"
  >
    <div class="chat-bullet-lines-wrap">
      <TUIList
        ref="listRef"
        v-model:stick-to-bottom="stickToBottom"
        class="chat-bullet-lines"
        :class="{ 'is-empty': !lines.length }"
        variant="plain"
        item-size="auto"
        :scrollbar="false"
        :gap="6"
        max-height="42dvh"
      >
        <div
          v-for="line in lines"
          :key="line.id"
          class="chat-bullet-item"
          :class="{ 'is-system': line.system }"
        >
          <template v-if="line.system">
            {{ line.text }}
          </template>
          <template v-else>
            <span class="chat-bullet-who">
              <b class="chat-bullet-name">{{ line.name }}</b>
              <em v-if="line.teacher" class="chat-bullet-tag">{{ t('Education.Teacher') }}</em>
            </span>
            <span class="chat-bullet-colon">{{ t('Education.Barrage.Colon') }}</span>
            <span class="chat-bullet-text">{{ line.text }}</span>
          </template>
        </div>
      </TUIList>
      <!-- Landscape barrage unread reminder (views-edu rk-edu-chat-overlay__jump):
           floats at the lines' bottom-left while the reader is scrolled away. -->
      <button
        v-if="!collapsed && newLineCount > 0"
        type="button"
        class="chat-bullet-jump"
        :aria-label="t('RoomChat.jump_to_latest')"
        @click="jumpToNewLines"
      >
        <span>{{ newLineLabel }}</span>
        <IconCollapse :size="11" />
      </button>
    </div>
    <p class="chat-bullet-hint" :hidden="lines.length > 0">
      <IconAISpark :size="14" color="var(--rk-brand)" />
      <span>{{ t('Education.Barrage.EmptyHint') }}</span>
    </p>
    <form class="chat-bullet-composer" @submit.prevent="sendText">
      <input
        ref="fieldRef"
        v-model="draft"
        class="chat-bullet-field"
        type="text"
        autocomplete="off"
        :placeholder="placeholder"
        :disabled="inputDisabled"
        :maxlength="1000"
      >
      <button
        class="chat-bullet-send"
        :type="foldMode ? 'button' : 'submit'"
        :disabled="inputDisabled && !foldMode"
        :aria-label="foldMode ? t('Education.Chat.Collapse') : t('RoomChat.send')"
        @click="onActionClick"
      >
        <IconSend class="is-send" :size="13" />
        <IconCollapse class="is-fold" :size="13" />
      </button>
    </form>
    <button
      type="button"
      class="chat-bullet-fab"
      :aria-label="t('Education.Chat.Expand')"
      @click="expand"
    >
      <IconChat :size="16" />
      <em v-if="unreadLabel" class="chat-bullet-badge">{{ unreadLabel }}</em>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, toRef } from 'vue';
import type { MessageInfo } from 'tuikit-atomicx-vue3/chat';
import { MessageStatus, MessageType, useChatContext } from 'tuikit-atomicx-vue3/chat';
import { useRoomState } from 'tuikit-atomicx-vue3/room';
import { IconAISpark, IconChat, IconCollapse, IconSend, TUIList, TUIToast, t } from '../../../base';
import { EDU_CLASS_EVENT_ID, parseCustomProtocol } from '../customMessage';
import { findNoticeEvent, isHiddenProtocolMessage, shouldHideMemberNotice } from '../memberNotice';
import { getSendErrorMessage } from '../getSendErrorMessage';
import { useChatChannel } from '../useChatChannel';
import { useChatInputDisabled } from '../useChatInputDisabled';
import { useSenderInfo } from '../useSenderInfo';

const props = withDefaults(defineProps<{
  channel: string;
  /** Landscape barrage can fold into a chat button. Matches rk-edu-chat-overlay[collapsible]. */
  collapsible?: boolean;
  /** i18n key of the composer placeholder; the scene picks it by class mode. */
  placeholderKey?: string;
}>(), { collapsible: false, placeholderKey: 'Education.Chat.Placeholder' });

const { messageList, sendMessage } = useChatContext(props.channel);
const { currentRoom } = useRoomState();
const getMessageSender = useSenderInfo();
const draft = ref('');
const listRef = ref<{ scrollToBottom: () => void } | null>(null);
const stickToBottom = ref(true);
const fieldRef = ref<HTMLInputElement | null>(null);
const collapsed = ref(false);

const unreadCount = useChatChannel({
  channel: toRef(props, 'channel'),
  isActive: computed(() => !collapsed.value),
});

const { inputDisabled, placeholder } = useChatInputDisabled(
  () => t(props.placeholderKey),
);
const foldMode = computed(() => props.collapsible && (inputDisabled.value || draft.value.trim().length === 0));

interface BarrageLine {
  id: string;
  system: boolean;
  name: string;
  teacher: boolean;
  text: string;
}

function noticeText(message: MessageInfo): string {
  const protocol = parseCustomProtocol(message);
  // The sender never renders their own enter or leave line (see shouldHideMemberNotice for why).
  if (!protocol || shouldHideMemberNotice(message, EDU_CLASS_EVENT_ID)) {
    return '';
  }
  const notice = findNoticeEvent(protocol, { status: message.status });
  return notice ? t(notice.key, notice.params) : '';
}

const lines = computed<BarrageLine[]>(() => {
  const ownerId = currentRoom.value?.roomOwner?.userId ?? '';
  return (messageList.value ?? []).flatMap((message) => {
    if (message.messageType === MessageType.Tips) {
      return [];
    }
    if (isHiddenProtocolMessage(message)) {
      return [];
    }
    if (message.status === MessageStatus.Recalled) {
      const name = getMessageSender(message).name;
      return [{
        id: message.id,
        system: true,
        name: '',
        teacher: false,
        text: message.isSentBySelf ? t('RoomChat.you_recalled') : t('RoomChat.recalled', { name }),
      }];
    }
    const notice = noticeText(message);
    if (notice) {
      return [{ id: message.id, system: true, name: '', teacher: false, text: notice }];
    }
    if (message.messageType !== MessageType.Text) {
      return [];
    }
    const text = message.messagePayload.text || '';
    if (!text) {
      return [];
    }
    const sender = getMessageSender(message);
    return [{
      id: message.id,
      system: false,
      name: sender.name,
      teacher: Boolean(ownerId) && message.from?.userID === ownerId,
      text,
    }];
  });
});

const unreadLabel = computed(() => {
  if (!collapsed.value || unreadCount.value <= 0) {
    return '';
  }
  return unreadCount.value > 99 ? '99+' : String(unreadCount.value);
});

/* Lines that land while the reader is scrolled away; the jump pill reads it. */
const newLineCount = useChatChannel({
  channel: toRef(props, 'channel'),
  isActive: stickToBottom,
});
const newLineLabel = computed(() => (
  t('RoomChat.new_messages', { count: newLineCount.value > 99 ? '99+' : newLineCount.value })
));

function jumpToNewLines() {
  // Reaching the bottom clears the tally; the pin lands the reader on them.
  stickToBottom.value = true;
  listRef.value?.scrollToBottom();
}

function collapse() {
  if (!props.collapsible || collapsed.value) {
    return;
  }
  fieldRef.value?.blur();
  collapsed.value = true;
}

function expand() {
  if (!collapsed.value) {
    return;
  }
  collapsed.value = false;
  stickToBottom.value = true;
  nextTick(() => listRef.value?.scrollToBottom());
}

function onActionClick(event: MouseEvent) {
  if (!foldMode.value) {
    return;
  }
  event.preventDefault();
  collapse();
}

async function sendText() {
  const text = draft.value.trim();
  if (inputDisabled.value || !text) {
    return;
  }
  draft.value = '';
  stickToBottom.value = true;
  try {
    await sendMessage({ type: 'textMessage', text });
  } catch (error) {
    draft.value = text;
    TUIToast.error(getSendErrorMessage(error));
  }
}
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;
@use '../mixin' as *;

.chat-bullet {
  display: flex;
  flex-direction: column;
  gap: 4px;
  justify-content: flex-end;
  width: 220px;
  max-width: 100%;
  font-size: 12px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.95);
  pointer-events: none;
}

.chat-bullet-lines-wrap {
  position: relative;
  width: 100%;
  min-height: 0;
}

.chat-bullet-lines {
  width: 100%;
  min-height: 0;
  pointer-events: auto;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 18%);

  &.is-empty {
    display: none;
  }
}

/* Landscape barrage unread pill (views-edu rk-edu-chat-overlay__jump):
   solid chip on the lines' bottom-left, accent text with an 11px chevron. */
.chat-bullet-jump {
  position: absolute;
  bottom: 2px;
  left: 0;
  z-index: 1;
  pointer-events: auto;

  @include chat-new-messages-btn(26px, 12px);
}

.chat-bullet-hint {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  width: max-content;
  max-width: 100%;
  padding: 4px 10px 4px 7px;
  margin: 0 0 2px;
  pointer-events: none;
  background: #000;
  border-radius: 999px;

  &[hidden] {
    display: none !important;
  }
}

.chat-bullet-item {
  min-width: 0;
  max-width: 100%;
  padding: 4px 10px;

  /* word-break must back up overflow-wrap: break-word/anywhere only break a
     long word as a last resort, so a long unbroken string moves whole to the
     line below the name pill and leaves the header line empty. break-all turns
     those breaks into ordinary wrap points, so the text keeps flowing right
     after "name :" and fills each line (verified in Chrome). */
  word-break: break-all;
  overflow-wrap: anywhere;
  background: #000;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.28);
}

.chat-bullet-item.is-system {
  width: max-content;
  padding: 1px 12px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.82);
  background: rgba(0, 0, 0, 0.36);
  border-radius: 999px;
  box-shadow: none;
}

.chat-bullet-who {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  max-width: 100%;
  margin-right: 4px;
  vertical-align: middle;
}

.chat-bullet-name {
  @include ellipsis;

  display: inline-flex;
  align-items: center;
  max-width: 100%;
  height: 16px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
  border-radius: 3px;
}

.chat-bullet-colon,
.chat-bullet-text {
  vertical-align: middle;
}

.chat-bullet-tag {
  display: inline-flex;
  flex: none;
  align-items: center;
  height: 16px;
  padding: 0 6px;
  margin: 0;
  font-size: 10px;
  font-style: normal;
  font-weight: 600;
  line-height: 1;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 22%, transparent);
  border-radius: 3px;
}

.chat-bullet-composer {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  height: 34px;
  padding: 0 6px 0 10px;
  pointer-events: auto;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(14px) saturate(1.5);
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
}

.chat-bullet-field {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  font-family: inherit;
  font-size: 12px;
  line-height: 34px;
  color: #fff;
  background: transparent;
  border: 0;
  outline: none;

  &::placeholder {
    color: rgba(255, 255, 255, 0.78);
  }
}

.chat-bullet-send {
  @include chat-send-btn(24px);

  transition: filter 0.15s ease, opacity 0.15s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
  }

  .is-fold {
    display: none;
    transform: rotate(90deg);
  }
}

.chat-bullet.is-fold-mode .chat-bullet-send {
  color: #fff;
  background: color-mix(in srgb, #fff 14%, transparent);

  .is-send {
    display: none;
  }

  .is-fold {
    display: block;
  }
}

[data-rk-theme='light'] .chat-bullet-hint {
  color: var(--rk-text-secondary);
  background: var(--rk-bg-surface);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

[data-rk-theme='light'] .chat-bullet-item {
  color: var(--rk-text-primary);
  background: var(--rk-bg-surface);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

[data-rk-theme='light'] .chat-bullet-item.is-system {
  color: var(--rk-text-secondary);
  background: color-mix(in srgb, var(--rk-text-primary) 8%, var(--rk-bg-surface));
  box-shadow: none;
}

[data-rk-theme='light'] .chat-bullet-name {
  font-weight: 500;
  color: var(--rk-text-secondary);
  background: color-mix(in srgb, var(--rk-text-primary) 5%, transparent);
}

[data-rk-theme='light'] .chat-bullet-composer {
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

[data-rk-theme='light'] .chat-bullet-field {
  color: var(--rk-text-primary);

  &::placeholder {
    color: var(--rk-text-tertiary);
  }
}

.chat-bullet.is-collapsed .chat-bullet-lines-wrap,
.chat-bullet.is-collapsed .chat-bullet-lines,
.chat-bullet.is-collapsed .chat-bullet-hint,
.chat-bullet.is-collapsed .chat-bullet-composer {
  display: none !important;
}

.chat-bullet.is-muted .chat-bullet-composer {
  opacity: 0.45;
}

.chat-bullet.is-muted .chat-bullet-field {
  color: rgba(255, 255, 255, 0.78);
}

[data-rk-theme='light'] .chat-bullet.is-muted .chat-bullet-field {
  color: var(--rk-text-primary);
}

.chat-bullet.is-muted .chat-bullet-send {
  opacity: 0.38;
}

.chat-bullet.is-collapsible.is-muted .chat-bullet-composer,
.chat-bullet.is-collapsible.is-muted .chat-bullet-send {
  opacity: 1;
}

.chat-bullet.is-collapsible.is-muted .chat-bullet-field {
  opacity: 0.45;
}

[data-rk-theme='light'] .chat-bullet.is-fold-mode .chat-bullet-send {
  color: var(--rk-text-secondary);
  background: color-mix(in srgb, var(--rk-text-primary) 8%, transparent);
}

.chat-bullet-fab {
  display: none;
}

.chat-bullet.is-collapsed .chat-bullet-fab {
  position: relative;
  display: grid;
  place-items: center;
  align-self: flex-start;
  width: 34px;
  height: 34px;
  padding: 0;
  color: #fff;
  pointer-events: auto;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(14px) saturate(1.5);
  border: 1px solid var(--rk-border);
  border-radius: 50%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
  animation: chat-bullet-fab-in 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

[data-rk-theme='light'] .chat-bullet.is-collapsed .chat-bullet-fab {
  color: var(--rk-text-primary);
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.chat-bullet-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  box-sizing: border-box;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 10px;
  font-style: normal;
  font-weight: 600;
  line-height: 16px;
  color: #fff;
  text-align: center;
  background: var(--rk-danger);
  border-radius: 8px;
}

@keyframes chat-bullet-fab-in {
  from {
    opacity: 0;
    transform: scale(0.8);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chat-bullet.is-collapsed .chat-bullet-fab {
    animation: none;
  }
}
</style>
