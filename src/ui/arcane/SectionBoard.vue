<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import GameIcon from '../../components/GameIcon.vue'

/*
  A screen told as a board instead of tabs: its main part stays in view, and the other sections are
  plates above it that say how each one stands ("3 ready to claim", "leaves in 1 h"), so nothing has
  to be opened just to see whether it needs the player.
  A plate opens its section beside the main part, or, for a `wide` section (a big grid, a fight), in
  its place with a way back. On narrow screens a side section rises from the bottom as a sheet.
*/
export interface BoardSection {
  id: string
  icon: string
  label: string
  status?: string
  badge?: string | number | null
  hot?: boolean
  wide?: boolean
  hidden?: boolean
}
const props = defineProps<{ sections: BoardSection[], mainLabel: string, mainIcon?: string }>()
const open = defineModel<string | null>({ default: null })

const shown = computed(() => props.sections.filter(s => !s.hidden))
const cur = computed(() => shown.value.find(s => s.id === open.value) || null)
const toggle = (id: string) => { open.value = open.value === id ? null : id }
const close = () => { open.value = null }

// A section that went away (a guild seat lost, a feature locked) closes itself
watch(cur, c => { if (open.value && !c) open.value = null })
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && cur.value && !cur.value.wide) close() }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="s-board" :class="{ split: cur && !cur.wide, wide: cur?.wide }">
    <div class="plates" :class="{ few: shown.length < 3 }" role="tablist">
      <button v-for="s in shown" :key="s.id" type="button" role="tab" class="plate" :aria-selected="open === s.id" :class="{ on: open === s.id, hot: s.hot }" @click="toggle(s.id)">
        <span class="crest"><GameIcon :name="s.icon" :size="22" /></span>
        <span class="txt"><b>{{ s.label }}</b><small v-if="s.status">{{ s.status }}</small></span>
        <span v-if="s.badge != null && s.badge !== '' && s.badge !== 0" class="pip">{{ s.badge }}</span>
      </button>
    </div>

    <!-- A wide section takes the main part's place -->
    <div v-if="cur && cur.wide" class="stage">
      <div class="back-row">
        <button type="button" class="back" @click="close">
          <svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          <GameIcon v-if="mainIcon" :name="mainIcon" :size="16" />
          {{ mainLabel }}
        </button>
        <span class="rule" />
        <span class="here"><GameIcon :name="cur.icon" :size="16" /> {{ cur.label }}</span>
      </div>
      <slot :name="cur.id" />
    </div>

    <div v-else class="body">
      <div class="main"><slot name="main" /></div>
      <Transition name="side">
        <div v-if="cur" class="side-wrap">
          <div class="veil" @click="close" />
          <aside class="side" role="tabpanel" :aria-label="cur.label">
            <header>
              <span class="crest sm"><GameIcon :name="cur.icon" :size="18" /></span>
              <b>{{ cur.label }}</b>
              <button type="button" class="x" :aria-label="$t('board.close')" @click="close">
                <svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </header>
            <div class="side-body"><slot :name="cur.id" /></div>
          </aside>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.s-board { margin-top: 18px; }

/* ---------- plates ---------- */
.plates { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 18px; }
/* One or two plates keep the size of a card instead of stretching across the screen */
.plates.few { grid-template-columns: repeat(auto-fill, minmax(240px, 340px)); }
.plate { position: relative; display: flex; align-items: center; gap: 12px; min-width: 0; padding: 10px 14px; border-radius: 16px; cursor: pointer; text-align: start;
  color: var(--a-ink); font: inherit; background: linear-gradient(150deg, var(--a-glass-hi), var(--a-glass)); border: 1px solid var(--a-edge);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); transition: transform 0.15s, border-color 0.2s, box-shadow 0.2s; -webkit-tap-highlight-color: transparent; }
.plate::before { content: ''; position: absolute; left: 14px; right: 14px; top: 0; height: 1px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--a-gold) 50%, transparent), transparent); opacity: 0; transition: opacity 0.2s; }
.plate:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--a-gold) 40%, var(--a-edge)); }
.plate:hover::before, .plate.on::before { opacity: 1; }
.plate:focus-visible { outline: 2px solid var(--a-aether); outline-offset: 2px; }
.plate.on { border-color: var(--a-gold); background: linear-gradient(150deg, color-mix(in srgb, var(--a-gold) 14%, var(--a-glass-hi)), var(--a-glass));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--a-gold) 60%, transparent), 0 0 28px -12px var(--a-gold); }
.crest { width: 40px; height: 46px; display: grid; place-items: center; flex-shrink: 0; color: var(--a-gold);
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); background: color-mix(in srgb, var(--a-gold) 16%, transparent); }
.crest.sm { width: 30px; height: 34px; }
.plate.hot .crest { animation: s-glow 2.4s ease-in-out infinite; }
@keyframes s-glow { 50% { background: color-mix(in srgb, var(--a-gold) 34%, transparent); box-shadow: inset 0 0 12px color-mix(in srgb, var(--a-gold) 40%, transparent); } }
:global(body.fx-reduced) .plate.hot .crest, :global(body.fx-minimal) .plate.hot .crest { animation: none; background: color-mix(in srgb, var(--a-gold) 28%, transparent); }
.txt { display: grid; gap: 2px; min-width: 0; }
.txt b { font: 400 15px var(--a-display); letter-spacing: 0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.txt small { color: var(--a-mist); font-size: 13px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.plate.hot small { color: var(--a-gold-hi); }
.pip { position: absolute; top: -7px; right: -6px; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 999px; display: grid; place-items: center;
  font: 800 12px var(--a-font); color: var(--a-on-gold); background: linear-gradient(180deg, #ffe7a8, #f0c46a); box-shadow: 0 0 14px -2px var(--a-gold); }

/* ---------- main and side ---------- */
.body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; align-items: start; }
.split .body { grid-template-columns: minmax(0, 1fr) minmax(320px, 440px); }
/* With a section open beside it, the main part's own columns stack so neither side gets cramped */
.split .main :deep(.two-col) { grid-template-columns: minmax(0, 1fr); }
.main { min-width: 0; }
.side { position: sticky; top: 16px; max-height: calc(100vh - 32px); display: flex; flex-direction: column; border-radius: 20px; overflow: hidden;
  background: var(--a-glass-solid); border: 1px solid color-mix(in srgb, var(--a-gold) 35%, var(--a-edge)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 0 40px -20px var(--a-gold), var(--a-shadow); }
.side header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--a-edge); flex-shrink: 0;
  background: linear-gradient(90deg, color-mix(in srgb, var(--a-gold) 14%, transparent), transparent); }
.side header b { flex: 1; min-width: 0; font: 400 17px var(--a-display); letter-spacing: 0.03em; }
.x { flex-shrink: 0; width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid var(--a-edge); border-radius: 50%; background: var(--a-glass-hi); color: var(--a-ink); cursor: pointer; }
.x:hover { border-color: var(--a-gold); color: var(--a-gold-hi); }
.stroke { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.side-body { padding: 14px; overflow-y: auto; overscroll-behavior: contain; min-width: 0; }
/* What goes in a side section was made for the whole width: one column there */
.side-body :deep(.two-col), .side-body :deep(.grid-wide), .side-body :deep(.grid-cards) { grid-template-columns: minmax(0, 1fr); }
.veil { display: none; }
.side-enter-active, .side-leave-active { transition: opacity 0.2s, transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1); }
.side-enter-from, .side-leave-to { opacity: 0; transform: translateX(24px); }

/* ---------- a wide section in place of the main part ---------- */
.back-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.back { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px 7px 10px; border-radius: 999px; border: 1px solid var(--a-edge); background: var(--a-glass); color: var(--a-ink-2);
  font: 700 14px var(--a-font); cursor: pointer; white-space: nowrap; }
.back:hover { border-color: var(--a-gold); color: var(--a-ink); }
.back .gi { color: var(--a-gold); }
.rule { flex: 1; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--a-gold) 40%, transparent), transparent); }
.here { display: inline-flex; align-items: center; gap: 6px; color: var(--a-gold-hi); font: 400 15px var(--a-display); letter-spacing: 0.03em; white-space: nowrap; }
.stage { animation: s-in 0.22s ease-out; }
@keyframes s-in { from { opacity: 0; transform: translateY(6px); } }

/* ---------- narrow: plates in two columns, side sections as a sheet ---------- */
/* The side panel needs room beside the main part: below this the sidebar and the panel do not both fit */
@media (max-width: 1180px) {
  .split .body { grid-template-columns: minmax(0, 1fr); }
  .side-wrap { position: fixed; inset: 0; z-index: 1150; display: flex; flex-direction: column; justify-content: flex-end; }
  .veil { display: block; position: absolute; inset: 0; background: rgba(5, 4, 11, 0.55); }
  .side { position: relative; top: auto; max-height: min(78vh, 680px); border-radius: 24px 24px 0 0; }
  .side-enter-from, .side-leave-to { transform: translateY(40px); }
}
@media (max-width: 900px) {
  .side-wrap { bottom: calc(var(--bottom-nav-h, 64px) + env(safe-area-inset-bottom, 0px)); }
}
@media (max-width: 600px) {
  .plates { grid-template-columns: 1fr 1fr; gap: 10px; }
  .plate { flex-direction: column; justify-content: flex-start; text-align: center; padding: 12px 8px 10px; gap: 8px; }
  .txt { justify-items: center; }
  .txt b { white-space: normal; font-size: 14px; }
  .here { display: none; }
}
</style>
