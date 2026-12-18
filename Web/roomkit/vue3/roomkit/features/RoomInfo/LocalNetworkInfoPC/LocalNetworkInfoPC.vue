<template>
  <TopbarButton
    v-if="displayStatus"
    :class="`local-network-btn-${displayStatus.level}`"
    unstyled
  >
    <NetworkSignalBars :level="displayStatus.level" />

    <template #dropdown="{ close }">
      <div class="local-network-panel">
        <header class="local-network-panel-head">
          <span class="local-network-panel-title">{{ t(displayStatus.label) }}</span>
          <TUIIconButton class="local-network-panel-close" :aria-label="t('Network.Close')" @click="close">
            <IconClose :size="12" />
          </TUIIconButton>
        </header>
        <NetworkMetricList :network="networkStatus" />
      </div>
    </template>
  </TopbarButton>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconClose, TUIIconButton, t } from '../../../base';
import TopbarButton from '../../../layouts/TopbarButton.vue';
import NetworkMetricList from './NetworkMetricList.vue';
import NetworkSignalBars from './NetworkSignalBars.vue';
import { STABLE_NETWORK_STATUS, useLocalNetworkStatus } from '../useQualityMonitor';

const props = withDefaults(defineProps<{
  /**
   * H5 landscape keeps the bars before the engine reports a quality.
   * PC leaves the chip out until a report arrives.
   */
  showWhenUnknown?: boolean;
}>(), {
  showWhenUnknown: false,
});

const networkStatus = useLocalNetworkStatus();

/** Unknown has nothing to report, so the PC chip stays out of the topbar until stats arrive */
const displayStatus = computed(() =>
  networkStatus.value.status ?? (props.showWhenUnknown ? STABLE_NETWORK_STATUS : null),
);
</script>

<style scoped lang="scss">
.local-network-panel {
  display: flex;
  flex-direction: column;
  min-width: 224px;
  background: var(--rk-bg-surface);
  border: 1px solid var(--rk-border);
  border-radius: var(--rk-radius-md);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.14), 0 2px 8px color-mix(in srgb, var(--rk-text-primary) 8%, transparent);
}

/* Dark rides the deeper double shadow the design sets for dark themes. */
.rk-root[data-rk-theme='dark'] .local-network-panel {
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.32), 0 2px 10px rgba(0, 0, 0, 0.18);
}

.local-network-panel-head {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
  align-items: flex-start;
  padding: 10px 10px 0;
}

.local-network-panel-title {
  flex: 1;
  min-width: 0;
  font-size: var(--rk-fs-sm);
  font-weight: 600;
  line-height: 18px;
  color: var(--rk-text-primary);
}

.local-network-panel-close {
  margin: -1px -6px 0 0;
  border-radius: 8px;
}
</style>

<style lang="scss">
/* The chip element lives inside TopbarButton, so scoped rules cannot reach it.
   Weak and lost connections keep an 8% danger plate on the chip while it is not
   hovered — lost also drops the plate while the panel is open (design
   LocalNetworkInfo [level="weak"/"off"] .rk-net-chip rules). */
.topbar-button.local-network-btn-lag:not(:hover),
.topbar-button.local-network-btn-disconnected:not(:hover, .topbar-button-active) {
  background: color-mix(in srgb, var(--rk-danger) 8%, transparent);
}
</style>
