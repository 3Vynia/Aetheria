<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue'

/* The arcane button, taking the same props as PrimeVue's Button so every screen can switch to it by its import.
   It keeps PrimeVue's class names (p-button, p-button-secondary…), which the screens' own styles still target */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  label?: string, icon?: string, iconPos?: 'left' | 'right' | 'top' | 'bottom', severity?: string, size?: 'small' | 'large',
  outlined?: boolean, text?: boolean, link?: boolean, rounded?: boolean, fluid?: boolean, disabled?: boolean, loading?: boolean, badge?: string, type?: 'button' | 'submit' | 'reset',
}>(), { label: '', icon: '', iconPos: 'left', severity: '', size: undefined, type: 'button', badge: '' })
const attrs = useAttrs()
const slots = useSlots()
const iconOnly = computed(() => !props.label && !slots.default && !!props.icon)
const classes = computed(() => ['p-button', 'p-component', {
  [`p-button-${props.severity}`]: !!props.severity,
  'p-button-outlined': props.outlined, 'p-button-text': props.text, 'p-button-link': props.link, 'p-button-rounded': props.rounded,
  'p-button-sm': props.size === 'small', 'p-button-lg': props.size === 'large', 'p-button-fluid': props.fluid,
  'p-button-icon-only': iconOnly.value, 'p-button-vertical': props.iconPos === 'top' || props.iconPos === 'bottom', 'p-button-loading': props.loading,
}])
</script>

<template>
  <button v-bind="attrs" :type="type" :class="classes" :disabled="disabled || loading" :aria-busy="loading || undefined">
    <slot>
      <span v-if="loading" class="pi pi-spin pi-spinner p-button-loading-icon" aria-hidden="true" />
      <span v-else-if="icon && (iconPos === 'left' || iconPos === 'top')" :class="[icon, 'p-button-icon', 'p-button-icon-' + iconPos]" aria-hidden="true" />
      <span v-if="label" class="p-button-label">{{ label }}</span>
      <span v-if="icon && !loading && (iconPos === 'right' || iconPos === 'bottom')" :class="[icon, 'p-button-icon', 'p-button-icon-' + iconPos]" aria-hidden="true" />
      <span v-if="badge" class="p-button-badge">{{ badge }}</span>
    </slot>
  </button>
</template>
