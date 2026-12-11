<template>
  <div class="network-metric-list" :class="{ 'is-large': large }">
    <div
      v-for="metric in metrics"
      :key="metric.id"
      class="network-metric"
      :class="metric.tone ? `is-${metric.tone}` : undefined"
    >
      <span class="network-metric-label">
        {{ t(metric.label) }}
        <IconArrowRight
          v-if="metric.direction"
          :size="14"
          class="network-metric-arrow"
          :class="`network-metric-arrow-${metric.direction}`"
        />
      </span>
      <span class="network-metric-value">
        {{ metric.value }}<span class="network-metric-unit">{{ metric.unit }}</span>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDeviceState } from 'tuikit-atomicx-vue3/room';
import { IconArrowRight, t } from '../../../base';

defineProps<{
  /** H5 portrait sheet: larger type, the popup owns the side padding. */
  large?: boolean;
}>();

const { networkInfo } = useDeviceState();

/**
 * Both loss figures share the one label the previous RoomKit used; the arrow tells the
 * direction apart, the way it did there.
 */
const metrics = computed(() => [
  {
    id: 'delay',
    label: 'Network.Latency',
    value: networkInfo.value?.delay ?? 0,
    unit: 'ms',
    direction: null,
    tone: metricTone('latency', networkInfo.value?.delay ?? 0),
  },
  {
    id: 'up',
    label: 'Network.PacketLoss',
    value: networkInfo.value?.upLoss ?? 0,
    unit: '%',
    direction: 'up',
    tone: metricTone('loss', networkInfo.value?.upLoss ?? 0),
  },
  {
    id: 'down',
    label: 'Network.PacketLoss',
    value: networkInfo.value?.downLoss ?? 0,
    unit: '%',
    direction: 'down',
    tone: metricTone('loss', networkInfo.value?.downLoss ?? 0),
  },
]);

function metricTone(kind: 'latency' | 'loss', value: number): 'warn' | 'bad' | '' {
  if (kind === 'latency') {
    if (value >= 200) return 'bad';
    if (value >= 100) return 'warn';
  } else {
    if (value >= 8) return 'bad';
    if (value >= 2) return 'warn';
  }
  return '';
}
</script>

<style scoped lang="scss">
.network-metric-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 10px 10px 12px;

  --network-metric-tile: color-mix(in srgb, var(--rk-brand) 1.6%, #f8f7f9);
}

.rk-root[data-rk-theme='dark'] .network-metric-list {
  --network-metric-tile: color-mix(in srgb, var(--rk-brand) 4%, var(--rk-bg-page));
}

.network-metric {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 5px 7px;
  background: var(--network-metric-tile);
  border-radius: 8px;
}

.network-metric-label {
  display: inline-flex;
  gap: 2px;
  align-items: center;
  font-size: var(--rk-fs-xs);
  line-height: 13px;
  color: var(--rk-text-tertiary);
}

.network-metric-arrow {
  flex-shrink: 0;
}

.network-metric-arrow-up {
  color: var(--rk-blue-500);
  transform: rotate(-90deg);
}

.network-metric-arrow-down {
  color: var(--rk-orange-500);
  transform: rotate(90deg);
}

.network-metric-value {
  margin-top: auto;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 16px;
  color: var(--rk-text-primary);
}

.network-metric-unit {
  margin-left: 2px;
  font-size: var(--rk-fs-xs);
  font-weight: 500;
  color: var(--rk-text-secondary);
}

.network-metric-list.is-large {
  padding: 0 0 20px;
}

.is-large .network-metric {
  padding: 10px 8px;
  background: var(--rk-bg-hover);
}

.is-large .network-metric-label {
  font-size: var(--rk-fs-sm);
  line-height: 14px;
}

.is-large .network-metric-value {
  font-size: var(--rk-fs-md);
  line-height: 18px;
}

.is-large .network-metric-unit {
  font-size: var(--rk-fs-sm);
}

.network-metric.is-warn .network-metric-value {
  color: var(--rk-warning);
}

.network-metric.is-bad .network-metric-value {
  color: var(--rk-danger);
}
</style>
