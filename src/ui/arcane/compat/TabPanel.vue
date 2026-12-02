<script setup lang="ts">
import { inject, computed } from 'vue'
import { TABS } from './tabs'

const props = defineProps<{ value: string | number }>()
const tabs = inject(TABS)!
const on = computed(() => tabs.value.value === props.value)
</script>

<template>
  <div v-if="on" class="p-tabpanel" role="tabpanel"><slot /></div>
</template>
