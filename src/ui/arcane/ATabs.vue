<script setup lang="ts">
import { computed } from 'vue'
import GameIcon from '../../components/GameIcon.vue'

/* Tabs on a glass rail; the chosen one lifts into a lit gem-plate that slides from tab to tab */
type Tab = { value: string, label: string, icon?: string, badge?: number | string | null }
const props = defineProps<{ tabs: Tab[] }>()
const model = defineModel<string>({ required: true })
const index = computed(() => Math.max(0, props.tabs.findIndex(t => t.value === model.value)))
function key(e: KeyboardEvent) {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  const next = props.tabs[(index.value + step + props.tabs.length) % props.tabs.length]
  if (next) model.value = next.value
}
</script>

<template>
  <div class="a-tabs a-glass" role="tablist" :style="{ '--n': tabs.length, '--i': index }" @keydown="key">
    <span class="plate" aria-hidden="true" />
    <button v-for="t in tabs" :key="t.value" role="tab" type="button" :aria-selected="t.value === model" :tabindex="t.value === model ? 0 : -1" :class="{ on: t.value === model }" @click="model = t.value">
      <GameIcon v-if="t.icon" :name="t.icon" :size="15" />
      <span>{{ t.label }}</span>
      <span v-if="t.badge" class="badge">{{ t.badge }}</span>
    </button>
  </div>
</template>

<style scoped>
.a-tabs { position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); padding: 5px; border-radius: 999px; max-width: 100%; }
.plate { position: absolute; top: 5px; bottom: 5px; left: 5px; width: calc((100% - 10px) / var(--n)); transform: translateX(calc(var(--i) * 100%)); border-radius: 999px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--a-gold) 32%, transparent), color-mix(in srgb, var(--a-gold) 12%, transparent));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 0 0 1px color-mix(in srgb, var(--a-gold) 55%, transparent), 0 0 20px -8px var(--a-gold);
  transition: transform 0.35s cubic-bezier(0.3, 1.3, 0.5, 1); }
button { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 10px; border: 0; background: none; cursor: pointer; border-radius: 999px;
  color: var(--a-mist); font: 700 14px var(--a-font); white-space: nowrap; transition: color 0.2s; min-width: 0; }
button span:not(.badge) { overflow: hidden; text-overflow: ellipsis; }
button:hover { color: var(--a-ink); }
button.on { color: var(--a-ink); }
button.on .gi { color: var(--a-gold); }
.badge { min-width: 18px; height: 18px; padding: 0 5px; display: grid; place-items: center; font-size: 10.5px; font-weight: 800; color: var(--a-on-gold); background: var(--a-gold);
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
@media (max-width: 560px) { button { flex-direction: column; gap: 3px; font-size: 12px; padding: 7px 4px; } .a-tabs { border-radius: 18px; } .plate { border-radius: 14px; } }
</style>
