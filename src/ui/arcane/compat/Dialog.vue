<script setup lang="ts">
import { watch, onBeforeUnmount, ref, nextTick } from 'vue'

/* The arcane window, taking the same props as PrimeVue's Dialog (v-model:visible, header, modal, dismissableMask,
   showHeader, closable, position) and its header and footer slots; it keeps PrimeVue's class names so the
   arcane finish and the screens' own styles apply. Escape closes it; focus moves into it when it opens */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ visible?: boolean, header?: string, modal?: boolean, dismissableMask?: boolean, showHeader?: boolean, closable?: boolean, position?: string, breakpoints?: Record<string, string> }>(),
  { visible: false, header: '', modal: true, dismissableMask: false, showHeader: true, closable: true, position: 'center', breakpoints: undefined })
const emit = defineEmits<{ 'update:visible': [v: boolean], hide: [], show: [] }>()
const panel = ref<HTMLElement | null>(null)
let before: Element | null = null
const close = () => { if (props.closable) emit('update:visible', false) }
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
watch(() => props.visible, async v => {
  if (v) {
    before = document.activeElement
    document.addEventListener('keydown', esc)
    emit('show')
    await nextTick()
    const first = panel.value?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ;(first || panel.value)?.focus()
  } else {
    document.removeEventListener('keydown', esc)
    emit('hide')
    ;(before as HTMLElement | null)?.focus?.()
  }
}, { immediate: true })
onBeforeUnmount(() => document.removeEventListener('keydown', esc))
</script>

<template>
  <Teleport to="body">
    <Transition name="a-dlg">
      <div v-if="visible" class="p-dialog-mask" :class="['p-dialog-' + position, { 'p-overlay-mask': modal }]" @click.self="dismissableMask && close()">
        <div ref="panel" v-bind="$attrs" class="p-dialog p-component" role="dialog" aria-modal="true" :aria-label="header || undefined" tabindex="-1">
          <div v-if="showHeader" class="p-dialog-header">
            <slot name="header"><span class="p-dialog-title">{{ header }}</span></slot>
            <button v-if="closable" type="button" class="p-dialog-close" :aria-label="'×'" @click="close">×</button>
          </div>
          <div class="p-dialog-content"><slot /></div>
          <div v-if="$slots.footer" class="p-dialog-footer"><slot name="footer" /></div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
