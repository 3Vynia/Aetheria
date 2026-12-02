<script setup lang="ts">
import { inject, computed, onMounted } from 'vue'
import { STEPS } from './tabs'

/* One step of the series: its number in a gem and its name; steps already passed are marked, the ones ahead wait */
const props = defineProps<{ value: string | number, pt?: Record<string, Record<string, unknown>> }>()
const steps = inject(STEPS)!
onMounted(() => { if (!steps.order.value.includes(props.value)) steps.order.value.push(props.value) })
const index = computed(() => steps.order.value.indexOf(props.value))
const at = computed(() => steps.order.value.indexOf(steps.value.value as string | number))
const on = computed(() => steps.value.value === props.value)
</script>

<template>
  <div class="p-step" :class="{ 'p-step-active': on, 'p-step-done': index < at }">
    <span v-if="index > 0" class="p-stepper-separator" />
    <button type="button" class="p-step-header" :aria-selected="on" disabled>
      <span class="p-step-number">{{ index + 1 }}</span>
      <span class="p-step-title"><slot /></span>
    </button>
  </div>
</template>
