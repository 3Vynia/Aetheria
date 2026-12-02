<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'

/* An arcane side drawer, with the same props as PrimeVue's Drawer (v-model:visible, header, position) */
withDefaults(defineProps<{ header?: string, position?: 'left' | 'right' }>(), { header: '', position: 'left' })
const visible = defineModel<boolean>('visible', { default: false })
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') visible.value = false }
watch(visible, v => { if (v) document.addEventListener('keydown', esc); else document.removeEventListener('keydown', esc) })
onBeforeUnmount(() => document.removeEventListener('keydown', esc))
</script>

<template>
  <Teleport to="body">
    <Transition name="a-drawer">
      <div v-if="visible" class="p-drawer-mask" @click.self="visible = false">
        <aside v-bind="$attrs" class="p-drawer p-component" :class="'p-drawer-' + position" role="dialog" aria-modal="true" :aria-label="header">
          <div class="p-drawer-header"><span class="p-drawer-title">{{ header }}</span><button type="button" class="p-dialog-close" aria-label="×" @click="visible = false">×</button></div>
          <div class="p-drawer-content"><slot /></div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
