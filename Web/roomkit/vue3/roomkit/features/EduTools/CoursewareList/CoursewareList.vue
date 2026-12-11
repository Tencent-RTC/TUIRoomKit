<template>
  <TUIDialog
    :open="open"
    width="min(840px, calc(100vw - 40px))"
    :style="bareStyle"
    :confirm-text="''"
    :cancel-text="''"
    @update:open="onOpenChange"
  >
    <template #header>
      <div
        class="courseware-list-head"
        @dragover="onDragOver"
        @drop="onDrop"
      >
        <h2 class="courseware-list-title">
          {{ t('Education.Courseware.ListTitle') }}
        </h2>
        <TUIInput
          v-model="search"
          class="courseware-list-search"
          size="sm"
          :placeholder="t('Education.Courseware.Search')"
          clearable
        >
          <template #prefix>
            <IconSearch :size="13" />
          </template>
        </TUIInput>
        <TUIButton
          class="courseware-list-upload"
          variant="primary"
          size="sm"
          @click="fileInput?.click()"
        >
          <template #icon>
            <IconCoursewareUpload :size="14" />
          </template>
          {{ t('Education.Courseware.Upload') }}
        </TUIButton>
        <input
          ref="fileInput"
          class="courseware-list-file"
          type="file"
          multiple
          accept=".ppt,.pptx,.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg"
          @change="onFileInput"
        >
        <button
          class="courseware-list-close"
          type="button"
          @click="onOpenChange(false)"
        >
          <IconClose :size="12" />
        </button>
      </div>
    </template>

    <div
      class="courseware-list-body"
      :class="{ 'is-empty': !visibleRows.length }"
      @dragover="onDragOver"
      @drop="onDrop"
    >
      <template v-if="visibleRows.length">
        <div class="courseware-list-columns">
          <span>{{ t('Education.Courseware.ColName') }}</span>
          <span>{{ t('Education.Courseware.ColPages') }}</span>
          <span>{{ t('Education.Courseware.ColSize') }}</span>
          <span>{{ t('Education.Courseware.ColAction') }}</span>
        </div>
        <div
          v-for="row in visibleRows"
          :key="row.id"
          class="courseware-list-row"
          @click="onOpenCourseware(row)"
        >
          <span class="courseware-file-badge" :data-type="row.kind">{{ FILE_BADGE[row.kind] }}</span>
          <div class="courseware-list-name">
            <b :title="row.name">{{ row.name }}</b>
            <span v-if="row.local" class="courseware-list-local">{{ t('Education.Courseware.LocalTag') }}</span>
          </div>
          <span class="courseware-list-cell">{{ row.pageLabel || '-' }}</span>
          <span class="courseware-list-cell">{{ row.sizeLabel || '-' }}</span>
          <button class="courseware-list-open" type="button" @click.stop="onOpenCourseware(row)">
            {{ t('Education.Courseware.Open') }}
          </button>
        </div>
      </template>
      <div v-else class="courseware-list-empty">
        <IconCoursewareEmpty class="courseware-list-empty-art" />
        <span>{{ t(search ? 'Education.Courseware.NoMatch' : 'Education.Courseware.Empty') }}</span>
      </div>
    </div>
  </TUIDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CSSProperties } from 'vue';
import {
  IconClose,
  IconCoursewareEmpty,
  IconCoursewareUpload,
  IconSearch,
  TUIButton,
  TUIDialog,
  TUIInput,
  t,
} from '../../../base';
import type { CoursewareKind, CoursewareRow } from './useCoursewareList';

const props = defineProps<{
  open: boolean;
  rows: CoursewareRow[];
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
  'open-courseware': [row: CoursewareRow];
  'upload': [files: File[]];
}>();

const FILE_BADGE: Record<CoursewareKind, string> = {
  ppt: 'PPT',
  pdf: 'PDF',
  img: 'IMG',
  file: 'FILE',
};

const fileInput = ref<HTMLInputElement | null>(null);

const bareStyle: CSSProperties = {
  '--rk-dialog-padding': '0',
  '--rk-dialog-header-gap': '0',
  '--rk-dialog-footer-gap': '0',
};

const search = ref('');
const visibleRows = computed(() => {
  const query = search.value.trim().toLowerCase();
  return query ? props.rows.filter(row => row.name.toLowerCase().includes(query)) : props.rows;
});

function onOpenChange(open: boolean): void {
  emit('update:open', open);
}

function onOpenCourseware(row: CoursewareRow): void {
  onOpenChange(false);
  emit('open-courseware', row);
}

function giveFiles(list: FileList | null | undefined): void {
  const files = [...(list ?? [])];
  if (files.length) {
    emit('upload', files);
  }
}

function onFileInput(): void {
  giveFiles(fileInput.value?.files);
  if (fileInput.value) {
    fileInput.value.value = '';
  }
}

function onDragOver(event: DragEvent): void {
  if (![...(event.dataTransfer?.types ?? [])].includes('Files')) {
    return;
  }
  event.preventDefault();
}

function onDrop(event: DragEvent): void {
  event.preventDefault();
  giveFiles(event.dataTransfer?.files);
}
</script>

<style scoped lang="scss">
@use './mixin' as *;
@include courseware-file-badge;

.courseware-list-head {
  display: flex;
  flex: 1 1 auto;
  gap: 10px;
  align-items: center;
  height: 72px;
  padding: 0 16px 0 20px;
}

.courseware-list-title {
  margin: 0;
  overflow: hidden;
  font-size: 15px;
  font-weight: 500;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.courseware-list-search.rk-input {
  width: 200px;
  height: 32px;
  min-height: 32px;
  margin-left: auto;
  font-size: var(--rk-fs-sm);
  line-height: 1;
  background: var(--rk-bg-hover);
  border-color: transparent;
}

.courseware-list-upload.rk-btn {
  flex: none;
  height: 32px;
  padding: 0 12px;
  font-weight: 500;
}

.courseware-list-file {
  display: none;
}

.courseware-list-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 7px;
}

.courseware-list-close:hover {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
}

.courseware-list-body {
  --courseware-list-cols: 28px minmax(0, 1fr) auto auto auto;

  display: grid;
  grid-template-columns: var(--courseware-list-cols);
  column-gap: 24px;
  align-content: start;
  height: min(520px, calc(100vh - 220px));
  padding: 0 12px 12px;
  overflow: auto;
}

.courseware-list-body.is-empty {
  display: flex;
  flex-direction: column;
}

.courseware-list-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  justify-content: center;
  padding: 24px 0 40px;
  font-size: 13px;
  line-height: 20px;
  color: var(--rk-text-tertiary);
  text-align: center;
}

.courseware-list-empty-art {
  display: block;
  flex: none;
  width: 120px;
  height: 96px;
}

.courseware-list-columns,
.courseware-list-row {
  position: relative;
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  align-items: center;
  padding: 0 16px;
}

.courseware-list-columns {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 40px;
  font-size: 12px;
  color: var(--rk-text-tertiary);
  white-space: nowrap;
  background: var(--rk-bg-surface);
}

.courseware-list-columns::after {
  position: absolute;
  right: 16px;
  bottom: 0;
  left: 16px;
  height: 1px;
  content: '';
  background: var(--rk-border);
}

.courseware-list-columns > :first-child {
  grid-column: span 2;
}

.courseware-list-columns > :last-child {
  grid-column: 5 / -1;
  padding-inline-start: 15px;
}

.courseware-list-row {
  min-height: 60px;
  cursor: pointer;
  border-radius: 8px;
}

.courseware-list-row + .courseware-list-row::before {
  position: absolute;
  top: 0;
  right: 16px;
  left: 16px;
  height: 1px;
  content: '';
  background: var(--rk-border);
}

.courseware-list-row:hover {
  background: var(--rk-bg-hover);
}

.courseware-list-row:hover::before,
.courseware-list-row:hover + .courseware-list-row::before {
  display: none;
}

.courseware-list-name {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.courseware-list-name b {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  line-height: 22px;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.courseware-list-local {
  display: inline-flex;
  flex: none;
  align-items: center;
  height: 20px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  color: var(--rk-text-secondary);
  background: var(--rk-bg-hover);
  border-radius: 4px;
}

.courseware-list-cell {
  font-size: 13px;
  color: var(--rk-text-tertiary);
  white-space: nowrap;
}

.courseware-list-open {
  display: inline-flex;
  flex: none;
  align-items: center;
  height: 32px;
  padding: 0 15px;
  font-size: 13px;
  font-weight: 500;
  color: var(--rk-brand);
  cursor: pointer;
  background: color-mix(in srgb, var(--rk-brand) 14%, transparent);
  border: 0;
  border-radius: 6px;
}

.courseware-list-open:hover {
  background: color-mix(in srgb, var(--rk-brand) 24%, transparent);
}

</style>
