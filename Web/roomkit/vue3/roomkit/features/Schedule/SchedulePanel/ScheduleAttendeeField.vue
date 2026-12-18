<template>
  <div class="sch-field">
    <label class="sch-label" :for="attendeeId">{{ t('Schedule.Participants') }}</label>
    <div class="sch-attendee">
      <div ref="fieldRef" class="sch-attendee-field">
        <TUIInput
          :id="attendeeId"
          v-model="searchKeyword"
          class="sch-participant-input"
          type="text"
          clearable
          autocomplete="off"
          :placeholder="t('Schedule.ParticipantsPlaceholder')"
          :aria-label="t('Schedule.ParticipantsLabel')"
          @input="searchAttendees"
          @focus="searchAttendees"
          @enter="addAttendee"
        >
          <template #suffix>
            <TUIButton
              class="sch-attendee-add"
              variant="ghost"
              size="sm"
              :title="t('Schedule.PickContacts')"
              :aria-label="t('Schedule.PickContacts')"
              @click="openContacts"
            >
              <IconUserPlus :size="16" />
            </TUIButton>
          </template>
        </TUIInput>
      </div>
      <Teleport v-if="host && isAttendeeMenuOpen" :to="host">
        <div
          ref="menuRef"
          class="rk-float sch-attendee-menu"
          :style="{ left: `${x}px`, top: `${y}px`, zIndex, width: `${menuWidth}px` }"
        >
          <template v-if="!attendeeHits.length && !canAddTypedUserId">
            <div v-if="isUserIdChecking" class="sch-attendee-empty">
              {{ attendeeEmptyText }}
            </div>
            <TUIEmptyState v-else compact :title="attendeeEmptyText" />
          </template>
          <template v-else>
            <div
              v-for="hit in attendeeHits"
              :key="hit.userId"
              class="sch-attendee-hit"
              @click="pickAttendee(hit.userId)"
            >
              <TUIAvatar
                class="sch-attendee-hit-av"
                :size="15"
                :src="hit.avatarUrl"
                :alt="hit.displayName"
              />
              <span class="sch-attendee-hit-name">{{ hit.displayName }}</span>
            </div>
            <template v-if="canAddTypedUserId">
              <div v-if="attendeeHits.length" class="sch-attendee-uid-sep" />
              <p v-else class="sch-attendee-uid-hint">
                <IconInfo :size="12" />
                <span>{{ t('UserPicker.UserIdNotInContacts', { id: typedUserId }) }}</span>
              </p>
              <div
                class="sch-attendee-hit sch-attendee-uid-action"
                role="button"
                tabindex="0"
                @click="addTypedUserId"
                @keydown.enter.prevent="addTypedUserId"
              >
                <span class="sch-attendee-uid-icon"><IconUserPlus :size="18" /></span>
                <span class="sch-attendee-uid-text">
                  <span class="sch-attendee-uid-title">
                    {{ t('UserPicker.UserIdAddTitle') }}<code>{{ typedUserId }}</code>
                  </span>
                  <span class="sch-attendee-uid-desc">{{ t('UserPicker.UserIdAddDesc') }}</span>
                </span>
                <span class="sch-attendee-uid-btn"><IconPlus :size="10" />{{ t('UserPicker.UserIdAdd') }}</span>
              </div>
            </template>
          </template>
        </div>
      </Teleport>
      <div v-if="scheduleAttendees.length" class="sch-attendee-chips">
        <span
          v-for="attendee in scheduleAttendees"
          :key="attendee.userId"
          class="sch-attendee-chip"
        >
          <TUIAvatar
            class="sch-attendee-chip-av"
            :size="20"
            :src="attendee.avatarUrl"
            :alt="attendee.displayName"
          />
          <span class="sch-attendee-chip-name">{{ attendee.displayName }}</span>
          <TUIButton
            class="sch-attendee-chip-x"
            variant="ghost"
            size="sm"
            :aria-label="t('Schedule.RemoveParticipant', { userId: attendee.displayName })"
            @click="removeAttendee(attendee.userId)"
          >
            <IconClose :size="10" />
          </TUIButton>
        </span>
        <span class="sch-attendee-count">{{ t('Schedule.AttendeeCount', { count: scheduleAttendees.length }) }}</span>
      </div>
    </div>
  </div>
  <UserPicker
    v-model:open="isContactsOpen"
    :load-contact-list="loadContactList"
    mode="schedule"
    can-add-by-user-id
    :selected-ids="modelValue"
    @confirm="applyContacts"
  />
</template>
<script setup lang="ts">
import { getCurrentInstance, ref, watch } from 'vue';
import {
  IconClose, IconInfo, IconPlus, IconUserPlus, TUIAvatar, TUIButton, TUIEmptyState, TUIInput, t, useFloating, useOverlay,
} from '../../../base';
import UserPicker from '../../Participants/UserPickerPC/UserPickerPC.vue';
import type { ContactLoader } from '../../Participants/contactData';
import { useScheduleAttendees } from '../useScheduleAttendees';

const props = withDefaults(defineProps<{
  loadContactList?: ContactLoader;
  modelValue: string[];
  knownNames?: Record<string, string>;
}>(), {
  knownNames: () => ({}),
});
const emit = defineEmits<{
  'update:modelValue': [value: string[]];
}>();
const attendeeId = `meeting-participant-${getCurrentInstance()?.uid}`;
const {
  searchKeyword, isAttendeeMenuOpen, attendeeHits, isContactsOpen, scheduleAttendees,
  typedUserId, canAddTypedUserId, isUserIdChecking, attendeeEmptyText, addTypedUserId,
  searchAttendees, openContacts, applyContacts, pickAttendee, removeAttendee, addAttendee, flushInput,
} = useScheduleAttendees(props, emit);
const fieldRef = ref<HTMLElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const menuWidth = ref(0);
const { host, zIndex } = useOverlay({
  lane: 'dropdown',
  open: isAttendeeMenuOpen,
  onClose: () => {
    isAttendeeMenuOpen.value = false;
  },
}, [fieldRef, menuRef]);
const { x, y } = useFloating({
  reference: fieldRef,
  floating: menuRef,
  placement: 'bottom-start',
  offset: 4,
  enabled: isAttendeeMenuOpen,
});
watch(isAttendeeMenuOpen, (isOpen) => {
  if (isOpen) {
    menuWidth.value = fieldRef.value?.offsetWidth ?? 0;
  }
});
defineExpose({ flushInput });
</script>
<style scoped lang="scss" src="./ScheduleAttendeeField.scss"></style>
