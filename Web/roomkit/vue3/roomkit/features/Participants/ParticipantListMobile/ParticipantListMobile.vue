<template>
  <div class="participant-list-mobile">
    <div class="participant-list-mobile-body">
      <div class="participant-list-mobile-toolbar">
        <TUIInput
          v-model="searchKeyword"
          class="participant-list-mobile-search"
          size="sm"
          :placeholder="t('Participants.SearchPlaceholder')"
        >
          <template #prefix>
            <IconSearch class="participant-list-mobile-search-icon" :size="14" />
          </template>
        </TUIInput>
        <div
          class="participant-list-mobile-invite"
          role="button"
          tabindex="0"
          :aria-label="t('Participants.Invite')"
          @click="openInvitePicker"
          @keydown.enter.prevent="openInvitePicker"
        >
          <IconUserPlus :size="16" />
        </div>
      </div>

      <div v-if="isSearchEmpty && !hasPending" class="participant-list-mobile-empty">
        <TUIEmptyState :title="t('Participants.SearchEmpty')">
          <template #desc>
            {{ searchEmptyDesc.before }}<mark>{{ searchEmptyDesc.query }}</mark>{{ searchEmptyDesc.after }}
          </template>
          <div class="participant-list-mobile-empty-actions">
            <div class="participant-list-mobile-empty-btn" role="button" tabindex="0" @click="searchKeyword = ''">
              {{ t('Participants.ClearSearch') }}
            </div>
            <div class="participant-list-mobile-empty-btn is-primary" role="button" tabindex="0" @click="openInvitePicker">
              {{ t('Participants.Invite') }}
            </div>
          </div>
        </TUIEmptyState>
      </div>

      <div v-else ref="bodyRef" class="participant-list-mobile-groups">
        <section
          ref="joinedSectionRef"
          class="participant-list-mobile-section is-joined"
          :class="{ 'is-fill': joinedTall }"
        >
          <div class="participant-list-mobile-section-bar">
            <div
              class="participant-list-mobile-section-toggle"
              role="button"
              tabindex="0"
              :aria-expanded="joinedExpanded"
              @click="joinedExpanded = !joinedExpanded"
            >
              <IconChevron class="participant-list-mobile-section-chev" :class="{ 'is-collapsed': !joinedExpanded }" :size="12" />
              <span>{{ t('Participants.Joined') }}</span>
              <span class="participant-list-mobile-section-count">{{ joinedCount }}</span>
            </div>
          </div>
          <div v-if="joinedExpanded" class="participant-list-mobile-section-body">
            <TUIEmptyState v-if="joinedRows.length === 0" compact :title="t('Participants.Empty')" />
            <ParticipantRow v-for="row in joinedRows" :key="row.userId" :row="row" @select="openMemberSheet" />
          </div>
        </section>

        <section v-if="hasPending" class="participant-list-mobile-section is-pending">
          <div class="participant-list-mobile-section-bar">
            <div
              class="participant-list-mobile-section-toggle"
              role="button"
              tabindex="0"
              :aria-expanded="pendingExpanded"
              @click="pendingExpanded = !pendingExpanded"
            >
              <IconChevron class="participant-list-mobile-section-chev" :class="{ 'is-collapsed': !pendingExpanded }" :size="12" />
              <span>{{ t('Participants.Pending') }}</span>
              <span class="participant-list-mobile-section-count">{{ pendingCount }}</span>
            </div>
            <div
              v-if="pendingRows.length"
              class="participant-list-mobile-call-all"
              :class="{ 'is-disabled': !canCallAll }"
              role="button"
              tabindex="0"
              @click="callAll"
            >
              {{ t('Participants.CallAll') }}
            </div>
          </div>
          <div v-if="pendingExpanded" class="participant-list-mobile-section-body">
            <TUIEmptyState v-if="pendingRows.length === 0" compact :title="t('Participants.Empty')" />
            <PendingRow v-for="row in pendingRows" :key="row.userId" :row="row" />
          </div>
        </section>
      </div>
    </div>

    <footer v-if="canManageMembers" class="participant-list-mobile-footer">
      <div
        class="participant-list-mobile-footer-btn"
        :class="{ 'is-on': microphoneControl.active }"
        role="button"
        tabindex="0"
        @click="toggleAllMicrophone"
      >
        {{ microphoneControl.label }}
      </div>
      <div
        class="participant-list-mobile-footer-btn"
        :class="{ 'is-on': cameraControl.active }"
        role="button"
        tabindex="0"
        @click="toggleAllCamera"
      >
        {{ cameraControl.label }}
      </div>
      <div class="participant-list-mobile-footer-btn" role="button" tabindex="0" @click="moreSheetOpen = true">
        {{ t('Room.More') }}
      </div>
    </footer>

    <ParticipantMemberSheet v-model:open="memberSheetOpen" :user-id="selectedUserId" />
    <ParticipantActionSheet
      v-model:open="moreSheetOpen"
      :groups="[[screenShareControl]]"
      split
      @select="toggleAllScreenShare"
    />

    <UserPickerMobile v-model:open="invitePickerOpen" :load-contact-list="loadContactList" :occupied-ids="occupiedIds" :joined-ids="joinedIds" can-add-by-user-id @confirm="inviteContacts" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IconChevron,
  IconSearch,
  IconUserPlus,
  TUIEmptyState,
  TUIInput,
  t,
} from '../../../base';
import { useParticipantCall, useRoomControlActions } from '../participantActions';
import type { ContactLoader } from '../contactData';
import { useParticipantAutoLoad, useParticipantList, useRoomControls } from '../participantData';
import { useSectionFlex } from '../useSectionFlex';
import UserPickerMobile from '../UserPickerMobile/UserPickerMobile.vue';
import ParticipantActionSheet from './ParticipantActionSheet.vue';
import ParticipantMemberSheet from './ParticipantMemberSheet.vue';
import ParticipantRow from './ParticipantRow.vue';
import PendingRow from './PendingRow.vue';

defineProps<{ loadContactList?: ContactLoader }>();

const joinedExpanded = ref(true);
const pendingExpanded = ref(true);
const moreSheetOpen = ref(false);
const memberSheetOpen = ref(false);
const selectedUserId = ref('');

useParticipantAutoLoad();
const {
  searchKeyword,
  isSearchEmpty,
  searchEmptyDesc,
  joinedRows,
  pendingRows,
  joinedCount,
  pendingCount,
  hasPending,
  canCallAll,
  joinedIds,
  occupiedIds,
} = useParticipantList();
const { bodyRef, joinedSectionRef, joinedTall } = useSectionFlex(
  () => [joinedRows.value.length, pendingRows.value.length, joinedExpanded.value, pendingExpanded.value, hasPending.value],
);
const { canManageMembers, microphoneControl, cameraControl, screenShareControl } = useRoomControls();
const { toggleAllMicrophone, toggleAllCamera, toggleAllScreenShare } = useRoomControlActions();
const { invitePickerOpen, openInvitePicker, callAll, inviteContacts } = useParticipantCall();

function openMemberSheet(userId: string) {
  selectedUserId.value = userId;
  memberSheetOpen.value = true;
}
</script>

<style scoped lang="scss" src="./ParticipantListMobile.scss"></style>
