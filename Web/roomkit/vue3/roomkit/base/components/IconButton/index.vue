<template>
  <button class="rk-icon-button" type="button">
    <slot />
  </button>
</template>

<script setup lang="ts">
defineOptions({ name: 'TUIIconButton' });
</script>

<style scoped lang="scss">
@use '../../styles/mixins' as mixins;

/* 22px square hit area; the slotted icon keeps its own size. */
.rk-icon-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  color: var(--rk-text-tertiary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition:
    background 0.15s,
    color 0.15s;
}

.rk-icon-button:hover {
  color: var(--rk-text-primary);
  background: var(--rk-option-hover);
}

.rk-icon-button:active {
  background: color-mix(in srgb, var(--rk-text-primary) 12%, transparent);
}

.rk-icon-button:focus-visible {
  @include mixins.focus-ring;
}
</style>
