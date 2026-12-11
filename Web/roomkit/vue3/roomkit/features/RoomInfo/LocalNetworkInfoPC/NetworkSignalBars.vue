<template>
  <span class="network-signal-bars" :class="`network-signal-bars-${level}`">
    <i /><i /><i />
  </span>
</template>

<script setup lang="ts">
defineProps<{ level: string }>();
</script>

<style scoped lang="scss">
/* Bars bottom-align so they step up. */
.network-signal-bars {
  display: inline-flex;
  gap: 2px;
  align-items: flex-end;
  height: 12px;
}

.network-signal-bars i {
  display: block;
  width: 3px;
  background: currentcolor;
  border-radius: 1px;
  transition: opacity 0.2s;
}

/* A dropped connection reads red with all bars nearly out (design [level="off"]). */
.network-signal-bars-disconnected i {
  opacity: 0.18;
}

.network-signal-bars i:nth-child(1) {
  height: 4px;
}

.network-signal-bars i:nth-child(2) {
  height: 8px;
}

.network-signal-bars i:nth-child(3) {
  height: 12px;
}

.network-signal-bars-stability {
  color: var(--rk-success);
}

.network-signal-bars-fluctuation {
  color: var(--rk-warning);
}

.network-signal-bars-lag {
  color: var(--rk-danger);
}

.network-signal-bars-disconnected {
  color: var(--rk-danger);
}

/* Lit bars stand for the signal level; the rest stay visible but dim. */
.network-signal-bars-fluctuation i:nth-child(3),
.network-signal-bars-lag i:nth-child(2),
.network-signal-bars-lag i:nth-child(3) {
  opacity: 0.28;
}
</style>
