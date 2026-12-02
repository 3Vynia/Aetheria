<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import GameIcon from '../../components/GameIcon.vue'

/* A drop-down with a glass list; arrows move through it, Enter picks, Escape closes */
type Option = { value: string, label: string, icon?: string, hint?: string }
const props = withDefaults(defineProps<{ options: Option[], placeholder?: string }>(), { placeholder: '' })
const model = defineModel<string | null>({ default: null })
const open = ref(false)
const hover = ref(0)
const root = ref<HTMLElement | null>(null)
const current = computed(() => props.options.find(o => o.value === model.value) || null)
function toggle() { open.value = !open.value; hover.value = Math.max(0, props.options.findIndex(o => o.value === model.value)) }
function pick(o: Option) { model.value = o.value; open.value = false }
function key(e: KeyboardEvent) {
  if (e.key === 'Escape') { open.value = false; return }
  if (!open.value && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) { e.preventDefault(); toggle(); return }
  if (!open.value) return
  if (e.key === 'ArrowDown') { e.preventDefault(); hover.value = (hover.value + 1) % props.options.length }
  if (e.key === 'ArrowUp') { e.preventDefault(); hover.value = (hover.value - 1 + props.options.length) % props.options.length }
  if (e.key === 'Enter') { e.preventDefault(); const o = props.options[hover.value]; if (o) pick(o) }
}
const outside = (e: MouseEvent) => { if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false }
document.addEventListener('pointerdown', outside)
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
</script>

<template>
  <div ref="root" class="a-select" :class="{ open }">
    <button class="field a-glass" type="button" aria-haspopup="listbox" :aria-expanded="open" @click="toggle" @keydown="key">
      <GameIcon v-if="current?.icon" :name="current.icon" :size="16" class="ic" />
      <span class="val" :class="{ ph: !current }">{{ current ? current.label : placeholder }}</span>
      <span class="chev" aria-hidden="true" />
    </button>
    <ul v-if="open" class="list a-glass" role="listbox">
      <li v-for="(o, i) in options" :key="o.value" role="option" :aria-selected="o.value === model" :class="{ hov: i === hover, sel: o.value === model }" @pointerenter="hover = i" @click="pick(o)">
        <GameIcon v-if="o.icon" :name="o.icon" :size="16" class="ic" />
        <span class="grow">{{ o.label }}<small v-if="o.hint">{{ o.hint }}</small></span>
        <span v-if="o.value === model" class="tick">◆</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.a-select { position: relative; min-width: 200px; }
.field { width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 14px; border-radius: 14px; cursor: pointer; color: var(--a-ink); font: 500 15px var(--a-font); text-align: start; }
.open .field { border-color: color-mix(in srgb, var(--a-gold) 55%, var(--a-edge)); }
.val { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ph { color: var(--a-faint); }
.ic { color: var(--a-gold); }
.chev { width: 8px; height: 8px; border-right: 2px solid var(--a-mist); border-bottom: 2px solid var(--a-mist); transform: rotate(45deg) translateY(-2px); transition: transform 0.2s; }
.open .chev { transform: rotate(225deg) translate(-2px, 0); }
.list { position: absolute; z-index: 30; top: calc(100% + 6px); left: 0; right: 0; margin: 0; padding: 6px; list-style: none; border-radius: 14px; max-height: 260px; overflow-y: auto;
  background: var(--a-glass-solid); animation: drop 0.18s ease-out; }
li { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; cursor: pointer; }
li small { display: block; font-size: 12px; color: var(--a-mist); }
li.hov { background: var(--a-glass-hi); }
li.sel { color: var(--a-gold-hi); }
.tick { color: var(--a-gold); font-size: 10px; }
.grow { flex: 1; min-width: 0; }
@keyframes drop { from { opacity: 0; transform: translateY(-4px); } }
</style>
