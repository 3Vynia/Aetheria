<script setup lang="ts">
import { inject, computed } from 'vue'
import { TABS } from './tabs'

const props = defineProps<{ value: string | number }>()
const tabs = inject(TABS)!
const on = computed(() => tabs.value.value === props.value)
</script>

<template>
  <button type="button" role="tab" class="p-tab" :class="{ 'p-tab-active': on }" :aria-selected="on" :tabindex="on ? 0 : -1" @click="tabs.set(value)"><slot /></button>
</template>
