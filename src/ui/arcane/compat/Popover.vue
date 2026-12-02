<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount } from 'vue'

/* An arcane panel that opens beside the element that asked for it, with the same calls as PrimeVue's Popover:
   toggle(event), show(event), hide(); @show and @hide. It floats over everything and closes on a click outside or Escape */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ pt?: { root?: { class?: string } } }>(), { pt: undefined })
const emit = defineEmits<{ show: [], hide: [] }>()
const open = ref(false), panel = ref<HTMLElement | null>(null), spot = ref<Record<string, string>>({})
let anchor: HTMLElement | null = null
async function show(e?: Event) {
  anchor = ((e?.currentTarget || e?.target) as HTMLElement) || null
  open.value = true
  emit('show')
  await nextTick()
  const a = anchor?.getBoundingClientRect(), p = panel.value?.getBoundingClientRect()
  if (!a || !p) return
  const below = innerHeight - a.bottom > p.height + 12 || a.top < p.height + 12
  const left = Math.max(8, Math.min(innerWidth - p.width - 8, a.left + a.width / 2 - p.width / 2))
  spot.value = { left: left + 'px', top: (below ? a.bottom + 8 : a.top - p.height - 8) + 'px' }
}
function hide() { if (!open.value) return; open.value = false; emit('hide') }
function toggle(e?: Event) { if (open.value) hide(); else show(e) }
const outside = (e: PointerEvent) => { if (open.value && !panel.value?.contains(e.target as Node) && !anchor?.contains(e.target as Node)) hide() }
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') hide() }
document.addEventListener('pointerdown', outside)
document.addEventListener('keydown', esc)
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc) })
defineExpose({ toggle, show, hide })
</script>

<template>
  <Teleport to="body">
    <div v-if="open" ref="panel" v-bind="$attrs" class="p-popover p-component" :class="props.pt?.root?.class" :style="spot" role="dialog">
      <div class="p-popover-content"><slot /></div>
    </div>
  </Teleport>
</template>
