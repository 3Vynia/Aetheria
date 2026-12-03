<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { G } from '../game/engine.js'
import { throttled } from '../ui/throttled.ts'
import GameIcon from './GameIcon.vue'

/* The guide at the top of every screen. On the hero's screen: "what now?", the few things most worth doing
   anywhere, each a step away. On the others: the next step that matters on that screen, if any.
   It can be put away for the visit, and is never shown while the tutorial is still running */
const route = useRoute()
const router = useRouter()
const home = computed(() => route.path === '/')
const all = throttled(() => G.whatNow(route.path), 1500)
const here = computed(() => (home.value ? (all.value || []).slice(0, 5) : (all.value || []).filter(i => i.to === route.path || (i.to !== '/' && route.path.startsWith(i.to + '/'))).slice(0, 1)))
const hidden = ref(false)
watch(() => route.path, () => { hidden.value = false })
const tutorial = computed(() => !G.s.tutorial?.done)
</script>

<template>
  <section v-if="here.length && !hidden && !tutorial" class="guide" :class="{ home }" :aria-label="$t(home ? 'guide.whatNow' : 'guide.nextStep')">
    <header class="g-head">
      <span class="gem"><GameIcon :name="home ? 'treasure-map' : 'compass'" :size="16" /></span>
      <b class="a-display">{{ $t(home ? 'guide.whatNow' : 'guide.nextStep') }}</b>
      <span class="grow" />
      <button class="x" type="button" :aria-label="$t('guide.hide')" v-tooltip.left="$t('guide.hide')" @click="hidden = true">×</button>
    </header>
    <ul>
      <li v-for="i in here" :key="i.key" :class="'r' + i.rank">
        <span class="ico"><GameIcon :name="i.icon" :size="17" /></span>
        <span class="txt" v-html="$t(`guide.items.${i.key}`, i.params)" />
        <button v-if="i.to !== route.path" class="go" type="button" @click="router.push(i.to)">{{ $t(`guide.where.${i.to.slice(1) || 'hero'}`) }} <i class="pi pi-arrow-right" /></button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.guide { margin-bottom: 18px; padding: 12px 14px; border-radius: 18px; background: linear-gradient(140deg, color-mix(in srgb, var(--gold) 12%, transparent), var(--panel-hi, rgba(255, 255, 255, 0.06)) 60%);
  border: 1px solid color-mix(in srgb, var(--gold) 30%, var(--line)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
.g-head { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.g-head b { font-family: var(--font-display); font-weight: 400; font-size: 15px; letter-spacing: 0.05em; }
.gem { width: 26px; height: 30px; display: grid; place-items: center; color: #2a1a05; flex-shrink: 0; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%); background: linear-gradient(180deg, #ffe7a8, #f0c46a 50%, #b9822c); }
.x { border: 0; background: none; color: var(--muted); font-size: 20px; line-height: 1; cursor: pointer; padding: 2px 6px; border-radius: 8px; }
.x:hover { color: var(--ink); background: var(--tint-2); }
ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
li { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 12px; }
.home li { background: var(--tint-1); }
.ico { width: 30px; height: 34px; flex-shrink: 0; display: grid; place-items: center; color: var(--gold); clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%); background: color-mix(in srgb, var(--gold) 14%, transparent); }
li.r0 .ico, li.r1 .ico { color: #fff; background: color-mix(in srgb, var(--gold) 55%, #3a2410); }
.txt { flex: 1; min-width: 0; font-size: 14.5px; line-height: 1.35; }
.txt :deep(b) { color: var(--gold-hi); }
.go { flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--gold) 40%, var(--line)); background: var(--tint-2);
  color: var(--ink); font: 700 13px var(--font); cursor: pointer; white-space: nowrap; transition: background 0.2s, transform 0.15s; }
.go:hover { background: color-mix(in srgb, var(--gold) 18%, transparent); transform: translateX(2px); }
.go .pi { font-size: 11px; }
@media (max-width: 560px) { li { flex-wrap: wrap; } .go { margin-left: 40px; } }
</style>
