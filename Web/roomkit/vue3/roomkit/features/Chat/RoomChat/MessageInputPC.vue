<template>
  <div
    ref="messageInputRef"
    class="message-input"
    :class="{ 'message-input-disabled': disabled, 'message-input-bare': isHideOperator }"
  >
    <div class="message-input-toolbar">
      <TUITooltip :content="t('RoomChat.emoji')" :disabled="disabled">
        <TUIPopover
          placement="top-start"
          :disabled="disabled"
          :offset="6"
          :padded="false"
          :reference="messageInputRef"
        >
          <button
            type="button"
            class="message-input-tool"
            :disabled="disabled"
            :aria-label="t('RoomChat.emoji')"
          >
            <IconSmile :size="16" />
          </button>
          <template #content>
            <div class="message-input-emoji">
              <button
                v-for="char in emojiChars"
                :key="char"
                type="button"
                class="message-input-emoji-item"
                @click="insertEmoji(char)"
              >
                {{ char }}
              </button>
            </div>
          </template>
        </TUIPopover>
      </TUITooltip>
      <TUITooltip :content="t('RoomChat.file')" :disabled="disabled">
        <button
          type="button"
          class="message-input-tool"
          :disabled="disabled"
          :aria-label="t('RoomChat.file')"
          @click="pickFile('file')"
        >
          <IconFile :size="16" />
        </button>
      </TUITooltip>
      <TUITooltip :content="t('RoomChat.image')" :disabled="disabled">
        <button
          type="button"
          class="message-input-tool"
          :disabled="disabled"
          :aria-label="t('RoomChat.image')"
          @click="pickFile('image')"
        >
          <IconImage :size="16" />
        </button>
      </TUITooltip>
      <TUITooltip :content="t('RoomChat.video')" :disabled="disabled">
        <button
          type="button"
          class="message-input-tool"
          :disabled="disabled"
          :aria-label="t('RoomChat.video')"
          @click="pickFile('video')"
        >
          <IconChatVideo :size="16" />
        </button>
      </TUITooltip>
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
import {
  IconChatVideo,
  IconFile,
  IconImage,
  IconSend,
  IconSmile,
  TUIPopover,
  TUITooltip,
  t,
} from '../../../base';
import { useChatInput } from './useChatInput';

const props = withDefaults(defineProps<{
  channel?: string;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  /** Hides the toolbar row; the tools stay mounted but hidden. */
  isHideOperator?: boolean;
}>(), {
  channel: 'default',
  disabled: false,
  placeholder: undefined,
  maxLength: 1000,
  isHideOperator: false,
});

const {
  emojiChars,
  draft,
  draftRef,
  messageInputRef,
  fileInputRef,
  canSend,
  accept,
  insertEmoji,
  resizeDraft,
  onEnter,
  sendText,
  pickFile,
  onFileChange,
} = useChatInput(props);
</script>

<style scoped lang="scss">
@use '../../../base/styles/mixins' as *;
@use '../mixin' as *;

.message-input {
  display: flex;
  flex-direction: column;
}

.message-input-toolbar {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 6px 12px 0;
  color: var(--rk-text-tertiary);
}

/* The bare composer keeps only the input line; the tools stay mounted (tooltips counted) but hidden. */
.message-input-bare .message-input-toolbar {
  display: none;
}

.message-input-tool {
  @include icon-button(32px);

  color: inherit;
  border-radius: 8px;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  &:hover:not(:disabled) {
    color: var(--rk-text-primary);
  }
}

.message-input-composer {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 12px 10px;
  background: var(--rk-bg-surface);
}

.message-input-field {
  @include chat-textarea {
    background: color-mix(in srgb, var(--rk-brand) 1.6%, var(--rk-bg-page));
  }
}

.message-input-disabled .message-input-field {
  color: var(--rk-text-disabled);
}

.message-input-send {
  @include chat-send-btn(34px);
}

.message-input-hidden {
  display: none;
}

.message-input-emoji {
  @include chat-emoji-grid(336px);
}

.message-input-emoji-item {
  @include chat-emoji-item;
}

/* Classroom compose (views-edu [classroom] .rk-chat-compose / .rk-input__field):
   a 36px neutral pill with 18px radius and 10px cells; the input rides the
   neutral hover tint instead of the brand-tinted page wash, and the send
   button is the soft accent chip instead of the solid brand disc. */
.rk-scene-education .message-input-composer {
  padding: 10px 12px;
}

.rk-scene-education .message-input-field {
  min-height: 36px;
  padding: 10px 14px;
  background: var(--rk-bg-hover);
  border-radius: 18px;
}

.rk-scene-education .message-input-send {
  box-sizing: border-box;
  color: var(--rk-brand);
  background: var(--rk-brand-soft);
  border: 1px solid color-mix(in srgb, var(--rk-brand) 28%, transparent);

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rk-brand) 16%, transparent);
    border-color: var(--rk-brand);
  }
}
</style>
