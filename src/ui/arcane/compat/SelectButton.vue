<script setup lang="ts">
/* The arcane tab rail, taking the same props as PrimeVue's SelectButton (options, optionLabel, optionValue,
   allowEmpty, size) and its #option slot; it keeps PrimeVue's class names for the screens' own styles */
type Opt = Record<string, unknown> | string | number
const props = withDefaults(defineProps<{ options: Opt[], optionLabel?: string, optionValue?: string, dataKey?: string, allowEmpty?: boolean, size?: 'small' | 'large', disabled?: boolean, modelValue?: unknown }>(),
  { optionLabel: '', optionValue: '', dataKey: '', allowEmpty: true, size: undefined, disabled: false, modelValue: undefined })
const emit = defineEmits<{ 'update:modelValue': [v: unknown], change: [e: { value: unknown }] }>()
const valueOf = (o: Opt) => (props.optionValue && typeof o === 'object' ? o[props.optionValue] : o)
const labelOf = (o: Opt) => String(props.optionLabel && typeof o === 'object' ? o[props.optionLabel] : o)
const keyOf = (o: Opt, i: number) => String(props.dataKey && typeof o === 'object' ? o[props.dataKey] : props.optionValue ? valueOf(o) : i)
function pick(o: Opt) {
  if (props.disabled) return
  const v = valueOf(o)
  const next = v === props.modelValue ? (props.allowEmpty ? null : v) : v
  if (next === props.modelValue) return
  emit('update:modelValue', next)
  emit('change', { value: next })
}
function key(e: KeyboardEvent, i: number) {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const n = props.options.length, o = props.options[(i + step + n) % n]
  if (o !== undefined) { pick(o); ((e.currentTarget as HTMLElement).parentElement?.children[(i + step + n) % n] as HTMLElement)?.focus() }
}
</script>

<template>
  <div class="p-selectbutton p-component" :class="{ 'p-disabled': disabled, 'p-selectbutton-sm': size === 'small' }" role="radiogroup">
    <button v-for="(o, i) in options" :key="keyOf(o, i)" type="button" role="radio" class="p-togglebutton p-component" :class="{ 'p-togglebutton-checked': valueOf(o) === modelValue, 'p-togglebutton-sm': size === 'small' }"
      :aria-checked="valueOf(o) === modelValue" :tabindex="valueOf(o) === modelValue || (modelValue == null && i === 0) ? 0 : -1" :disabled="disabled" @click="pick(o)" @keydown="key($event, i)">
      <span class="p-togglebutton-content">
        <slot name="option" :option="o" :index="i">
          <span v-if="typeof o === 'object' && o.icon" :class="String(o.icon)" aria-hidden="true" />
          <span class="p-togglebutton-label">{{ labelOf(o) }}</span>
        </slot>
      </span>
    </button>
  </div>
</template>
