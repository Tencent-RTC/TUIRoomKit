<template>
  <button
    class="switch-camera"
    :class="{ 'is-pending': isFlipping }"
    type="button"
    :disabled="isFlipping"
    :aria-label="t('Device.FlipCamera')"
    @click="flipCamera"
  >
    <IconFlipCamera :size="20" />
  </button>
</template>

<script setup lang="ts">
import { IconFlipCamera, t } from '../../../base';
import { useFlipCamera } from '../useFlipCamera';

const { isFlipping, flipCamera } = useFlipCamera();
</script>

<style scoped lang="scss">
.switch-camera {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--rk-text-primary);
  cursor: pointer;
  background: transparent;
  border: 0;
}

.switch-camera.is-pending {
  cursor: default;
  opacity: 0.45;
}

.switch-camera :deep(svg) {
  width: 20px;
  height: 20px;
}
</style>
