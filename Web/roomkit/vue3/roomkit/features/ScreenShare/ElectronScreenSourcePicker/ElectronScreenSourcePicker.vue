<template>
  <TUIDialog
    :open="open"
    :title="t('ScreenShare.PickerTitle')"
    width="720px"
    @update:open="onOpenChange"
  >
    <div class="electron-screen-source-picker">
      <TUILoading v-if="isLoading" class="electron-screen-source-picker-loading" />
      <div v-else-if="loadFailed" class="electron-screen-source-picker-status">
        <span>{{ t('ScreenShare.PickerLoadFailed') }}</span>
        <TUIButton size="sm" @click="load">
          {{ t('ScreenShare.PickerRetry') }}
        </TUIButton>
      </div>
      <div v-else-if="sources.length === 0" class="electron-screen-source-picker-status">
        <span>{{ permission === 'denied'
          ? t('ScreenShare.PickerPermissionHint')
          : t('ScreenShare.PickerEmpty') }}</span>
        <TUIButton
          v-if="permission === 'denied'"
          size="sm"
          @click="openPermissionSettings"
        >
          {{ t('ScreenShare.PickerOpenSettings') }}
        </TUIButton>
      </div>
      <template v-else>
        <div class="electron-screen-source-picker-primary" role="listbox">
          <button
            v-for="(source, index) in screens"
            :key="source.id"
            type="button"
            class="electron-screen-source-picker-pcard"
            role="option"
            :aria-selected="source.id === selectedId"
            @click="selectedId = source.id === selectedId ? null : source.id"
          >
            <span class="electron-screen-source-picker-pthumb">
              <!-- An empty capture serializes to '', which Chromium paints as a broken-image glyph. -->
              <img v-if="source.thumbnail" class="electron-screen-source-picker-img" :src="source.thumbnail" alt="" loading="lazy">
            </span>
            <span
              v-if="source.id === selectedId"
              class="electron-screen-source-picker-check"
            >
              <IconCheckSm :size="12" />
            </span>
            <span class="electron-screen-source-picker-pname">
              {{ t('ScreenShare.PickerDesktopIndex', { index: index + 1 }) }}
            </span>
          </button>
        </div>
        <div v-if="hasAppBar" class="electron-screen-source-picker-approw">
          <button
            type="button"
            class="electron-screen-source-picker-appall"
            :class="{ 'is-active': activeAppIcon === null }"
            :aria-pressed="activeAppIcon === null"
            @click="activeAppIcon = null"
          >
            {{ t('ScreenShare.PickerAll') }}
          </button>
          <button
            v-for="group in appGroups"
            :key="group.appIcon"
            type="button"
            class="electron-screen-source-picker-appico"
            :class="{ 'is-active': activeAppIcon === group.appIcon }"
            :aria-pressed="activeAppIcon === group.appIcon"
            @click="activeAppIcon = group.appIcon"
          >
            <img :src="group.appIcon" alt="">
          </button>
        </div>
        <div
          v-if="visibleWindows.length > 0"
          class="electron-screen-source-picker-grid"
          role="listbox"
        >
          <button
            v-for="source in visibleWindows"
            :key="source.id"
            type="button"
            class="electron-screen-source-picker-item"
            role="option"
            :aria-selected="source.id === selectedId"
            @click="selectedId = source.id === selectedId ? null : source.id"
          >
            <span class="electron-screen-source-picker-thumb">
              <!-- An empty capture serializes to '', which Chromium paints as a broken-image glyph. -->
              <img v-if="source.thumbnail" class="electron-screen-source-picker-img" :src="source.thumbnail" alt="" loading="lazy">
              <img
                v-if="source.appIcon"
                class="electron-screen-source-picker-appicon"
                :src="source.appIcon"
                alt=""
              >
              <span
                v-if="source.id === selectedId"
                class="electron-screen-source-picker-check"
              >
                <IconCheckSm :size="12" />
              </span>
            </span>
            <span class="electron-screen-source-picker-name" :title="source.name">
              {{ source.name }}
            </span>
          </button>
        </div>
      </template>
    </div>
    <template #footer>
      <div class="electron-screen-source-picker-foot">
        <TUICheckbox v-model="shareSystemAudio">
          {{ t('ScreenShare.PickerShareAudio') }}
        </TUICheckbox>
        <span class="electron-screen-source-picker-actions">
          <TUIButton @click="onOpenChange(false)">
            {{ t('ScreenShare.Cancel') }}
          </TUIButton>
          <TUIButton
            variant="primary"
            :disabled="!selectedSource"
            @click="onConfirm"
          >
            {{ t('ScreenShare.PickerShare') }}
          </TUIButton>
        </span>
      </div>
    </template>
  </TUIDialog>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import {
  TUICheckbox,
  TUIDialog,
  TUIButton,
  TUILoading,
  t,
} from '../../../base';
import { IconCheckSm } from '../../../base/icons';
import { getScreenSourceProvider } from '../../../core/screenSourceProvider';
import type { ScreenPermissionStatus, ScreenSource } from '../../../core/types';
import { shareSystemAudio } from '../useScreenShare';

const props = defineProps<{
  /** Dialog open state, `v-model:open`. */
  open: boolean;
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
  /** The user confirmed one source; `shareSystemAudio` has already been written back. */
  'confirm': [source: ScreenSource];
}>();

/** One app's windows in the picker, held together by the app icon they share. */
interface ScreenSourceAppGroup {
  /** Data URL of the app icon; it is also the identity of the group. */
  appIcon: string;
  sources: ScreenSource[];
}

/**
 * View state of the source picker. Sources load each time the picker opens so the
 * list reflects windows born or closed since; a provider is guaranteed because the
 * picker only ever opens after a share control found one registered.
 */
const sources = shallowRef<ScreenSource[]>([]);
const isLoading = ref(false);
const loadFailed = ref(false);
const permission = ref<ScreenPermissionStatus>('granted');
const selectedId = ref<string | null>(null);
/** The icon of the app whose windows show, or null for "all". */
const activeAppIcon = ref<string | null>(null);

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    void load();
  } else {
    // A stale selection must not survive into the next open.
    selectedId.value = null;
    activeAppIcon.value = null;
  }
});

/** Loads the source list; also the retry button's action. */
async function load() {
  const provider = getScreenSourceProvider();
  if (!provider) {
    return;
  }
  isLoading.value = true;
  loadFailed.value = false;
  try {
    const [list, status] = await Promise.all([
      provider.getSources(),
      provider.getPermissionStatus?.() ?? Promise.resolve<ScreenPermissionStatus>('granted'),
    ]);
    sources.value = list;
    permission.value = status;
    selectedId.value = list.find(source => source.kind === 'screen')?.id ?? null;
  } catch (error) {
    console.error('[ElectronScreenSourcePicker] Failed to load share sources:', error);
    sources.value = [];
    loadFailed.value = true;
  } finally {
    isLoading.value = false;
  }
}

async function openPermissionSettings() {
  try {
    await getScreenSourceProvider()?.openPermissionSettings?.();
  } catch (error) {
    console.warn('[ElectronScreenSourcePicker] Failed to open permission settings:', error);
  }
}

const screens = computed(() => sources.value.filter(source => source.kind === 'screen'));

/* The app icon is the only handle desktopCapturer gives on the owning app, and the
   icons of one app match byte for byte within a single enumeration, so equality
   groups the windows. Icon-less windows stay loose: they only appear under "all". */
const windows = computed(() => sources.value.filter(source => source.kind === 'window'));
const appGroups = computed<ScreenSourceAppGroup[]>(() => {
  const groups: ScreenSourceAppGroup[] = [];
  const byIcon = new Map<string, ScreenSourceAppGroup>();
  for (const source of windows.value) {
    if (source.appIcon) {
      let group = byIcon.get(source.appIcon);
      if (!group) {
        group = { appIcon: source.appIcon, sources: [] };
        byIcon.set(source.appIcon, group);
        groups.push(group);
      }
      group.sources.push(source);
    }
  }
  return groups;
});

/** The app bar shows whenever windows exist; with no icon data it holds only "all". */
const hasAppBar = computed(() => windows.value.length > 0);

const visibleWindows = computed(() =>
  activeAppIcon.value === null
    ? windows.value
    : windows.value.filter(source => source.appIcon === activeAppIcon.value));

const selectedSource = computed(() =>
  sources.value.find(source => source.id === selectedId.value) ?? null);

function onOpenChange(nextOpen: boolean) {
  emit('update:open', nextOpen);
}

function onConfirm() {
  if (!selectedSource.value) {
    return;
  }
  emit('confirm', selectedSource.value);
  emit('update:open', false);
}
</script>

<style scoped lang="scss">
.electron-screen-source-picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 520px;
}

.electron-screen-source-picker-loading,
.electron-screen-source-picker-status {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  justify-content: center;
  font-size: var(--rk-fs-md);
  color: var(--rk-text-tertiary);
  text-align: center;
}

/* Primary row: desktops as wide cards. */
.electron-screen-source-picker-primary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.electron-screen-source-picker-pcard,
.electron-screen-source-picker-thumb {
  border: 2px solid var(--rk-border);
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}

.electron-screen-source-picker-pcard {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  background: var(--rk-bg-surface);
  border-radius: var(--rk-radius-lg);
}

.electron-screen-source-picker-pthumb,
.electron-screen-source-picker-thumb {
  display: block;
  flex: none;
  width: 100%;
  overflow: hidden;
  background: var(--rk-bg-muted);
}

.electron-screen-source-picker-pthumb {
  aspect-ratio: 16 / 9;
}

.electron-screen-source-picker-thumb {
  position: relative;
  height: 112px;
  border-radius: var(--rk-radius-lg);
}

.electron-screen-source-picker-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Selected check badge shared by desktop cards and window tiles. */
.electron-screen-source-picker-check {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  color: var(--rk-on-accent);
  background: var(--rk-brand);
  border-radius: 50%;
  box-shadow: var(--rk-shadow-pop);
}

.electron-screen-source-picker-pcard:hover,
.electron-screen-source-picker-item:hover .electron-screen-source-picker-thumb {
  border-color: var(--rk-border-strong);
  transform: translateY(-1px);
}

.electron-screen-source-picker-pcard[aria-selected='true'],
.electron-screen-source-picker-item[aria-selected='true'] .electron-screen-source-picker-thumb {
  border-color: var(--rk-brand);
  box-shadow: 0 0 0 3px var(--rk-brand-soft);
}

/* App filter bar. */
.electron-screen-source-picker-approw {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  background: var(--rk-bg-hover);
  border-radius: var(--rk-radius-lg);
}

.electron-screen-source-picker-appall {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  font-family: inherit;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--rk-radius-pill);

  &.is-active {
    color: var(--rk-on-accent);
    background: var(--rk-brand);
  }
}

.electron-screen-source-picker-appico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--rk-radius-sm);
  box-shadow: 0 0 0 1.5px transparent;
  transition: box-shadow 0.12s, transform 0.12s;

  img {
    display: block;
    width: 100%;
    height: 100%;
  }

  &:hover {
    transform: translateY(-1px);
  }

  &.is-active {
    box-shadow: 0 0 0 1.5px var(--rk-brand), 0 0 0 3.5px var(--rk-brand-soft);
  }
}

/* Window grid; runs only in electron's Chromium, where standard scrollbar properties apply. */
.electron-screen-source-picker-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  height: 248px;
  padding-right: 8px;
  overflow: hidden auto;
  overscroll-behavior: contain;
  scrollbar-color: var(--rk-border-strong) transparent;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.electron-screen-source-picker-item {
  display: flex;
  flex-direction: column;

  /* Electron 33's UA stylesheet defaults buttons to align-items: flex-start, and the kit
     reset's `all: revert` restores that; without stretch the name box sheds tile width. */
  align-items: stretch;
  min-width: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: none;
  border: 0;
}

.electron-screen-source-picker-appicon {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  overflow: hidden;
  background: var(--rk-bg-surface);
  border-radius: var(--rk-radius-sm);
  box-shadow: var(--rk-shadow-pop);
}

/* Tile captions; the desktop variant sits inside its card, the window one below its image. */
.electron-screen-source-picker-pname,
.electron-screen-source-picker-name {
  display: block;
  flex: none;
  overflow: hidden;
  font-size: var(--rk-fs-sm);
  color: var(--rk-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.electron-screen-source-picker-pname {
  height: 32px;
  padding: 0 10px;
  line-height: 32px;
}

.electron-screen-source-picker-name {
  height: 28px;
  margin-top: 8px;
  line-height: 28px;
}

.electron-screen-source-picker-item:hover .electron-screen-source-picker-name {
  color: var(--rk-text-primary);
}

.electron-screen-source-picker-pcard[aria-selected='true'] .electron-screen-source-picker-pname,
.electron-screen-source-picker-item[aria-selected='true'] .electron-screen-source-picker-name {
  font-weight: 600;
  color: var(--rk-text-primary);
}

/* Footer: audio option left, actions right. */
.electron-screen-source-picker-foot {
  display: flex;
  flex: 1 1 auto;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px solid var(--rk-border);
}

.electron-screen-source-picker-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: auto;
}
</style>
