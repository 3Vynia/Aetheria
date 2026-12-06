<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { G, state } from '../game/engine.js'
import { SKILLS, SKILL_CATS } from '../game/data/skills.js'
import { QUESTS } from '../game/data/progression.js'
import GameIcon from './GameIcon.vue'
import { FEATURES } from '../game/features.ts'
import { tip } from '../ui/tips.js'
import { useI18n } from 'vue-i18n'

const emit = defineEmits(['navigate'])
const { t } = useI18n()
const route = useRoute()

const act = computed(() => state.activity)
const inCombat = kind => act.value?.type === 'combat' && (!kind || act.value.kind === kind)
const fest = computed(() => G.activeFestival())

// Sections of the menu; skills get one section per category
const sections = computed(() => [
  { id: 'hero', key: 'nav.groups.hero', items: [
    { to: '/', icon: state.avatar || 'wizard-face', key: 'nav.hero', badge: G.attrPoints() + G.talentPoints() || null },
    { to: '/inventory', icon: 'knapsack', key: 'nav.inventory' },
    { to: '/pets', icon: 'paw-print', key: 'nav.pets' },
    { to: '/routines', icon: 'gears', key: 'nav.routines', pulse: state.routines.on && state.routines.rules.some(r => r.on) },
  ] },
  { id: 'adventure', key: 'nav.groups.adventure', items: [
    { to: '/combat', icon: 'crossed-swords', key: 'nav.combat', pulse: inCombat('area') || inCombat('boss') || inCombat('dungeon') },
    { to: '/slayer', icon: 'death-skull', key: 'nav.slayer', badge: state.slayer.task ? state.slayer.task.left : null },
    { to: '/tower', icon: 'stone-tower', key: 'nav.tower', pulse: inCombat('tower') },
    { to: '/weekly', icon: 'crowned-skull', key: 'nav.weekly', badge: G.claimableMilestones() || null, pulse: inCombat('weekly') },
    { to: '/bestiary', icon: 'open-book', key: 'nav.bestiary', badge: G.claimableGroups() + G.codexClaimable() || null },
    { to: '/omens', icon: 'crystal-ball', key: 'nav.omens', badge: G.omenSign() ? '?' : null, pulse: !!G.activeOmen() },
  ] },
  { id: 'progress', key: 'nav.groups.progress', items: [
    { to: '/journal', icon: 'quill-ink', key: 'nav.journal', badge: G.journalUnread() || null },
    G.shardsFound() > 0 && { to: '/crown', icon: 'crown', key: 'nav.crown', badge: G.canChooseEnding() ? '!' : null },
    { to: '/quests', icon: 'scroll-unfurled', key: 'nav.quests', badge: QUESTS.filter(q => G.questReady(q)).length + G.tasksReady() || null },
    { to: '/achievements', icon: 'trophy-cup', key: 'nav.achievements' },
    { to: '/ascension', icon: 'ankh', key: 'nav.ascension', badge: G.canAscend() && !state.ascension.count ? '!' : null },
    { to: '/stats', icon: 'histogram', key: 'nav.stats' },
  ] },
  { id: 'town', key: 'nav.groups.town', items: [
    FEATURES.festivals && { to: '/festival', icon: fest.value?.icon || 'laurel-crown', key: 'nav.festival', festive: !!fest.value, badge: G.festivalReady() || (fest.value && G.festivalShop().some(e => e.kind !== 'item' && G.canBuyFestival(e)) ? '!' : null) },
    { to: '/tavern', icon: 'beer-horn', key: 'nav.tavern', badge: state.tavern.orders.filter(o => !o.done && G.qty(o.item) >= o.qty).length + G.patronsReady() || null,
      pulse: state.tavern.workers.some(w => w.status === 'working') || !!state.tavern.trips?.length },
    { to: '/guilds', icon: 'swords-emblem', key: 'nav.guilds', badge: G.guildsReady() || null },
    { to: '/home', icon: 'family-house', key: 'nav.home', badge: G.homeFull() || null },
    { to: '/forge', icon: 'anvil-impact', key: 'nav.forge' },
    { to: '/church', icon: 'church', key: 'nav.church' },
    { to: '/shop', icon: 'shop', key: 'nav.shop' },
  ] },
  ...Object.keys(SKILL_CATS).map(cat => ({
    id: 'skills-' + cat, label: SKILL_CATS[cat], skills: true,
    items: Object.entries(SKILLS).filter(([, s]) => s.cat === cat).map(([id, s]) => ({
      to: '/skill/' + id, id, icon: s.icon, color: s.color, name: s.name, pulse: act.value?.type === 'skill' && act.value.skill === id,
    })),
  })),
].map(s => {
  // Switched-off features leave a gap in their section, and screens the hero has not found yet are kept back
  const items = s.items.filter(Boolean)
  return { ...s, items: s.skills ? items : items.filter(i => G.screenOpen(i.to)), closed: s.skills ? [] : items.filter(i => !G.screenOpen(i.to)) }
}))
// What the hidden screens of a section need, in one tooltip
const closedTip = s => tip(t('unlocks.moreTitle', { n: s.closed.length }), t('unlocks.moreBody'), s.closed.map(i => ({ text: `${t(i.key)}: ${t('unlocks.hints.' + i.key.split('.')[1])}`, kind: 'muted' })))

const isActive = to => (to === '/' ? route.path === '/' : route.path === to || route.path.startsWith(to + '/'))

// Folded sections are remembered per device; the section of the current screen always opens
const STORE = 'aetheria-nav'
const folded = reactive((() => { try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch { return {} } })())
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(folded)) } catch { /* storage unavailable */ } }
function toggle(id) { folded[id] = !folded[id]; save() }
watch(() => route.path, p => G.markScreenSeen(p), { immediate: true })
watch(() => route.path, () => { for (const s of sections.value) if (folded[s.id] && s.items.some(i => isActive(i.to))) { folded[s.id] = false; save() } }, { immediate: true })

// What a folded section still shows: a sum of its counters, or a dot when something is running
function summary(s) {
  const nums = s.items.map(i => i.badge).filter(b => typeof b === 'number')
  const total = nums.reduce((a, b) => a + b, 0)
  return { badge: total || (s.items.some(i => i.badge === '!' || (!s.skills && G.screenNew(i.to))) ? '!' : null), pulse: s.items.some(i => i.pulse) }
}
</script>

<template>
  <nav class="nav">
    <section v-for="s in sections" :key="s.id" class="nav-sec" :class="{ folded: folded[s.id] }">
      <button class="nav-label" :aria-expanded="!folded[s.id]" @click="toggle(s.id)">
        <span class="cap">{{ s.label || $t(s.key) }}</span>
        <template v-if="folded[s.id]">
          <span v-if="summary(s).badge" class="nav-badge sm">{{ summary(s).badge }}</span>
          <span v-else-if="summary(s).pulse" class="pulse" />
        </template>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <div v-show="!folded[s.id]" class="nav-items">
        <template v-if="s.skills">
          <router-link v-for="i in s.items" :key="i.id" :to="i.to" class="nav-item" :class="{ active: route.path === i.to }"
            :style="{ '--c': i.color }" :data-tut="'nav:' + i.to" @click="emit('navigate')">
            <span class="nav-icon skill"><GameIcon :name="i.icon" :size="16" /></span>
            <span class="grow">
              <span class="nav-name row"><span class="grow">{{ i.name }}</span><span class="nav-lvl">{{ G.level(i.id) }}</span></span>
              <span class="bar thin" style="margin-top:4px"><i :style="{ width: G.levelProgress(i.id) * 100 + '%' }" /></span>
            </span>
            <span v-if="i.pulse" class="pulse" />
          </router-link>
        </template>
        <template v-else>
          <router-link v-for="i in s.items" :key="i.to" :to="i.to" class="nav-item" :class="{ active: isActive(i.to), festive: i.festive }"
            :data-tut="'nav:' + i.to" @click="emit('navigate')">
            <span class="nav-icon"><GameIcon :name="i.icon" :size="16" /></span>
            <span class="nav-name grow">{{ $t(i.key) }}</span>
            <span v-if="G.screenNew(i.to)" class="nav-new">{{ $t('unlocks.new') }}</span>
            <span v-else-if="i.badge" class="nav-badge">{{ i.badge }}</span>
            <span v-if="i.pulse" class="pulse" />
          </router-link>
          <span v-if="s.closed.length" class="nav-closed" tabindex="0" v-tooltip.right="closedTip(s)">
            <svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg> {{ $t('unlocks.more', { n: s.closed.length }) }}
          </span>
        </template>
      </div>
    </section>
  </nav>
</template>

<style scoped>
/* The rail as a game menu: chapters under an ornamented caption, each screen a hex socket and its
   name, the screen in use a gold banner */
.nav-sec + .nav-sec { margin-top: 6px; }
.nav-label { display: flex; align-items: center; gap: 10px; width: 100%; padding: 14px 4px 8px; border: 0; background: none; cursor: pointer; font: inherit; color: var(--a-faint); text-align: start; }
.nav-label::before, .nav-label::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--a-gold) 35%, transparent)); }
.nav-label::after { background: linear-gradient(90deg, color-mix(in srgb, var(--a-gold) 35%, transparent), transparent); }
.nav-label::before { flex: 0 0 10px; }
.cap { position: relative; padding-inline-start: 14px; font: 400 12px var(--a-display); letter-spacing: 0.22em; text-transform: uppercase; color: color-mix(in srgb, var(--a-gold) 70%, var(--a-mist)); white-space: nowrap; }
.cap::before { content: ''; position: absolute; left: 0; top: 50%; width: 6px; height: 6px; transform: translateY(-50%) rotate(45deg); background: var(--a-gold); opacity: 0.7; }
.nav-label:hover .cap { color: var(--a-gold-hi); }
.chev { width: 14px; height: 14px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.2s; }
.folded .chev { transform: rotate(-90deg); }
.nav-items { display: flex; flex-direction: column; gap: 2px; }

.nav-item { position: relative; display: flex; align-items: center; gap: 11px; min-height: 42px; padding: 4px 16px 4px 6px; color: var(--a-ink-2); text-decoration: none;
  -webkit-tap-highlight-color: transparent; transition: color 0.18s, transform 0.18s; isolation: isolate; }
.nav-item::after { content: ''; position: absolute; inset: 0; z-index: -1; opacity: 0; transition: opacity 0.2s;
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%);
  background: linear-gradient(90deg, color-mix(in srgb, var(--a-ink) 8%, transparent), transparent); }
.nav-item:hover { color: var(--a-ink); transform: translateX(2px); }
.nav-item:hover::after { opacity: 1; }
.nav-item:focus-visible { outline: 2px solid var(--a-aether); outline-offset: 1px; border-radius: 6px; }
.nav-item.active { color: var(--a-gold-hi); transform: none; }
.nav-item.active::after { opacity: 1; background: linear-gradient(90deg, color-mix(in srgb, var(--a-gold) 26%, transparent), color-mix(in srgb, var(--a-gold) 8%, transparent) 70%, color-mix(in srgb, var(--a-gold) 18%, transparent)); }
/* The banner's gold edge and the gem that marks it */
.nav-item.active::before { content: ''; position: absolute; left: -9px; top: 50%; width: 8px; height: 8px; transform: translateY(-50%) rotate(45deg); background: var(--a-gold-hi);
  box-shadow: 0 0 10px var(--a-gold); }

/* The hex socket: a rim of metal around a dark well, lit when hovered and gold when in use */
.nav-icon { position: relative; width: 32px; height: 36px; flex-shrink: 0; display: grid; place-items: center; color: var(--a-gold);
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); background: linear-gradient(160deg, color-mix(in srgb, var(--a-ink) 28%, transparent), color-mix(in srgb, var(--a-ink) 6%, transparent)); }
.nav-icon::before { content: ''; position: absolute; inset: 1.5px; clip-path: inherit; background: linear-gradient(170deg, var(--a-glass-solid), color-mix(in srgb, var(--a-glass-solid) 80%, #000)); }
.nav-icon :deep(svg) { position: relative; }
.nav-item:hover .nav-icon { background: linear-gradient(160deg, color-mix(in srgb, var(--a-gold) 55%, transparent), color-mix(in srgb, var(--a-gold) 12%, transparent)); }
.nav-item.active .nav-icon { background: linear-gradient(160deg, #ffe7a8, #c68a2a); color: var(--a-gold-hi); filter: drop-shadow(0 0 6px color-mix(in srgb, var(--a-gold) 60%, transparent)); }
.nav-item.active .nav-icon::before { background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--a-gold) 30%, var(--a-glass-solid)), var(--a-glass-solid)); }
.nav-icon.skill { color: var(--c); }
.nav-item.festive .nav-icon { background: linear-gradient(160deg, #ffe7a8, #c68a2a); }

.nav-name { font-weight: 600; font-size: 14.5px; letter-spacing: 0.01em; }
.nav-item.active .nav-name { font-weight: 700; }
.nav-lvl { font: 400 13px var(--a-display); color: var(--a-mist); font-variant-numeric: tabular-nums; }
.nav-item.active .nav-lvl { color: var(--a-gold-hi); }
.nav-badge { font-size: 11px; font-weight: 800; min-width: 22px; height: 20px; padding: 0 7px; display: grid; place-items: center; color: #2a1a05;
  clip-path: polygon(22% 0, 78% 0, 100% 50%, 78% 100%, 22% 100%, 0 50%); background: linear-gradient(180deg, #ffe7a8, #f0c46a 55%, #c68a2a); }
.nav-badge.sm { min-width: 19px; height: 17px; font-size: 10.5px; padding: 0 5px; }
.nav-new { font-size: 10px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; padding: 2px 8px; color: #2a1a05;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0 50%); background: linear-gradient(180deg, #ffe7a8, #f0c46a 55%, #c68a2a); }
.nav-closed { display: flex; align-items: center; gap: 8px; padding: 6px 10px 2px 14px; font-size: 12.5px; color: var(--a-faint); cursor: help; width: fit-content; }
.lock { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2; }
.pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--a-gold); flex-shrink: 0; animation: pulse 1.6s infinite; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(226, 182, 90, 0.7); } 70% { box-shadow: 0 0 0 8px rgba(226, 182, 90, 0); } 100% { box-shadow: 0 0 0 0 rgba(226, 182, 90, 0); } }
.bar.thin { height: 3px; }
:global(body.fx-minimal) .pulse { animation: none; }
@media (pointer: coarse) { .nav-item { min-height: 48px; } .nav-label { padding-block: 16px 10px; } }
</style>
