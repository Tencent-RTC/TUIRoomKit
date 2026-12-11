<template>
  <!-- An open menu already names the button, and the tip would cover its first row. -->
  <TUITooltip :content="label" :disabled="!showTooltip || menuOpen">
    <div
      ref="rootRef"
      class="toolbar-button"
      :class="{
        'toolbar-button-active': active,
        'toolbar-button-danger': danger,
        'toolbar-button-leave': leave,
        'toolbar-button-blocked': blocked,
        'toolbar-button-with-menu': hasMenu,
      }"
      :data-menu-open="menuOpen ? '1' : undefined"
      :data-caret-direction="caretDirection"
    >
      <button
        class="toolbar-button-main"
        type="button"
        :aria-label="label"
        :disabled="disabled || loading"
        v-bind="$attrs"
        @click="$emit('click')"
      >
        <span class="toolbar-button-icon">
          <slot name="icon">
            <component :is="icon" v-if="icon && typeof icon !== 'string'" :size="22" />
            <template v-else>{{ icon }}</template>
          </slot>
          <span
            v-if="notice"
            class="toolbar-button-fault-badge"
            aria-hidden="true"
          >!</span>
        </span>
      </button>

      <TUIPopover
        v-if="hasMenu"
        v-model:open="menuOpen"
        placement="top"
        :offset="12"
        :padded="false"
        :disabled="disabled"
      >
        <button
          class="toolbar-button-caret"
          type="button"
          :aria-label="menuLabel || label"
          :aria-expanded="menuOpen"
          :disabled="disabled"
        >
          <IconChevronUp :size="10" />
        </button>
        <template #content>
          <slot name="menu" :close="closeMenu" />
        </template>
      </TUIPopover>
      <!-- Positioned against the whole chip, so a corner badge never spills past it. -->
      <slot name="badge" />
    </div>
  </TUITooltip>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, useSlots } from 'vue';
import type { Component } from 'vue';
import { IconChevronUp, TUIPopover, TUITooltip } from '../../base';
import { OVERFLOW_ITEM_KEY } from '../OverflowToolbarPC/overflowItem';
import type { OverflowBehavior } from '../OverflowToolbarPC/overflowItem';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  label: string;
  icon?: string | Component;
  /**
   * What picking this control from the overflow more-menu does, once it has collapsed there.
   * Defaults to its own click; a control whose click opens a dropdown passes its real action.
   */
  overflowBehavior?: OverflowBehavior;
  /** Accessible name for the menu trigger, defaults to the button label */
  menuLabel?: string;
  active?: boolean;
  danger?: boolean;
  leave?: boolean;
  disabled?: boolean;
  /** Looks unavailable but still emits click, so the handler can explain why */
  blocked?: boolean;
  loading?: boolean;
  notice?: boolean;
  /**
   * The device-fault notice: a "!" round tag hung on the icon's top-right
   * corner. Sizing of the badge reads the `--rk-fault-badge*` custom
   * properties so scenes can scale it per chip.
   */
  showTooltip?: boolean;
  /**
   * Drops the caret and its popover while keeping the toggle. Overlays teleport to the
   * TUIOverlayHost of the opener document, so a host that renders this button in a second
   * document — the picture-in-picture mini window — would open the menu out of sight.
   */
  hideMenu?: boolean;
  /** Resting direction of the caret glyph; the menu-open state always points the opposite way. */
  caretDirection?: 'up' | 'down';
}>(), {
  icon: undefined,
  overflowBehavior: undefined,
  menuLabel: '',
  active: false,
  danger: false,
  leave: false,
  disabled: false,
  blocked: false,
  loading: false,
  notice: false,
  showTooltip: true,
  hideMenu: false,
  caretDirection: 'up',
});

const emit = defineEmits<{
  click: [];
}>();

const slots = useSlots();
const menuOpen = ref(false);
const hasMenu = computed(() => !!slots.menu && !props.hideMenu);
const rootRef = ref<HTMLElement | null>(null);

// Outside an overflow toolbar (H5, the mini window) there is nothing to register with.
const registerOverflowItem = inject(OVERFLOW_ITEM_KEY, null);
if (registerOverflowItem) {
  onBeforeUnmount(registerOverflowItem(() => (rootRef.value
    ? {
      el: rootRef.value,
      label: props.label,
      icon: typeof props.icon === 'string' ? undefined : props.icon,
      disabled: props.disabled || props.loading,
      behavior: props.overflowBehavior ?? { select: () => emit('click') },
    }
    : null)));
}

/** Handed to the menu slot so an item that navigates elsewhere can dismiss the popover */
function closeMenu() {
  menuOpen.value = false;
}
</script>

<style scoped lang="scss">
/* The chip is a frame around its controls, not a control itself: the padding lives on
   the button and the caret so the whole surface the hover paints is also clickable. */
.toolbar-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 40px;
  color: var(--rk-text-primary);
  background: color-mix(in srgb, var(--rk-text-primary) 6%, transparent);
  border-radius: var(--rk-radius-md);
  transition: background 0.15s;
}

.toolbar-button:hover {
  background: color-mix(in srgb, var(--rk-text-primary) 10%, transparent);
}

.toolbar-button-active {
  background: color-mix(in srgb, var(--rk-info) 14%, transparent);
}

/* Without a hover of its own the plain one wins on specificity and greys the tint out. */
.toolbar-button-active:hover {
  background: color-mix(in srgb, var(--rk-info) 22%, transparent);
}

.toolbar-button-danger {
  background: color-mix(in srgb, var(--rk-danger) 14%, transparent);
}

.toolbar-button-danger:hover {
  background: color-mix(in srgb, var(--rk-danger) 22%, transparent);
}

.toolbar-button-leave {
  height: 44px;
  color: var(--rk-on-accent);
  background: var(--rk-danger);
  border-radius: var(--rk-radius-pill);
}

.toolbar-button-leave:hover {
  background: var(--rk-danger);
  filter: brightness(0.94);
}

.toolbar-button-main {
  display: flex;
  align-items: center;
  align-self: stretch;
  justify-content: center;
  min-width: 48px;
  padding: 0 10px;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
}

/* Asymmetric padding keeps the icon optically centered next to the caret */
.toolbar-button-with-menu .toolbar-button-main {
  min-width: 36px;
  padding: 0 0 0 8px;
}

.toolbar-button-leave .toolbar-button-main {
  padding: 0 22px;
}

.toolbar-button-main:disabled,
.toolbar-button-blocked .toolbar-button-main {
  cursor: not-allowed;
  opacity: 0.55;
}

.toolbar-button-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  font-size: var(--rk-fs-md);
  font-weight: 600;
  line-height: 1;
}

.toolbar-button-active .toolbar-button-icon {
  color: var(--rk-info);
}

.toolbar-button-icon :deep(svg) {
  width: 22px;
  height: 22px;
}

/* The device-fault badge: a "!" round tag hung on the icon's top-right corner.
   Sizes read custom properties so a compact scene (education topbar) can scale
   it without re-styling. */
.toolbar-button-fault-badge {
  position: absolute;
  top: var(--rk-fault-badge-top, -4px);
  right: var(--rk-fault-badge-right, -6px);
  z-index: 2;
  display: grid;
  place-items: center;
  width: var(--rk-fault-badge, 14px);
  height: var(--rk-fault-badge, 14px);
  font-size: var(--rk-fault-badge-font, 9px);
  font-weight: 700;
  line-height: 1;
  color: #000;
  pointer-events: none;
  background: var(--rk-warning);
  border: 1.5px solid var(--rk-bg-surface);
  border-radius: 50%;
}

/* The popover wraps the caret in its own anchor, so the stretch has to start there
   for the caret to reach the full height of the chip. */
.toolbar-button-with-menu :deep(.rk-popover-anchor) {
  align-self: stretch;
}

.toolbar-button-caret {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 100%;
  padding: 0 4px 0 0;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  transition: color 0.12s;
}

.toolbar-button-caret:hover {
  color: var(--rk-text-primary);
}

.toolbar-button-caret:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

/* Rotate the glyph, not the padded hit target — otherwise the asymmetric padding
   makes the caret look like it pivots around a corner. */
.toolbar-button-caret :deep(svg) {
  width: 9px;
  height: 9px;
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: center;
}

.toolbar-button[data-menu-open='1'] .toolbar-button-caret {
  color: var(--rk-info);
}

.toolbar-button[data-menu-open='1'] .toolbar-button-caret :deep(svg) {
  transform: rotate(180deg);
}

/* Down variant rests pointing down and flips up while the menu is open */
.toolbar-button[data-caret-direction='down'] .toolbar-button-caret :deep(svg) {
  transform: rotate(180deg);
}

.toolbar-button[data-caret-direction='down'][data-menu-open='1'] .toolbar-button-caret :deep(svg) {
  transform: none;
}
</style>
