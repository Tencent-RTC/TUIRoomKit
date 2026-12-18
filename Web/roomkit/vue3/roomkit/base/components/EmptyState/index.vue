<template>
  <div class="rk-empty-state" :class="{ 'is-compact': compact }" role="status">
    <component :is="art" class="rk-empty-state-art" />
    <div class="rk-empty-state-title">
      {{ title }}
    </div>
    <div v-if="$slots.desc" class="rk-empty-state-desc">
      <slot name="desc" />
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconContactsEmpty, IconNoResultEmpty, IconPickedEmpty, IconTranscriptListEmpty } from '../../icons';

export type EmptyStateKind = 'search' | 'contacts' | 'picked' | 'transcript';

defineOptions({ name: 'TUIEmptyState' });

const props = withDefaults(defineProps<{
  kind?: EmptyStateKind;
  title: string;
  /** Small art and text for dropdown menus. */
  compact?: boolean;
}>(), {
  kind: 'search',
  compact: false,
});

const ART = {
  search: IconNoResultEmpty,
  contacts: IconContactsEmpty,
  picked: IconPickedEmpty,
  transcript: IconTranscriptListEmpty,
};

const art = computed(() => ART[props.kind]);
</script>

<style scoped lang="scss">
.rk-empty-state {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  align-self: stretch;
  justify-content: center;
  min-height: 180px;
  padding: 24px 16px;
  text-align: center;
}

.rk-empty-state-art {
  flex: none;
  width: 120px;
  height: 96px;
}

.rk-empty-state-title {
  font-size: var(--rk-fs-md);
  line-height: calc(var(--rk-fs-md) + 6px);
  color: var(--rk-text-secondary);
}

.rk-empty-state-desc {
  max-width: 260px;
  margin-top: -4px;
  font-size: var(--rk-fs-sm);
  line-height: calc(var(--rk-fs-sm) + 6px);
  color: var(--rk-text-tertiary);
  overflow-wrap: anywhere;
}

.rk-empty-state-desc :slotted(mark) {
  color: var(--rk-brand);
  background: none;
}

.rk-empty-state.is-compact {
  flex: none;
  gap: 6px;
  min-height: 0;
  padding: 14px 12px;
}

.rk-empty-state.is-compact .rk-empty-state-art {
  width: 80px;
  height: 64px;
}

.rk-empty-state.is-compact .rk-empty-state-title {
  font-size: var(--rk-fs-sm);
  line-height: calc(var(--rk-fs-sm) + 6px);
  color: var(--rk-text-tertiary);
}

.is-h5 .rk-empty-state .rk-empty-state-title {
  font-size: calc(var(--rk-fs-md) + 1px);
  line-height: calc(var(--rk-fs-md) + 7px);
}
</style>
