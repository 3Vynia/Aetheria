<script setup lang="ts">
/* An arcane text field, taking the same props as PrimeVue's InputText (v-model, size, fluid) and keeping its class names */
withDefaults(defineProps<{ size?: 'small' | 'large', fluid?: boolean }>(), { size: undefined, fluid: false })
const model = defineModel<string | number | null>({ default: '' })
</script>

<template>
  <input v-model="model" class="p-inputtext p-component" :class="{ 'p-inputtext-sm': size === 'small', 'p-inputtext-lg': size === 'large', 'p-inputtext-fluid': fluid }" type="text" />
</template>
