<template>
  <TUIPopup :open="open" height="84%" :closable="false" @update:open="emit('update:open', $event)">
    <template #header>
      <div class="user-picker-mobile-header" :class="{ 'is-picked-view': pickedView }">
        <div class="user-picker-mobile-bar" :aria-hidden="pickedView">
          <div
            class="user-picker-mobile-bar-btn is-start"
            role="button"
            tabindex="0"
            @click="emit('update:open', false)"
          >
            {{ t('Participants.Cancel') }}
          </div>
          <span class="user-picker-mobile-bar-title">{{ t('UserPicker.Title') }}</span>
          <div
            class="user-picker-mobile-bar-btn is-end is-primary"
            :class="{ 'is-disabled': picked.length === 0 }"
            role="button"
            :tabindex="picked.length ? 0 : -1"
            :aria-disabled="picked.length === 0"
            @click="confirm"
          >
            {{ picked.length ? t('UserPicker.InviteCount', { count: picked.length }) : t('UserPicker.Invite') }}
          </div>
        </div>
        <div class="user-picker-mobile-bar is-picked" :aria-hidden="!pickedView">
          <div class="user-picker-mobile-bar-btn is-start" role="button" tabindex="0" @click="pickedView = false">
            <IconChevron class="user-picker-mobile-back-chev" :size="16" />
            <span>{{ t('UserPicker.Back') }}</span>
          </div>
          <span class="user-picker-mobile-bar-title">
            {{ t('UserPicker.SelectedCount', { count: picked.length }) }}
          </span>
        </div>
      </div>
    </template>

    <div class="user-picker-mobile" :class="{ 'is-picked-view': pickedView }">
      <div class="user-picker-mobile-page" :aria-hidden="pickedView">
        <div class="user-picker-mobile-toolbar">
          <TUIInput
            v-model="searchKeyword"
            class="user-picker-mobile-search"
            size="sm"
            :placeholder="t('Participants.SearchPlaceholder')"
            @enter="addTypedUserId"
          >
            <template #prefix>
              <IconSearch class="user-picker-mobile-search-icon" :size="14" />
            </template>
          </TUIInput>
        </div>

        <div
          v-if="picked.length"
          class="user-picker-mobile-selected"
          role="button"
          tabindex="0"
          @click="pickedView = true"
        >
          <span class="user-picker-mobile-selected-count">
            {{ t('UserPicker.SelectedCount', { count: picked.length }) }}
          </span>
          <div
            ref="facesRef"
            class="user-picker-mobile-selected-faces"
            :class="{ 'is-scrolled': facesScrolled }"
            @scroll.passive="syncFacesEdge"
          >
            <TUIAvatar
              v-for="contact in picked"
              :key="contact.userId"
              class="user-picker-mobile-selected-avatar"
              :size="28"
              :src="contact.avatarUrl"
              :alt="contact.userName"
            />
          </div>
          <IconChevron class="user-picker-mobile-selected-chev" :size="16" />
        </div>

        <div class="user-picker-mobile-list" :class="{ 'is-empty': !canAddTypedUserId && !visibleContacts.length }">
          <div
            v-for="contact in visibleContacts"
            :key="contact.userId"
            class="user-picker-mobile-row"
            :class="{ 'is-occupied': contact.occupied }"
            role="checkbox"
            :aria-checked="isPicked(contact.userId)"
            :aria-disabled="contact.occupied"
            tabindex="0"
            @click="toggle(contact.userId)"
          >
            <TUIAvatar :size="32" :src="contact.avatarUrl" :alt="contact.userName" />
            <div class="user-picker-mobile-info">
              <span class="user-picker-mobile-name">{{ contact.userName }}</span>
              <span v-if="contact.occupied" class="user-picker-mobile-sub">
                {{ t('Participants.ContactInvited') }}
              </span>
            </div>
            <span
              class="user-picker-mobile-check"
              :class="{ 'is-checked': isPicked(contact.userId) || contact.occupied }"
            >
              <IconCheck v-if="isPicked(contact.userId) || contact.occupied" :size="12" />
            </span>
          </div>

          <template v-if="canAddTypedUserId">
            <div v-if="visibleContacts.length" class="user-picker-mobile-uid-sep" />
            <p v-else class="user-picker-mobile-uid-hint">
              <IconInfo :size="12" />
              <span>{{ t('UserPicker.UserIdNotInContacts', { id: typedUserId }) }}</span>
            </p>
            <!-- Adding by userId is an action, not a search hit, so it does not pretend to be a contact. -->
            <div
              class="user-picker-mobile-row user-picker-mobile-uid-action"
              :class="{ 'is-occupied': isTypedUserIdJoined }"
              role="button"
              :aria-disabled="isTypedUserIdJoined"
              :tabindex="isTypedUserIdJoined ? -1 : 0"
              @click="addTypedUserId"
              @keydown.enter.prevent="addTypedUserId"
            >
              <span class="user-picker-mobile-uid-icon"><IconUserPlus :size="18" /></span>
              <div class="user-picker-mobile-info">
                <span class="user-picker-mobile-uid-title">
                  <span>{{ t('UserPicker.UserIdAddTitle') }}</span>
                  <span class="user-picker-mobile-uid-code">{{ typedUserId }}</span>
                </span>
                <span class="user-picker-mobile-sub">{{ t(isTypedUserIdJoined ? 'UserPicker.UserIdInRoomDesc' : 'UserPicker.UserIdAddDesc') }}</span>
              </div>
              <span class="user-picker-mobile-uid-btn" :class="{ 'is-joined': isTypedUserIdJoined }">
                <IconPlus v-if="!isTypedUserIdJoined" :size="10" />
                {{ t(isTypedUserIdJoined ? 'UserPicker.UserIdInRoom' : 'UserPicker.UserIdAdd') }}
              </span>
            </div>
          </template>
          <div v-else-if="visibleContacts.length === 0" class="user-picker-mobile-empty">
            <!-- A lookup still running gets its own line: it is not an empty result yet. -->
            <div v-if="isUserIdChecking" class="user-picker-mobile-empty-text">
              {{ t('Schedule.AttendeeSearch') }}
            </div>
            <TUIEmptyState
              v-else
              :kind="emptyState.kind"
              :title="emptyState.title"
            />
          </div>
        </div>
      </div>

      <div class="user-picker-mobile-page is-picked" :aria-hidden="!pickedView">
        <div class="user-picker-mobile-list">
          <div v-for="contact in picked" :key="contact.userId" class="user-picker-mobile-row is-static">
            <TUIAvatar :size="32" :src="contact.avatarUrl" :alt="contact.userName" />
            <div class="user-picker-mobile-info">
              <span class="user-picker-mobile-name">{{ contact.userName }}</span>
            </div>
            <div class="user-picker-mobile-remove" role="button" tabindex="0" @click="toggle(contact.userId)">
              {{ t('UserPicker.Remove') }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </TUIPopup>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import {
  IconCheck,
  IconChevron,
  IconInfo,
  IconPlus,
  IconSearch,
  IconUserPlus,
  TUIAvatar,
  TUIEmptyState,
  TUIInput,
  TUIPopup,
  TUIToast,
  t,
} from '../../../base';
import { listEmptyState, useContactPicker, useUserIdLookup } from '../contactData';
import type { ContactLoader, PickedContact } from '../contactData';

const props = withDefaults(defineProps<{
  loadContactList?: ContactLoader;
  open: boolean;
  occupiedIds?: string[];
  /** Accounts already in the room; typing one shows it as joined instead of addable. */
  joinedIds?: string[];
  /** Lets the search add a real account that is not in the contacts, by its userId. */
  canAddByUserId?: boolean;
}>(), {
  occupiedIds: () => [],
  joinedIds: () => [],
  canAddByUserId: false,
});

const emit = defineEmits<{
  'update:open': [open: boolean];
  'confirm': [contacts: PickedContact[]];
}>();

const pickedView = ref(false);
const facesRef = ref<HTMLElement | null>(null);
const facesScrolled = ref(false);
const {
  contacts,
  searchKeyword,
  visibleContacts,
  picked,
  isPicked,
  toggle,
  addUserId,
  reset,
  pickedContacts,
} = useContactPicker(() => props.occupiedIds, props.loadContactList);

const typedUserId = computed(() => searchKeyword.value.trim());
const isTypedUserIdTaken = computed(() => isPicked(typedUserId.value)
  || contacts.value.some(contact => contact.userId === typedUserId.value));
const userIdLookupStatus = useUserIdLookup(() => (
  props.canAddByUserId && !isTypedUserIdTaken.value ? typedUserId.value : ''
));
const isTypedUserIdJoined = computed(() => props.joinedIds.includes(typedUserId.value));
const canAddTypedUserId = computed(() => userIdLookupStatus.value === 'found');
const isUserIdChecking = computed(() => userIdLookupStatus.value === 'checking');
const emptyState = computed(() => listEmptyState(userIdLookupStatus.value, searchKeyword.value));

function syncFacesEdge() {
  facesScrolled.value = (facesRef.value?.scrollLeft ?? 0) > 0;
}

/* Keep the newest face in view at the end of the strip. */
watch(() => picked.value.length, async (count, previous = 0) => {
  if (count === 0) {
    pickedView.value = false;
  }
  if (count <= previous) {
    return;
  }
  await nextTick();
  const faces = facesRef.value;
  if (faces) {
    faces.scrollLeft = faces.scrollWidth;
    syncFacesEdge();
  }
});

watch(() => props.open, (open) => {
  if (!open) {
    return;
  }
  pickedView.value = false;
  facesScrolled.value = false;
  reset();
});

function confirm() {
  if (picked.value.length > 0) {
    emit('confirm', pickedContacts());
  }
}

function addTypedUserId() {
  if (!canAddTypedUserId.value || isTypedUserIdJoined.value) {
    return;
  }
  const userId = typedUserId.value;
  addUserId(userId);
  TUIToast.success(t('UserPicker.UserIdAdded', { name: userId }));
  searchKeyword.value = '';
}
</script>

<style scoped lang="scss" src="./UserPickerMobile.scss"></style>
