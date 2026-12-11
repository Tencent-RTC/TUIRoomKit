<template>
  <header class="pre-topbar">
    <div class="pre-brand">
      <img class="pre-brand-mark" :src="eduIconUrl" alt="" aria-hidden="true" draggable="false">
      <span class="pre-brand-name">RoomKit <em>· EDU</em></span>
    </div>
    <div class="pre-topbar-right">
      <slot name="actions" />
      <TUIPopover
        v-model:open="profileOpen"
        placement="bottom-end"
        :padded="false"
        :offset="8"
      >
        <button
          type="button"
          class="pre-who"
          :class="{ 'is-open': profileOpen }"
          aria-haspopup="dialog"
          :aria-expanded="profileOpen"
        >
          <span class="pre-avatar" aria-hidden="true">
            <img v-if="avatarUrl" :src="avatarUrl" alt="">
            <template v-else>{{ initial }}</template>
          </span>
          <span class="pre-who-name">{{ displayName }}</span>
        </button>
        <template #content>
          <div class="pre-profile" role="dialog" :aria-label="t('Preclass.Profile')">
            <div class="pre-profile-head">
              <span class="pre-avatar" aria-hidden="true">
                <img v-if="avatarUrl" :src="avatarUrl" alt="">
                <template v-else>{{ initial }}</template>
              </span>
              <div class="pre-profile-name">
                {{ displayName }}
              </div>
            </div>
            <ProfileUserId v-if="userId" :user-id="userId" size="sm" />
            <button type="button" class="pre-profile-logout" @click="askLogout">
              <IconLogout :size="16" />
              {{ t('Preconference.Logout') }}
            </button>
          </div>
        </template>
      </TUIPopover>
    </div>

    <TUIDialog
      v-model:open="logoutOpen"
      width="380px"
      :title="t('Preconference.Logout')"
      :confirm-text="t('Preconference.Logout')"
      :cancel-text="t('Preclass.Cancel')"
      confirm-variant="primary"
      :closable="false"
      @confirm="confirmLogout"
    >
      <p class="pre-logout-desc">
        {{ t('Preclass.LogoutConfirm') }}
      </p>
    </TUIDialog>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IconLogout, TUIDialog, TUIPopover, t } from '../../../base';
import eduIconUrl from './assets/roomkit-edu-icon.svg';
import ProfileUserId from './ProfileUserId.vue';

const props = defineProps<{
  userName?: string;
  userId?: string;
  avatarUrl?: string;
}>();

const emit = defineEmits<{
  logout: [];
}>();

const profileOpen = ref(false);
const logoutOpen = ref(false);

const displayName = computed(() => props.userName || t('Preconference.Welcome'));
const initial = computed(() => Array.from(displayName.value)[0]?.toUpperCase() ?? '');

function askLogout() {
  profileOpen.value = false;
  logoutOpen.value = true;
}

function confirmLogout() {
  logoutOpen.value = false;
  emit('logout');
}
</script>

<style scoped lang="scss">
.pre-topbar {
  position: relative;
  z-index: 20;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  padding: 0 32px;
}

.pre-brand,
.pre-topbar-right {
  display: flex;
  align-items: center;
}

.pre-brand {
  gap: 10px;
}

.pre-brand-mark {
  display: block;
  flex: none;
  width: 36px;
  height: 36px;
}

.pre-brand-name {
  font-size: var(--rk-fs-lg);
  font-weight: 650;
  letter-spacing: 0.01em;
}

.pre-brand-name em {
  font-style: normal;
  font-weight: 700;
  color: var(--rk-brand);
}

.pre-topbar-right {
  gap: 14px;
}

.pre-who {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 36px;
  padding: 0 10px 0 4px;
  font: inherit;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.pre-who:hover,
.pre-who.is-open {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
}

.pre-who:focus-visible {
  outline: 2px solid var(--rk-brand);
  outline-offset: 2px;
}

.pre-who-name {
  max-width: 140px;
  overflow: hidden;
  font-size: var(--rk-fs-md);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pre-avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  overflow: hidden;
  font-size: var(--rk-fs-sm);
  font-weight: 650;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 18%, var(--rk-bg-raised));
  border-radius: 999px;
}

.pre-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.pre-profile {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 240px;
  padding: 12px;
}

:global(.rk-popover:has(.pre-profile)) {
  border-radius: 12px;
}

.pre-profile-head {
  display: flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
}

.pre-profile-name {
  min-width: 0;
  overflow: hidden;
  font-size: var(--rk-fs-lg);
  font-weight: 600;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pre-profile-logout {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 32px;
  font: inherit;
  font-size: var(--rk-fs-md);
  font-weight: 600;
  color: var(--rk-danger);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-danger) 12%, transparent);
  border: 0;
  border-radius: 8px;
}

.pre-profile-logout:hover {
  background: color-mix(in srgb, var(--rk-danger) 18%, transparent);
}

.pre-logout-desc {
  margin: 0;
  font-size: var(--rk-fs-md);
  line-height: 1.55;
  color: var(--rk-text-secondary);
}

@media (width <= 520px) {
  .pre-topbar {
    padding: 0 16px;
  }

  .pre-who-name {
    display: none;
  }
}
</style>
