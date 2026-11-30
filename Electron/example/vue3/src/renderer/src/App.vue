<template>
  <router-view />
</template>

<script setup lang="ts">
import { useLoginInvalidation } from './useLoginInvalidation';

useLoginInvalidation();
</script>

<style>
html,
body,
#app {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'PingFang SC', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif;
}

* {
  box-sizing: border-box;
}
</style>
