<template>
  <button
    class="rk-switch"
    :class="[`rk-switch-${size}`, { 'rk-switch-on': modelValue, 'rk-switch-loading': loading }]"
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :disabled="disabled || loading"
    @click="toggle"
  >
    <span class="rk-switch-thumb">
      <IconLoading v-if="loading" spin />
    </span>
  </button>
</template>

<script setup lang="ts">
import { IconLoading } from '../../icons';

defineOptions({ name: 'TUISwitch' });

const props = withDefaults(defineProps<{
  modelValue?: boolean;
  disabled?: boolean;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'h5';
}>(), {
  modelValue: false,
  size: 'md',
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'change': [value: boolean];
}>();

function toggle() {
  if (props.disabled || props.loading) return;
  const next = !props.modelValue;
  emit('update:modelValue', next);
  emit('change', next);
}
</script>

<style scoped lang="scss">
/* Sizing follows the design spec: the three sizes only swap four variables,
   so rows can override them for other scales (H5 rows run 44x26). */
.rk-switch {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  width: var(--rk-switch-w);
  height: var(--rk-switch-h);
  padding: 0;
  margin: 0;
  cursor: pointer;
  background: var(--rk-toggle-off);

  /* Switches always stay pill-shaped; the radius token must not leak in. */
  border: 0;
  border-radius: 999px;
  transition: background 0.2s;

  --rk-switch-w: 32px;
  --rk-switch-h: 18px;
  --rk-switch-knob: 16px;
  --rk-switch-move: 14px;

  /* Knob inset follows the track height so overridden sizes stay centered. */
  --rk-switch-inset: calc((var(--rk-switch-h) - var(--rk-switch-knob)) / 2);
}

.rk-switch:focus-visible {
  outline: 2px solid var(--rk-focus-ring);
  outline-offset: 2px;
}

.rk-switch:disabled {
  cursor: not-allowed;
  opacity: var(--rk-disabled-opacity);
}

.rk-switch-sm {
  --rk-switch-w: 24px;
  --rk-switch-h: 14px;
  --rk-switch-knob: 12px;
  --rk-switch-move: 10px;
}

.rk-switch-lg {
  --rk-switch-w: 40px;
  --rk-switch-h: 22px;
  --rk-switch-knob: 20px;
  --rk-switch-move: 18px;
}

/* H5 row scale, measured from the design's `.cap-row` / `.dev-row`. */
.rk-switch-h5 {
  --rk-switch-w: 44px;
  --rk-switch-h: 26px;
  --rk-switch-knob: 20px;
  --rk-switch-move: 18px;
}

.rk-switch-on {
  background: var(--rk-brand);
}

.rk-switch-thumb {
  position: absolute;
  top: var(--rk-switch-inset);
  left: var(--rk-switch-inset);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--rk-switch-knob);
  height: var(--rk-switch-knob);
  background: var(--rk-knob);
  border-radius: 50%;
  box-shadow: var(--rk-knob-shadow);

  /* Spec bounce curve; H5 falls back to plain ease below. */
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.rk-switch-on .rk-switch-thumb {
  transform: translateX(var(--rk-switch-move));
}

/* H5: shorter transitions, subtler knob shadow, no bounce. */
.rk-root.is-h5 .rk-switch {
  transition: background 0.18s ease;
}

.rk-root.is-h5 .rk-switch-thumb {
  box-shadow: var(--rk-knob-shadow-sm);
  transition: transform 0.18s ease;
}

/* Only the off state reacts to hover; the on track keeps the brand fill. */
.rk-switch:not(.rk-switch-on):hover:not(:disabled) {
  background: var(--rk-toggle-off-hover);
}
</style>
