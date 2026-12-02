<script setup lang="ts">
/* A label, as PrimeVue's Tag (value, severity) */
withDefaults(defineProps<{ value?: string, severity?: string }>(), { value: '', severity: '' })
</script>

<template>
  <span class="p-tag p-component" :class="severity ? 'p-tag-' + severity : ''"><slot>{{ value }}</slot></span>
</template>
