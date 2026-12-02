<script setup lang="ts">
import { computed, ref, watch } from 'vue'

/* An arcane number field, taking the same props as PrimeVue's InputNumber (v-model, min, max, step, suffix, showButtons,
   inputId, inputClass, ariaLabel, size, fluid, disabled). The value is kept within min and max when the field is left */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ min?: number, max?: number, step?: number, suffix?: string, showButtons?: boolean, buttonLayout?: string, inputId?: string, inputClass?: string,
  ariaLabel?: string, size?: 'small' | 'large', fluid?: boolean, disabled?: boolean, incrementButtonIcon?: string, decrementButtonIcon?: string }>(),
  { min: -Infinity, max: Infinity, step: 1, suffix: '', showButtons: false, buttonLayout: 'stacked', inputId: undefined, inputClass: '', ariaLabel: undefined, size: undefined, fluid: false, disabled: false, incrementButtonIcon: '', decrementButtonIcon: '' })
const model = defineModel<number | null>({ default: null })
const text = ref('')
const show = (v: number | null) => (v == null ? '' : v.toLocaleString() + props.suffix)
watch(model, v => { text.value = show(v) }, { immediate: true })
const clamp = (v: number) => Math.max(props.min, Math.min(props.max, v))
function commit() {
  const n = Number(text.value.replace(props.suffix, '').replace(/[^\d.-]/g, ''))
  model.value = Number.isFinite(n) && text.value.trim() !== '' ? clamp(Math.round(n)) : model.value
  text.value = show(model.value)
}
const bump = (d: number) => { model.value = clamp((model.value ?? 0) + d * props.step); text.value = show(model.value) }
const atMin = computed(() => (model.value ?? 0) <= props.min), atMax = computed(() => (model.value ?? 0) >= props.max)
</script>

<template>
  <span class="p-inputnumber p-component p-inputwrapper" :class="[$attrs.class, { 'p-inputnumber-fluid': fluid, 'p-inputnumber-horizontal': showButtons }]" :style="$attrs.style as any">
    <button v-if="showButtons" type="button" class="p-inputnumber-button p-inputnumber-decrement" aria-label="−" :disabled="disabled || atMin" @click="bump(-1)">−</button>
    <input :id="inputId" v-model="text" class="p-inputtext p-inputnumber-input" :class="[inputClass, { 'p-inputtext-sm': size === 'small' }]" inputmode="numeric" :aria-label="ariaLabel || ($attrs['aria-label'] as string)"
      :aria-valuemin="min" :aria-valuemax="max" :aria-valuenow="model ?? undefined" role="spinbutton" :disabled="disabled" @blur="commit" @keydown.enter="commit" @keydown.up.prevent="bump(1)" @keydown.down.prevent="bump(-1)" />
    <button v-if="showButtons" type="button" class="p-inputnumber-button p-inputnumber-increment" aria-label="+" :disabled="disabled || atMax" @click="bump(1)">+</button>
  </span>
</template>
