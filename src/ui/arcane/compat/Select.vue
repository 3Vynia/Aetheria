<script setup lang="ts">
import { computed, ref, nextTick, onBeforeUnmount, useAttrs } from 'vue'

/* The arcane drop-down, taking the same props as PrimeVue's Select (options, optionLabel, optionValue, optionDisabled,
   placeholder, filter, showClear, emptyMessage, size, disabled, inputId) and its #value and #option slots.
   The list opens below (or above, when there is no room), takes the arrows, Enter and Escape, and filters as you type */
type Opt = Record<string, unknown> | string | number
// class and style dress the whole field; the rest (aria-label…) goes on the button that opens it
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const rest = computed(() => { const { class: _c, style: _s, ...r } = attrs; return r })
const props = withDefaults(defineProps<{ options?: Opt[], optionLabel?: string, optionValue?: string, optionDisabled?: string, placeholder?: string, filter?: boolean, showClear?: boolean,
  emptyMessage?: string, size?: 'small' | 'large', disabled?: boolean, inputId?: string, modelValue?: unknown }>(),
  { options: () => [], optionLabel: '', optionValue: '', optionDisabled: '', placeholder: '', filter: false, showClear: false, emptyMessage: '—', size: undefined, disabled: false, inputId: undefined, modelValue: undefined })
const emit = defineEmits<{ 'update:modelValue': [v: unknown], change: [e: { value: unknown }] }>()
const valueOf = (o: Opt) => (props.optionValue && typeof o === 'object' ? o[props.optionValue] : o)
const labelOf = (o: Opt) => String(props.optionLabel && typeof o === 'object' ? o[props.optionLabel] : o)
const off = (o: Opt) => !!(props.optionDisabled && typeof o === 'object' && o[props.optionDisabled])
const current = computed(() => props.options.find(o => valueOf(o) === props.modelValue))
const open = ref(false), up = ref(false), hover = ref(0), q = ref('')
// The list floats over everything, fixed beside the field, so no panel can cut it or cover it
const spot = ref<Record<string, string>>({})
const root = ref<HTMLElement | null>(null), search = ref<HTMLInputElement | null>(null)
const shown = computed(() => { const s = q.value.trim().toLowerCase(); return s ? props.options.filter(o => labelOf(o).toLowerCase().includes(s)) : props.options })
async function toggle() {
  if (props.disabled) return
  open.value = !open.value
  if (!open.value) return
  q.value = ''
  hover.value = Math.max(0, shown.value.findIndex(o => valueOf(o) === props.modelValue))
  const r = root.value?.getBoundingClientRect()
  up.value = !!r && innerHeight - r.bottom < 280 && r.top > innerHeight - r.bottom
  if (r) spot.value = { left: Math.min(r.left, innerWidth - 220) + 'px', minWidth: r.width + 'px', ...(up.value ? { bottom: innerHeight - r.top + 6 + 'px' } : { top: r.bottom + 6 + 'px' }) }
  await nextTick()
  search.value?.focus()
}
function pick(o: Opt) {
  if (off(o)) return
  open.value = false
  const v = valueOf(o)
  if (v !== props.modelValue) { emit('update:modelValue', v); emit('change', { value: v }) }
}
function clear() { emit('update:modelValue', null); emit('change', { value: null }) }
function key(e: KeyboardEvent) {
  if (e.key === 'Escape') { open.value = false; return }
  if (!open.value && ['Enter', ' ', 'ArrowDown'].includes(e.key) && (e.target as HTMLElement).tagName !== 'INPUT') { e.preventDefault(); toggle(); return }
  if (!open.value) return
  const n = shown.value.length
  if (e.key === 'ArrowDown') { e.preventDefault(); hover.value = (hover.value + 1) % Math.max(1, n) }
  if (e.key === 'ArrowUp') { e.preventDefault(); hover.value = (hover.value - 1 + n) % Math.max(1, n) }
  if (e.key === 'Enter') { e.preventDefault(); const o = shown.value[hover.value]; if (o !== undefined) pick(o) }
}
const list = ref<HTMLElement | null>(null)
const outside = (e: PointerEvent) => { if (open.value && !root.value?.contains(e.target as Node) && !list.value?.contains(e.target as Node)) open.value = false }
// Scrolling the page moves the field away from its list: the list closes
const scrolled = (e: Event) => { if (open.value && !list.value?.contains(e.target as Node)) open.value = false }
document.addEventListener('pointerdown', outside)
window.addEventListener('scroll', scrolled, true)
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); window.removeEventListener('scroll', scrolled, true) })
</script>

<template>
  <div ref="root" class="p-select p-component p-inputwrapper" :style="attrs.style as any" :class="[attrs.class as any, { 'p-select-open': open, 'p-disabled': disabled, 'p-select-sm': size === 'small' }]" @keydown="key">
    <button :id="inputId" type="button" class="p-select-label" :class="{ 'p-placeholder': current === undefined }" :disabled="disabled" aria-haspopup="listbox" :aria-expanded="open" v-bind="rest" @click="toggle">
      <slot name="value" :value="modelValue" :placeholder="placeholder">{{ current !== undefined ? labelOf(current) : placeholder || ' ' }}</slot>
    </button>
    <button v-if="showClear && modelValue != null" type="button" class="p-select-clear" aria-label="×" @click.stop="clear">×</button>
    <span class="p-select-dropdown" aria-hidden="true" />
    <Teleport to="body">
    <div v-if="open" ref="list" class="p-select-overlay arcane-pop" :class="{ up }" :style="spot" @keydown="key">
      <input v-if="filter" ref="search" v-model="q" class="p-select-filter p-inputtext" type="text" autocomplete="off" />
      <ul class="p-select-list" role="listbox">
        <li v-for="(o, i) in shown" :key="String(valueOf(o)) + i" role="option" class="p-select-option" :aria-selected="valueOf(o) === modelValue" :aria-disabled="off(o)"
          :class="{ 'p-focus': i === hover, 'p-select-option-selected': valueOf(o) === modelValue, 'p-disabled': off(o) }" @pointerenter="hover = i" @click="pick(o)">
          <slot name="option" :option="o" :index="i">{{ labelOf(o) }}</slot>
        </li>
        <li v-if="!shown.length" class="p-select-empty">{{ emptyMessage }}</li>
      </ul>
    </div>
    </Teleport>
  </div>
</template>
