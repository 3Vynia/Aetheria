<script setup lang="ts">
/* A tube of light, as PrimeVue's ProgressBar (value 0–100) */
withDefaults(defineProps<{ value?: number }>(), { value: 0 })
</script>

<template>
  <div class="p-progressbar p-component" role="progressbar" :aria-valuenow="value" aria-valuemin="0" aria-valuemax="100">
    <div class="p-progressbar-value" :style="{ width: Math.max(0, Math.min(100, value)) + '%' }" />
  </div>
</template>
