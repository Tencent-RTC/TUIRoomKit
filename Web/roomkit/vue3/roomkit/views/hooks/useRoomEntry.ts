import { computed, inject, ref, watch } from 'vue';
import { t } from '../../base';
import { roomEntryKey, RoomEntryStatus } from '../../core';

export function useRoomEntry(scene: 'conference' | 'education' = 'conference') {
  // Standalone views have no pending entry and display their content immediately.
  const entry = inject(roomEntryKey, undefined);
  const status = computed(() => entry?.status.value ?? RoomEntryStatus.Idle);
  const isEnteringRoom = computed(() => status.value !== RoomEntryStatus.Idle);
  const isPasswordRequired = computed(() => status.value === RoomEntryStatus.WaitingForPassword);
  const loadingText = computed(() => {
    switch (status.value) {
      case RoomEntryStatus.LoggingIn:
        return t('RoomEntry.LoggingIn');
      case RoomEntryStatus.UpdatingProfile:
        return t(scene === 'education' ? 'Education.Entry.Preparing' : 'RoomEntry.Preparing');
      case RoomEntryStatus.JoiningRoom:
        return t(scene === 'education' ? 'Education.Entry.Joining' : 'RoomEntry.Joining');
      default:
        return '';
    }
  });

  const digits = ref('');
  const passwordErrorKey = ref('');
  const passwordError = computed(() => passwordErrorKey.value ? t(passwordErrorKey.value) : '');
  const password = computed({
    get: () => digits.value,
    set(value: string | number | null) {
      digits.value = String(value ?? '').replace(/\D/g, '').slice(0, 6);
      passwordErrorKey.value = '';
    },
  });

  watch(isPasswordRequired, (required) => {
    digits.value = '';
    passwordErrorKey.value = required && entry?.isPasswordIncorrect.value ? 'RoomEntry.WrongPassword' : '';
  }, { immediate: true, flush: 'sync' });

  function submitPassword() {
    if (digits.value.length !== 6) {
      passwordErrorKey.value = 'RoomEntry.InvalidPassword';
      return;
    }
    entry?.submitPassword(digits.value);
  }

  return {
    isEnteringRoom,
    loadingText,
    isPasswordRequired,
    password,
    passwordError,
    submitPassword,
    cancelPassword: () => entry?.cancelPassword(),
  };
}
