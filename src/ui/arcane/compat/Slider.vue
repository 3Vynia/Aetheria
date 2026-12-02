<script setup lang="ts">
/* An arcane slider, taking the same props as PrimeVue's Slider (v-model, min, max, step, disabled): a glass groove with a gem to drag */
withDefaults(defineProps<{ min?: number, max?: number, step?: number, disabled?: boolean }>(), { min: 0, max: 100, step: 1, disabled: false })
const model = defineModel<number>({ default: 0 })
</script>

<template>
  <span class="p-slider p-component" :class="{ 'p-disabled': disabled }" :style="{ '--p': ((model - min) / (max - min || 1)) * 100 + '%' }">
    <input v-model.number="model" class="p-slider-input" type="range" :min="min" :max="max" :step="step" :disabled="disabled" />
  </span>
</template>
