<script setup lang="ts">
/* The arcane rune switch, taking the same props as PrimeVue's ToggleSwitch (v-model, inputId, disabled)
   and keeping its class names */
defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ inputId?: string, disabled?: boolean }>(), { inputId: undefined, disabled: false })
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <span class="p-toggleswitch p-component" :class="{ 'p-toggleswitch-checked': model, 'p-disabled': disabled }">
    <input :id="inputId" v-model="model" v-bind="$attrs" type="checkbox" role="switch" class="p-toggleswitch-input" :disabled="disabled" :aria-checked="model" />
    <span class="p-toggleswitch-slider"><span class="p-toggleswitch-handle" /></span>
  </span>
</template>
