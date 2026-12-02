<script setup lang="ts">
import { provide, computed, ref } from 'vue'
import { STEPS } from './tabs'

/* A guided series of steps, as PrimeVue's Stepper (v-model:value, linear) with StepList, Step, StepPanels and StepPanel */
const value = defineModel<string | number>('value')
const order = ref<(string | number)[]>([])
provide(STEPS, { value: computed(() => value.value), set: v => { value.value = v }, order })
</script>

<template>
  <div class="p-stepper p-component"><slot /></div>
</template>
