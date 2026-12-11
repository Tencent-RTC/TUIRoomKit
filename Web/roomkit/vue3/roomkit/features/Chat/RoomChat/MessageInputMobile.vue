<template>
  <div
    ref="messageInputRef"
    class="message-input"
    :class="{ 'message-input-disabled': disabled }"
  >
    <div class="message-input-tools">
      <TUIPopover
        v-model:open="emojiOpen"
        placement="top-start"
        :disabled="disabled"
        :offset="12"
        :padded="false"
        :reference="messageInputRef"
      >
        <button
          type="button"
          class="message-input-tool"
          :disabled="disabled"
          :aria-label="t('RoomChat.emoji')"
          @pointerdown="onEmojiPointerDown"
          @click.prevent.stop
        >
          <IconSmileMobile :size="16" />
        </button>
        <template #content>
          <div class="message-input-emoji">
            <button
              v-for="char in emojiChars"
              :key="char"
              type="button"
              class="message-input-emoji-item"
              @pointerdown.prevent.stop="insertEmoji(char)"
              @click.prevent.stop
            >
              {{ char }}
            </button>
          </div>
        </template>
      </TUIPopover>
      <TUIPopover
        v-model:open="attachOpen"
        placement="top-start"
        :disabled="disabled"
        :offset="12"
        :padded="false"
      >
        <button
          type="button"
          class="message-input-tool"
          :disabled="disabled"
          :aria-label="t('RoomChat.attachment')"
        >
          <IconPaperclip :size="16" />
        </button>
        <template #content>
          <div class="message-input-attach">
            <button type="button" class="message-input-attach-item" @click="pickFile('image')">
              <IconImageMobile :size="16" color="var(--rk-text-secondary)" />
              <span>{{ t('RoomChat.image') }}</span>
            </button>
            <button type="button" class="message-input-attach-item" @click="pickFile('video')">
              <IconChatVideo :size="16" color="var(--rk-text-secondary)" />
              <span>{{ t('RoomChat.video') }}</span>
            </button>
            <button type="button" class="message-input-attach-item" @click="pickFile('file')">
              <IconFileMobile :size="16" color="var(--rk-text-secondary)" />
              <span>{{ t('RoomChat.file') }}</span>
            </button>
          </div>
        </template>
      </TUIPopover>
    </div>
    <div class="message-input-composer">
      <textarea
        ref="draftRef"
        v-model="draft"
        class="message-input-field"
        rows="1"
        :placeholder="placeholder"
        :disabled="disabled"
        :maxlength="maxLength"
        @focus="onDraftFocus"
        @keydown="onEnter"
        @input="resizeDraft"
      />
      <button
        type="button"
        class="message-input-send"
        :disabled="disabled || !canSend"
        :aria-label="t('RoomChat.send')"
        @click="sendText"
      >
        <IconSend :size="16" />
      </button>
    </div>
    <input
      ref="fileInputRef"
      class="message-input-hidden"
      type="file"
      :accept="accept"
      @change="onFileChange"
    >
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import {
  IconChatVideo,
  IconFileMobile,
  IconImageMobile,
  IconPaperclip,
  IconSend,
  IconSmileMobile,
  TUIPopover,
  t,
} from '../../../base';
import { useChatInput } from './useChatInput';

const props = withDefaults(defineProps<{
  channel?: string;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  active?: boolean;
}>(), {
  channel: 'default',
  disabled: false,
  placeholder: undefined,
  maxLength: 1000,
  active: false,
});

const emojiOpen = ref(false);

const {
  emojiChars,
  draft,
  draftRef,
  messageInputRef,
  fileInputRef,
  attachOpen,
  canSend,
  accept,
  insertEmoji,
  resizeDraft,
  onEnter,
  sendText,
  pickFile,
  onFileChange,
} = useChatInput(props, {
  focusDraft: false,
  /* Re-edit runs inside the click gesture, so this synchronous focus is the
     one that raises the iOS keyboard; fillDraft's nextTick only sets the caret. */
  prepareFocus() {
    emojiOpen.value = false;
    draftRef.value?.focus();
  },
});

/* The field is always editable: taps focus it natively, the only gesture iOS
   Chrome reliably raises the keyboard for. Only blur() keeps the keyboard
   closed where it should not appear. */
function releaseKeyboard() {
  emojiOpen.value = false;
  draftRef.value?.blur();
}

function onEmojiPointerDown(event: PointerEvent) {
  event.preventDefault();
  event.stopPropagation();
  if (props.disabled) return;
  const next = !emojiOpen.value;
  emojiOpen.value = next;
  if (next) draftRef.value?.blur();
}

/* iOS can hand focus back to the field while the emoji panel is open; the
   keyboard stays down until the panel closes. */
function onDraftFocus() {
  if (emojiOpen.value) {
    draftRef.value?.blur();
  }
}

onMounted(releaseKeyboard);
watch(() => props.active, releaseKeyboard);
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;
@use '../mixin' as *;

.message-input {
  display: flex;
  flex-direction: row;
  gap: 6px;
  align-items: flex-end;
  padding: 8px 16px 12px 8px;
  touch-action: manipulation;
  border-top: 1px solid var(--rk-border);
}

.message-input-disabled {
  opacity: 0.6;
}

.message-input-tools {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  height: 34px;
  color: var(--rk-text-tertiary);
}

/* Classroom chat has no emoji or attachment (views-edu [classroom] .rk-chat-tools).
   The scene class sits on an ancestor; the data attribute stays on these nodes. */
.rk-scene-education .message-input-tools {
  display: none;
}

.rk-scene-education .message-input {
  padding: 10px;
  border-top: 0;
}

.message-input-tool {
  @include icon-button(24px);

  position: relative;
  color: inherit;
  border-radius: 8px;

  /* The glyph stays 16px. The hit area fills the bar padding and the gap between the two tools. */
  &::before {
    position: absolute;
    inset: -8px -5px;
    content: '';
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
}

.message-input-composer {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: flex-end;
  min-width: 0;
}

.message-input-field {
  @include chat-textarea {
    background: color-mix(in srgb, var(--rk-text-primary) 6%, transparent);
  }
}

.message-input-disabled .message-input-field {
  color: var(--rk-text-disabled);
}

.message-input-send {
  @include chat-send-btn(34px) {
    &:hover:not(:disabled) {
      filter: brightness(1.06);
    }
  }
}

.message-input-hidden {
  display: none;
}

.message-input-emoji {
  @include chat-emoji-grid(calc(100vw - 32px));
}

.message-input-emoji-item {
  @include chat-emoji-item {
    -webkit-tap-highlight-color: transparent;
  }
}

.message-input-attach {
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: 132px;
  padding: 6px;
}

.message-input-attach-item {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  min-height: 36px;
  padding: 6px 12px;
  font-size: var(--rk-fs-md);
  font-weight: 500;
  color: var(--rk-text-primary);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.message-input-attach-item:hover,
.message-input-attach-item:active {
  background: var(--rk-bg-hover);
}

/* Classroom compose (views-edu [classroom] .rk-input__field): a 36px neutral
   pill with 18px radius and 10px cells. */
.rk-scene-education .message-input-field {
  min-height: 36px;
  padding: 10px 14px;
  border-radius: 18px;
}
</style>
