<template>
  <div class="quality-monitor" :class="{ 'is-mobile': mobile }">
    <section>
      <div class="stats-heading">
        <IconNet />
        {{ t('QualityMonitor.Network') }}
        <span v-if="network.status" class="stats-status" :class="network.status.level">
          {{ t(STATUS_LABELS[network.status.level]) }}
        </span>
      </div>
      <div class="stats-grid">
        <div class="stats-tile">
          {{ t('Network.Latency') }}
          <div class="stats-value" :class="network.delayTone">
            {{ network.delay ?? '--' }}<small v-if="network.delay != null">ms</small>
          </div>
        </div>
        <div class="stats-tile">
          {{ t('Network.Loss') }}
          <div class="stats-value stats-loss">
            <span v-for="item in network.loss" :key="item.direction" :class="item.tone">
              <span :class="item.direction">{{ item.direction === 'up' ? '↑' : '↓' }}</span>{{ item.value == null ? '--' : item.value + '%' }}
            </span>
          </div>
        </div>
        <div v-for="item in network.usage" :key="item.label" class="stats-tile">
          {{ t(item.label) }}
          <div class="stats-value">
            {{ item.value ?? '--' }}<small v-if="item.value != null">kbps</small>
          </div>
        </div>
      </div>
    </section>
    <section>
      <div class="stats-heading">
        <IconMic />
        {{ t('Settings.TabAudio') }}
      </div>
      <div class="stats-grid stats-audio">
        <div v-for="item in audio" :key="item.label" class="stats-tile">
          {{ t(item.label) }}
          <div class="stats-value">
            <span :class="item.direction">{{ item.direction === 'up' ? '↑' : '↓' }}</span>{{ item.value ?? '--' }}<small v-if="item.value != null">kbps</small>
          </div>
        </div>
      </div>
    </section>
    <section v-for="(table, index) in tables" :key="table.title">
      <div class="stats-heading">
        <component :is="index === 0 ? IconCam : IconShare" />
        {{ t(table.title) }}
      </div>
      <table :aria-label="t(table.title)">
        <thead>
          <tr>
            <th />
            <th>{{ t('Settings.Resolution') }}</th>
            <th>{{ t('QualityMonitor.FrameRate') }}</th>
            <th>{{ t('QualityMonitor.Bitrate') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row.label">
            <td><span :class="row.direction">{{ row.direction === 'up' ? '↑' : '↓' }}</span>{{ t(row.label) }}</td>
            <td :class="{ muted: !row.resolution }">
              {{ row.resolution ?? '--' }}
            </td>
            <td :class="row.fps == null ? 'muted' : row.fpsTone">
              {{ row.fps == null ? '--' : `${row.fps} fps` }}
            </td>
            <td :class="{ muted: row.kbps == null }">
              {{ row.kbps == null ? '--' : `${row.kbps} kbps` }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup lang="ts">
import { IconCam, IconMic, IconNet, IconShare, t } from '../../../base';
import { useQualityMonitor } from '../../RoomInfo/useQualityMonitor';

defineProps<{ mobile?: boolean }>();

const STATUS_LABELS = {
  stability: 'QualityMonitor.StatusGood',
  fluctuation: 'QualityMonitor.StatusFair',
  lag: 'QualityMonitor.StatusWeak',
  disconnected: 'Network.Disconnected',
} as const;

const { network, audio, tables } = useQualityMonitor();
</script>

<style scoped lang="scss">
.quality-monitor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  container-type: inline-size;
  font-size: var(--rk-fs-sm);
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
  color: var(--rk-text-primary);
}

section {
  min-width: 0;
  overflow-x: auto;
}

.stats-heading {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 24px;
  margin-bottom: 10px;
  font-size: var(--rk-fs-md);
  font-weight: 600;
}

.stats-heading > .rk-icon {
  color: var(--rk-text-secondary);
}

.stats-status {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  margin-left: auto;
  font-size: var(--rk-fs-sm);
  line-height: 1;
  color: var(--rk-success);
  white-space: nowrap;
  background: color-mix(in srgb, currentcolor 14%, transparent);
  border-radius: var(--rk-radius-pill);
}

.stats-status::before {
  width: 6px;
  height: 6px;
  content: '';
  background: currentcolor;
  border-radius: 50%;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.stats-audio,
.is-mobile .stats-grid {
  grid-template-columns: repeat(2, 1fr);
}

.stats-tile {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  color: var(--rk-text-tertiary);
  white-space: nowrap;
  background: var(--rk-bg-inset);
  border-radius: var(--rk-radius-md);
}

.stats-value {
  font-size: var(--rk-fs-xl);
  font-weight: 600;
  line-height: 1.25;
  color: var(--rk-text-primary);
}

.stats-value small {
  margin-left: 2px;
  font-size: var(--rk-fs-sm);
  font-weight: 400;
  color: var(--rk-text-tertiary);
}

.stats-loss {
  display: flex;
  gap: 10px;
  font-size: var(--rk-fs-md);
  line-height: 1.6;
}

.up, .down {
  margin-right: 2px;
  font-weight: 600;
}

.up {
  color: var(--rk-brand);
}

.down {
  color: var(--rk-warning);
}

table {
  width: 100%;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: var(--rk-text-primary);
  white-space: nowrap;
  border-spacing: 0;
  border-collapse: separate;
  background: var(--rk-bg-inset);
  border-radius: var(--rk-radius-md);
}

th {
  padding: 10px 4px 4px;
  font-weight: 400;
  color: var(--rk-text-tertiary);
  text-align: center;
}

td {
  padding: 7px 4px;
  text-align: center;
}

@container (min-width: 370px) {
  .is-mobile th,
  .is-mobile td {
    padding-inline: 10px;
  }
}

th:first-child, td:first-child {
  padding-left: 14px;
  color: var(--rk-text-secondary);
  text-align: left;
}

.quality-monitor:not(.is-mobile) :is(th, td):first-child {
  width: 30%;
}

tbody tr:last-child td {
  padding-bottom: 12px;
}

.muted {
  color: var(--rk-text-tertiary);
}

.warn, .fluctuation {
  color: var(--rk-warning);
}

.bad, .lag, .disconnected {
  color: var(--rk-danger);
}

.quality-monitor.is-mobile {
  gap: 22px;
  line-height: 1.5;
}

.is-mobile .stats-heading {
  padding: 0 4px;
}

.is-mobile .stats-tile,
.is-mobile table {
  background: var(--rk-bg-surface);
}

.is-mobile :is(th, td):last-child {
  padding-right: 14px;
}

@container (490px < width <= 520px) {
  .stats-tile {
    padding-inline: 10px;
  }
}

@container (max-width: 490px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@container (max-width: 340px) {
  .stats-tile {
    padding-inline: 8px;
  }

  .stats-loss {
    gap: 4px;
    font-size: var(--rk-fs-sm);
  }

  table {
    font-size: var(--rk-fs-xs);
  }

  th, td {
    padding-inline: 2px;
  }

  th:first-child, td:first-child {
    padding-left: 6px;
  }

  .is-mobile :is(th, td):last-child {
    padding-right: 6px;
  }
}
</style>
