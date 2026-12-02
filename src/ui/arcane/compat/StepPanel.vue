<script setup lang="ts">
import { inject, computed } from 'vue'
import { STEPS } from './tabs'

const props = defineProps<{ value: string | number }>()
const steps = inject(STEPS)!
const on = computed(() => steps.value.value === props.value)
const activateCallback = (v: string | number) => steps.set(v)
</script>

<template>
  <div v-if="on" class="p-steppanel"><slot :activateCallback="activateCallback" /></div>
</template>
