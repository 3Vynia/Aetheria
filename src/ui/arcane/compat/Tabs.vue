<script setup lang="ts">
import { provide, computed } from 'vue'
import { TABS } from './tabs'

/* Tabs with panels, as PrimeVue's Tabs (v-model:value) with TabList, Tab, TabPanels and TabPanel inside */
const value = defineModel<string | number>('value')
provide(TABS, { value: computed(() => value.value), set: v => { value.value = v } })
</script>

<template>
  <div class="p-tabs p-component"><slot /></div>
</template>
