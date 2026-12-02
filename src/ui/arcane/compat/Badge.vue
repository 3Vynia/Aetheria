<script setup lang="ts">
/* A small count in a gem, as PrimeVue's Badge (value, severity, size) */
withDefaults(defineProps<{ value?: string | number, severity?: string, size?: string }>(), { value: '', severity: '', size: '' })
</script>

<template>
  <span class="p-badge p-component" :class="[severity ? 'p-badge-' + severity : '', size === 'small' ? 'p-badge-sm' : '']">{{ value }}</span>
</template>
