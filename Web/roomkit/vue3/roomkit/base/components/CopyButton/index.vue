<template>
  <button
    class="rk-copy-button"
    :class="[`rk-copy-button-${size}`, `rk-copy-button-${tone}`, { 'is-copied': copied }]"
    type="button"
  >
    <!-- Distinct keys force a remount so the check SVG is not patched onto the copy SVG. -->
    <IconCheck v-if="copied" key="check" class="rk-copy-button-check" :size="iconSize" />
    <IconCopy v-else key="copy" :size="iconSize" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconCheck, IconCopy } from '../../icons';

defineOptions({ name: 'TUICopyButton' });

const props = withDefaults(defineProps<{
  /** Swaps the copy icon for a check while the caller holds the copied state. */
  copied?: boolean;
  /** sm: 20px PC rows. lg: 26px H5 touch targets. */
  size?: 'sm' | 'lg';
  /** neutral: muted until hovered. brand: always tinted, for H5 sheets. */
  tone?: 'neutral' | 'brand';
}>(), {
  size: 'sm',
  tone: 'neutral',
});

const iconSize = computed(() => (props.size === 'lg' ? 16 : 12));
</script>

<style scoped lang="scss">
@use '../../styles/mixins' as mixins;

.rk-copy-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--rk-radius-sm);
  transition:
    background 0.14s,
    color 0.14s,
    transform 0.1s;
}

.rk-copy-button-sm {
  width: 20px;
  height: 20px;
}

.rk-copy-button-lg {
  width: 26px;
  height: 26px;
}

.rk-copy-button-neutral {
  color: var(--rk-text-tertiary);
}

.rk-copy-button-neutral:hover {
  color: var(--rk-text-primary);
  background: var(--rk-bg-hover);
}

.rk-copy-button-brand {
  color: var(--rk-brand);
}

.rk-copy-button:active {
  transform: scale(0.88);
}

.rk-copy-button:focus-visible {
  @include mixins.focus-ring;
}

.rk-copy-button.is-copied,
.rk-copy-button.is-copied:hover {
  color: var(--rk-success);
  background: var(--rk-success-soft);
}

.rk-copy-button-check {
  animation: rk-copy-button-pop 0.26s cubic-bezier(0.22, 1.3, 0.36, 1);
}

@keyframes rk-copy-button-pop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rk-copy-button {
    transition: none;
  }

  .rk-copy-button:active {
    transform: none;
  }

  .rk-copy-button-check {
    animation: none;
  }
}
</style>
