<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { G, state } from '../game/engine.js'
import { DUNGEONS } from '../game/data/combat.js'
import { mercIcon, mercTint } from '../game/data/company.js'
import { mercName, mercNameOf } from '../ui/company.js'
import { STATUSES, TRAITS, ELITES, ELITE_LOOT, ABILITY_MAP, BUFFS, ENERGY_MAX, BOSS_PHASES, MECHS, BREAK_SHARE, CREATURE_BUFFS, FLEE_TIME } from '../game/data/fighting.js'
import { abilityText } from '../ui/abilities.ts'
import { pct, fmt, fmtDec } from '../game/format.ts'
import ItemTile from './ItemTile.vue'
import RegionThreat from './RegionThreat.vue'
import { REGION_OF } from '../game/data/realm.js'
import GameIcon from './GameIcon.vue'
import { help, tip } from '../ui/tips.js'
import SpokenText from './SpokenText.vue'
import { BOSS_VOICES } from '../game/data/bossLines.js'
import { speakerOf, mayTalk } from '../ui/bossTalk.ts'

const { t } = useI18n()
const act = computed(() => state.activity)
const stance = computed(() => (void state.combatStyle, G.stance()))
const m = computed(() => G.getMonster(act.value))
const alive = computed(() => act.value.respawn <= 0)
const ps = computed(() => G.playerStats(m.value))
const mr = computed(() => G.monsterRolls(m.value))
const dungeon = computed(() => (act.value?.kind === 'dungeon' ? DUNGEONS.find(d => d.id === act.value.target) : null))
const elite = computed(() => (act.value?.elite ? ELITES[act.value.elite] : null))
const monsterName = computed(() => (elite.value ? t('fighting.eliteName', { kind: t(`fighting.elites.${act.value.elite}`), name: m.value.name }) : m.value.name))
const traits = computed(() => G.monsterTraits(m.value))
// Statuses on each side, with the seconds left
const statuses = side => Object.entries(act.value?.fx?.[side] || {}).map(([id, s]) => ({ id, ...STATUSES[id], left: Math.ceil(s.t), n: s.n }))
const statusTip = s => tip(t(`fighting.statuses.${s.id}.name`), t(`fighting.statuses.${s.id}.desc`), [{ text: `${s.left} s`, kind: 'muted' }])
// Whether a side is stunned right now, and where a number pops on the portrait
const stunned = side => !!act.value?.fx?.[side]?.stun
const splatStyle = s => ({ '--dx': (s.dx || 0) + 'px', '--dy': (s.dy || 0) + 'px', ...(s.color ? { background: s.color } : {}) })
const traitTip = id => tip(t(`fighting.traits.${id}.name`), t(`fighting.traits.${id}.desc`))
// The ability bar of the current style, with cooldowns and whether there is energy for each
const bar = computed(() => G.abilityBar().filter(id => ABILITY_MAP[id] && G.abilityUnlocked(ABILITY_MAP[id])).map(id => {
  const a = ABILITY_MAP[id], cd = act.value.cd?.[id] || 0
  return { a, cd, cdPct: cd / a.cd, ready: !cd && (act.value.energy || 0) >= a.cost }
}))
const abilityTip = a => tip(t(`abilities.list.${a.id}`), abilityText(a), [{ text: `${t('abilities.cost', { n: a.cost })} · ${t('abilities.cooldown', { n: a.cd })}`, kind: 'muted' }])
// Boss phase, hunting streak and the fight's running numbers
const phase = computed(() => (act.value?.phase ? BOSS_PHASES[act.value.phase - 1] : null))
// A boss's big move on its way: what it is, how long until it lands, and how to answer it
const charge = computed(() => {
  const c = act.value?.mech?.charge
  if (!c) return null
  const def = MECHS[c.id], need = m.value.hp * BREAK_SHARE
  return { ...c, def, left: Math.max(0, c.left), share: 1 - Math.max(0, c.left) / c.total, guarded: !!def.hit && G.isGuarded(act.value), breakShare: def.heal ? Math.min(1, c.dealt / need) : 0 }
})
// Its moves: a creature's stay a mystery until it has used them
const mechs = computed(() => G.monsterMechs(m.value, act.value).map(id => ({ id, known: G.moveKnown(m.value, id) })))
// Boons it gave itself, and gold it is running off with
const mBuffs = computed(() => Object.entries(act.value?.mb || {}).map(([id, left]) => ({ id, ...CREATURE_BUFFS[id], left: Math.ceil(left) })))
const mechTip = id => tip(t(`fighting.mechs.${id}.name`), t(`fighting.mechs.${id}.desc`))
const streak = computed(() => state.hunt?.streak || 0)
const party = computed(() => G.partyOf(act.value))
// In a region's endless fights the chosen company waits: shown dimmed so every arena reads the same
const waiting = computed(() => (party.value.length ? [] : G.partyReady()))
const live = computed(() => (void act.value?.live?.t, G.liveStats()))
const NOTE_PARAMS = {
  ability: n => ({ ability: t(`abilities.list.${n.id}`) }),
  phase: n => ({ phase: t(`fighting.phases.${n.id}.name`).toLowerCase() }),
  elite: n => ({ kind: t(`fighting.elites.${n.id}`) }),
  bigCrit: n => ({ dmg: fmt(n.dmg) }),
  mechCharge: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  mechHit: n => ({ mech: t(`fighting.mechs.${n.id}.name`), dmg: fmt(n.dmg) }),
  mechGuarded: n => ({ mech: t(`fighting.mechs.${n.id}.name`), dmg: fmt(n.dmg) }),
  mechBroken: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  mechHealed: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  mechInterrupted: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  mechMissed: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  mechBuff: n => ({ mech: t(`fighting.mechs.${n.id}.name`) }),
  stole: n => ({ gold: fmt(n.gold) }),
  fled: n => ({ gold: fmt(n.gold) }),
  recovered: n => ({ gold: fmt(n.gold) }),
  mercInterrupt: n => ({ name: mercNameOf(n.who) }),
  mercCleanse: n => ({ name: mercNameOf(n.who), status: t(`fighting.statuses.${n.status}.name`).toLowerCase() }),
  mercLevel: n => ({ name: mercNameOf(n.who), n: n.lvl }),
  mercQuest: n => ({ name: mercNameOf(n.who) }),
}
const noteText = n => t(`fighting.notes.${n.kind}`, NOTE_PARAMS[n.kind]?.(n) || {})
const buffs = computed(() => Object.entries(act.value?.hb || {}).map(([id, b]) => ({ id, ...BUFFS[id], left: Math.ceil(b.t) })))

// Bosses speak when the fight begins, at each phase and when they fall. The line stays a moment
// after it is said; with the voices off it simply shows for a while
const talk = ref(null)
let talkId = 0, talkTimer = 0
function hideTalkIn(ms) {
  const id = talk.value?.id
  clearTimeout(talkTimer)
  talkTimer = setTimeout(() => { if (talk.value?.id === id) talk.value = null }, ms)
}
function bossSay(mon, kind) {
  const boss = speakerOf(mon)
  if (!boss || !mayTalk(boss, kind)) return
  const text = t(`bossLines.${boss}.${kind}`, G.journalNames())
  talk.value = { id: ++talkId, text: `“${text}”`, voice: BOSS_VOICES[boss], name: mon.name, icon: mon.icon }
  hideTalkIn(6000 + text.length * 90)
}
watch(() => (alive.value ? speakerOf(m.value) : null), boss => { if (boss) bossSay(m.value, 'intro') }, { immediate: true })

const splats = ref([])
// Blows on screen: the attacker lunges at the other side, the one struck flashes and shakes under a cut,
// a critical hit bursts. Played with the Web Animations API so nothing is rebuilt on each blow
const heroBody = ref(null), monBody = ref(null), heroHit = ref(null), monHit = ref(null)
const cuts = ref([])
const still = () => document.body.classList.contains('fx-minimal') || matchMedia('(prefers-reduced-motion: reduce)').matches
const stacked = () => matchMedia('(max-width: 900px)').matches
function play(el, frames, opts) { if (el?.animate && !still()) el.animate(frames, opts) }
function lunge(el, toward) {
  const v = stacked() ? `translateY(${toward * 14}px)` : `translateX(${toward * 20}px)`
  play(el, [{ transform: 'none' }, { transform: `${v} scale(1.06)`, offset: 0.35 }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,.7,.3,1)' })
}
function struck(el, crit) {
  const d = crit ? 9 : 5
  play(el, [
    { transform: 'none', filter: 'brightness(1)' },
    { transform: `translateX(${-d}px) rotate(-3deg)`, filter: `brightness(${crit ? 2.6 : 1.9}) saturate(.6)`, offset: 0.2 },
    { transform: `translateX(${d}px) rotate(2deg)`, offset: 0.5 },
    { transform: 'none', filter: 'brightness(1)' },
  ], { duration: crit ? 420 : 320, easing: 'ease-out' })
}
function cut(target, crit) {
  if (still()) return
  const c = { id: ++id, target, crit, flip: Math.random() < 0.5 }
  cuts.value.push(c)
  setTimeout(() => (cuts.value = cuts.value.filter(x => x.id !== c.id)), 520)
}
// The creature falls when it dies and comes back with a flash
watch(alive, (now, before) => {
  if (now && before === false) play(monBody.value, [
    { opacity: 0, transform: 'scale(.6) translateY(10px)', filter: 'brightness(3) blur(3px)' },
    { opacity: 1, transform: 'scale(1.06)', filter: 'brightness(1.4) blur(0)', offset: 0.6 },
    { opacity: 1, transform: 'none', filter: 'none' },
  ], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' })
})
const lowHp = computed(() => state.hp > 0 && state.hp / G.maxHp() < 0.3)
let id = 0
let off, offAb, offPhase, offKill

onMounted(() => {
  off = G.on('hit', d => {
    const target = d.who === 'monster' ? 'player' : d.who === 'monster-merc' ? null : 'monster'
    if (!target) return
    // What the number says: damage, a crit, a dodge, a block or a status ticking
    const text = d.dodged ? t('fighting.dodged') : d.evaded ? t('fighting.evaded') : d.crit ? `${d.dmg}!` : d.blocked ? `${d.dmg} · ${t('fighting.blocked')}` : String(d.dmg)
    const merc = d.who === 'merc'
    // Where it pops on the portrait: the hero's own blows near the middle, a companion's to the right,
    // a status ticking to the left, each a little apart so quick hits do not cover one another
    const dx = d.fx ? -30 : merc ? 30 : Math.round(Math.random() * 28 - 14)
    const dy = Math.round(Math.random() * 12 - 6)
    const s = { id: ++id, target, text, miss: !d.dmg && !d.fx, merc, crit: d.crit, fx: d.fx, color: d.fx ? STATUSES[d.fx].color : null, soft: d.dodged || d.evaded || d.blocked, dx, dy }
    splats.value.push(s)
    setTimeout(() => (splats.value = splats.value.filter(x => x.id !== s.id)), 900)
    if (d.fx) return
    if (d.who === 'player') lunge(heroBody.value, 1)
    else if (d.who === 'monster' && !d.mech) lunge(monBody.value, -1)
    if (d.dmg > 0) { struck(target === 'player' ? heroHit.value : monHit.value, d.crit); cut(target, d.crit) }
  })
  offPhase = G.on('bossPhase', d => bossSay(d.monster, d.id))
  offKill = G.on('kill', d => bossSay(d.monster, 'defeat'))
  // An ability's name pops over the hero when it fires
  offAb = G.on('ability', d => {
    const s = { id: ++id, target: 'player', text: t(`abilities.list.${d.id}`), cast: true }
    splats.value.push(s)
    setTimeout(() => (splats.value = splats.value.filter(x => x.id !== s.id)), 1100)
  })
})
onUnmounted(() => { off && off(); offAb && offAb(); offPhase && offPhase(); offKill && offKill(); clearTimeout(talkTimer) })
</script>

<template>
  <div v-if="act && m" class="arena" :class="{ 'is-elite': elite, 'is-boss': m.boss }" :style="elite ? { '--elite': elite.color } : null">
    <div class="embers" aria-hidden="true"><i v-for="n in 12" :key="n" /></div>
    <div class="fighter">
      <!-- The portrait carries everything that happens to the fighter: numbers, casts, a stun -->
      <div class="portrait hero-side" :class="{ stunned: stunned('player'), low: lowHp }">
        <span class="ped" aria-hidden="true"><i /></span>
        <div class="idle"><div ref="heroBody"><div ref="heroHit" class="hit-layer"><ItemTile :icon="state.avatar" :tint="state.tint" size="xl" :tip="false" /></div></div></div>
        <span v-for="c in cuts.filter(x => x.target === 'player')" :key="c.id" class="cut" :class="{ crit: c.crit, flip: c.flip }" aria-hidden="true" />
        <div v-if="stunned('player')" class="stun-ring" aria-hidden="true"><GameIcon v-for="i in 3" :key="i" name="star-swirl" :size="18" /></div>
        <div v-for="s in splats.filter(x => x.target === 'player')" :key="s.id" class="splat" :class="{ miss: s.miss, soft: s.soft, fx: s.fx, cast: s.cast }" :style="splatStyle(s)">{{ s.text }}</div>
      </div>
      <div class="fighter-name">{{ state.name }}</div>
      <div class="bar thick hp-ok"><span class="trail" :style="{ width: (Math.max(0, state.hp) / G.maxHp()) * 100 + '%' }" /><i :style="{ width: (Math.max(0, state.hp) / G.maxHp()) * 100 + '%' }" /></div>
      <div class="small muted tnum" style="margin-top:5px">{{ Math.max(0, state.hp) }} / {{ G.maxHp() }} {{ $t('common.hp') }}</div>
      <div class="bar thin" style="margin-top:8px"><i :style="{ width: (alive ? Math.min(1, act.pTimer / G.attackSpeed()) : 0) * 100 + '%' }" /></div>
      <div class="bar thin energy" style="margin-top:6px" v-tooltip.top="() => help('combat.energy')"><i :style="{ width: ((act.energy || 0) / ENERGY_MAX) * 100 + '%' }" /></div>
      <div v-if="bar.length" class="ab-row">
        <span v-for="b in bar" :key="b.a.id" class="ab-slot" :class="{ ready: b.ready }" v-tooltip.top="abilityTip(b.a)">
          <ItemTile :icon="b.a.icon" tint="#6a4fbf" size="sm" :tip="false" />
          <span v-if="b.cd" class="ab-cd" :style="{ '--p': b.cdPct * 360 + 'deg' }"><b>{{ Math.ceil(b.cd) }}</b></span>
        </span>
      </div>
      <div class="fx-row">
        <span v-for="bf in buffs" :key="bf.id" class="fx" :style="{ '--c': bf.color }" v-tooltip.top="() => tip($t(`abilities.list.${Object.keys(ABILITY_MAP).find(k => ABILITY_MAP[k].buff === bf.id)}`), $t(`abilities.buffs.${bf.id}`, { t: bf.time }))">
          <GameIcon :name="bf.icon" :size="13" />{{ bf.left }}
        </span>
        <span v-for="s in statuses('player')" :key="s.id" class="fx" :style="{ '--c': s.color }" v-tooltip.top="statusTip(s)">
          <GameIcon :name="s.icon" :size="13" />{{ s.left }}<sup v-if="s.n > 1">×{{ s.n }}</sup>
        </span>
      </div>
      <!-- The company at the hero's side -->
      <div v-if="party.length" class="party">
        <span v-for="p in party" :key="p.id" class="party-member" v-tooltip.top="() => tip(mercName(p), $t(`company.roles.${p.role}.desc`), [{ text: $t('company.level', { n: p.lvl }), kind: 'muted' }])">
          <ItemTile :icon="mercIcon(p)" :tint="mercTint(p)" size="sm" :tip="false" />
          <span class="small">{{ mercName(p) }}</span>
        </span>
      </div>
      <div v-else-if="waiting.length" class="party waiting" v-tooltip.top="$t('company.partyWaits')">
        <span v-for="p in waiting" :key="p.id" class="party-member">
          <ItemTile :icon="mercIcon(p)" :tint="mercTint(p)" size="sm" :tip="false" />
          <span class="small">{{ mercName(p) }}</span>
        </span>
        <span class="small faint wait-note"><i class="pi pi-clock" /> {{ $t('company.partyWaitsShort') }}</span>
      </div>
    </div>

    <div class="vs"><span>VS</span></div>

    <div class="fighter">
      <div class="portrait foe-side" :class="{ stunned: alive && stunned('monster'), down: !alive }">
        <span class="ped" aria-hidden="true"><i /></span>
        <div class="idle late"><div ref="monBody" class="foe-body"><div ref="monHit" class="hit-layer">
          <ItemTile :icon="m.icon" :tint="elite ? elite.color : m.boss ? '#c0392b' : '#8a2a32'" size="xl" :tip="false" />
        </div></div></div>
        <span v-for="c in cuts.filter(x => x.target === 'monster')" :key="c.id" class="cut" :class="{ crit: c.crit, flip: c.flip }" aria-hidden="true" />
        <div v-if="alive && stunned('monster')" class="stun-ring" aria-hidden="true"><GameIcon v-for="i in 3" :key="i" name="star-swirl" :size="18" /></div>
        <div v-for="s in splats.filter(x => x.target === 'monster')" :key="s.id" class="splat" :class="{ miss: s.miss, merc: s.merc, crit: s.crit, soft: s.soft, fx: s.fx }" :style="splatStyle(s)">{{ s.text }}</div>
      </div>
      <div class="fighter-name">
        <span v-if="elite" class="elite-tag" v-tooltip.top="() => tip($t('fighting.elite'), $t('fighting.eliteHint', { gold: ELITE_LOOT.gold, drops: ELITE_LOOT.drops }))">{{ $t('fighting.elite') }}</span>
        {{ monsterName }}
      </div>
      <div v-if="phase" class="phase-tag" v-tooltip.top="() => tip($t(`fighting.phases.${phase.id}.name`), $t(`fighting.phases.${phase.id}.desc`))">{{ $t('fighting.phase', { n: act.phase + 1 }) }} · {{ $t(`fighting.phases.${phase.id}.name`) }}</div>
      <div class="bar thick hp"><span class="trail" :style="{ width: (alive ? act.mHp / m.hp : 0) * 100 + '%' }" /><i :style="{ width: (alive ? act.mHp / m.hp : 0) * 100 + '%' }" /></div>
      <div v-if="charge && alive" class="charge" :style="{ '--c': charge.def.color }">
        <div class="row small" style="gap:6px">
          <GameIcon :name="charge.def.icon" :size="14" />
          <b class="grow">{{ $t('fighting.charging', { mech: $t(`fighting.mechs.${charge.id}.name`) }) }}</b>
          <span class="tnum">{{ charge.left.toFixed(1) }} s</span>
        </div>
        <div class="bar thin" style="margin-top:5px"><i :style="{ width: charge.share * 100 + '%' }" /></div>
        <div class="small" style="margin-top:5px">
          <template v-if="charge.def.heal">{{ $t('fighting.breakIt', { v: Math.round(charge.breakShare * 100) }) }}</template>
          <span v-else-if="charge.def.hit" :class="charge.guarded ? 'ok-text' : 'bad-text'">{{ charge.guarded ? $t('fighting.guarded') : $t('fighting.unguarded') }}</span>
        </div>
        <div v-if="charge.def.cut" class="small muted" style="margin-top:3px"><i class="pi pi-bolt" /> {{ $t('fighting.cutIt') }}</div>
      </div>
      <div v-if="act.stolen > 0 && alive" class="charge" style="--c:#e2b65a">
        <div class="row small" style="gap:6px">
          <GameIcon name="robber-hand" :size="14" />
          <b class="grow">{{ $t('fighting.fleeing', { s: Math.max(0, act.flee).toFixed(1), gold: fmt(act.stolen) }) }}</b>
        </div>
        <div class="bar thin" style="margin-top:5px"><i :style="{ width: Math.max(0, act.flee) / FLEE_TIME * 100 + '%' }" /></div>
      </div>
      <div class="small muted tnum" style="margin-top:5px">{{ alive ? `${fmt(act.mHp)} / ${fmt(m.hp)} ${$t('common.hp')}` : $t('combat.respawning') }}</div>
      <div class="bar thin" style="margin-top:8px;--c:#e0554b"><i :style="{ width: (alive ? Math.min(1, act.mTimer / m.speed) : 0) * 100 + '%' }" /></div>
      <div class="fx-row">
        <span v-for="tr in traits" :key="tr" class="trait" v-tooltip.top="traitTip(tr)"><GameIcon :name="TRAITS[tr].icon" :size="12" /> {{ $t(`fighting.traits.${tr}.name`) }}</span>
        <template v-for="mv in mechs" :key="mv.id">
          <span v-if="mv.known" class="trait mech" :style="{ '--c': MECHS[mv.id].color }" v-tooltip.top="mechTip(mv.id)"><GameIcon :name="MECHS[mv.id].icon" :size="12" /> {{ $t(`fighting.mechs.${mv.id}.name`) }}</span>
          <span v-else class="trait" v-tooltip.top="$t('fighting.unknownMoveTip')"><i class="pi pi-question-circle" style="font-size:11px" /> {{ $t('fighting.unknownMove') }}</span>
        </template>
        <span v-for="b in mBuffs" :key="'b' + b.id" class="fx" :style="{ '--c': b.color }" v-tooltip.top="$t(`fighting.creatureBuffs.${b.id}`)">
          <GameIcon :name="b.icon" :size="13" />{{ b.left }}
        </span>
        <span v-for="s in statuses('monster')" :key="s.id" class="fx" :style="{ '--c': s.color }" v-tooltip.top="statusTip(s)">
          <GameIcon :name="s.icon" :size="13" />{{ s.left }}<sup v-if="s.n > 1">×{{ s.n }}</sup>
        </span>
      </div>
    </div>

    <Transition name="say">
      <div v-if="talk" :key="talk.id" class="boss-say">
        <ItemTile :icon="talk.icon" tint="#c0392b" size="sm" :tip="false" />
        <div class="grow">
          <div class="boss-say-name">{{ talk.name }}</div>
          <SpokenText :text="talk.text" :voice="talk.voice" @done="hideTalkIn(3000)" />
        </div>
      </div>
    </Transition>

    <div class="arena-meta">
      <span class="tag" v-tooltip.top="() => tip(stance.name, stance.desc)"><GameIcon :name="stance.icon" :size="12" /> {{ $t(`combat.typeNames.${stance.type}`) }} · {{ stance.name }}</span>
      <span class="tag" v-tooltip.top="() => help('combat.accuracy')">{{ $t('combat.accuracy', { v: pct(G.hitChance(ps.accRoll, mr.defRoll)) }) }}</span>
      <span class="tag" v-tooltip.top="() => help('stats.maxHit')">{{ $t('combat.maxHit', { v: ps.maxHit }) }}</span>
      <span class="tag" v-tooltip.top="() => help('combat.speed')">{{ $t('fighting.speed', { v: +G.attackSpeed().toFixed(1) }) }}</span>
      <span class="tag" v-tooltip.top="() => help('combat.crit')">{{ $t('fighting.critChance', { v: pct(G.critChance()) }) }}</span>
      <span class="tag" v-tooltip.top="() => help('combat.hitsYou')">{{ $t('combat.hitsYou', { v: pct(G.hitChance(mr.accRoll, ps.defRoll)) }) }}</span>
      <span v-if="G.dodgeChance()" class="tag" v-tooltip.top="() => help('combat.dodge')">{{ $t('fighting.dodge', { v: pct(G.dodgeChance()) }) }}</span>
      <span v-if="G.blockChance()" class="tag" v-tooltip.top="() => help('combat.block')">{{ $t('fighting.block', { v: pct(G.blockChance()) }) }}</span>
      <span v-if="m.weak" class="tag" :class="m.weak === G.styleType() ? 'ok' : ''" v-tooltip.top="() => help('combat.weakness')">{{ $t('combat.weakTo', { style: $t(`combat.types.${m.weak}`) }) }}</span>
      <RegionThreat v-if="act.kind === 'area' && REGION_OF[act.target]" :area="REGION_OF[act.target]" />
      <span v-if="G.onTask(m)" class="tag arcane" v-tooltip.top="() => help('combat.task')">{{ $t('combat.taskLeft', { n: state.slayer.task.left }) }}</span>
      <span v-if="dungeon" class="tag arcane">{{ dungeon.name }} · {{ act.room >= dungeon.rooms.length ? $t('combat.boss') : $t('combat.room', { n: act.room + 1, total: dungeon.rooms.length }) }} · {{ $t('combat.clears', { n: act.clears }) }}</span>
      <span v-if="state.prayer" class="tag ok">{{ $t('combat.prayerActive') }}</span>
      <span class="tag gold" v-tooltip.top="() => help('combat.kills')">{{ $t('combat.kills', { n: act.runKills }) }}</span>
      <span v-if="streak" class="tag" :class="{ gold: G.streakBonus() > 0 }" v-tooltip.top="() => help('combat.streak', { best: fmt(state.hunt.best) })"><GameIcon name="flame" :size="12" /> {{ $t('fighting.streak', { n: fmt(streak), v: fmtDec(G.streakBonus() * 100) }) }}</span>
    </div>

    <!-- The fight in numbers, and its notable moments -->
    <div v-if="live" class="live">
      <span v-tooltip.top="() => help('combat.live')" class="live-title">{{ $t('fighting.live.title') }}</span>
      <span><b class="tnum">{{ fmtDec(live.dps) }}</b> {{ $t('fighting.live.dps') }}</span>
      <span><b class="tnum">{{ fmt(live.killsH) }}</b> {{ $t('fighting.live.killsH') }}</span>
      <span><b class="tnum">{{ fmt(live.xpH) }}</b> {{ $t('fighting.live.xpH') }}</span>
      <span><b class="tnum">{{ fmt(live.goldH) }}</b> {{ $t('fighting.live.goldH') }}</span>
      <span><b class="tnum bad-text">{{ fmtDec(live.taken) }}</b> {{ $t('fighting.live.taken') }}</span>
    </div>
    <ul v-if="act.notes?.length" class="notes">
      <li v-for="(n, i) in act.notes" :key="i + '-' + n.at + n.kind"><span class="faint tnum">{{ n.at }} s</span> {{ noteText(n) }}</li>
    </ul>
  </div>
</template>

<style scoped>
.boss-say { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; max-width: 560px; width: 100%; justify-self: center; padding: 8px 12px; border-radius: 12px;
  border: 1px solid color-mix(in srgb, #c0392b 40%, var(--line)); background: color-mix(in srgb, #c0392b 8%, var(--panel)); font-style: italic; color: var(--ink-2); line-height: 1.45; }
.boss-say-name { font-style: normal; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--danger); }
.say-enter-active, .say-leave-active { transition: opacity 0.35s, transform 0.35s; }
.say-enter-from, .say-leave-to { opacity: 0; transform: translateY(4px); }
.fx-row { display: flex; justify-content: center; flex-wrap: wrap; gap: 5px; min-height: 22px; margin-top: 8px; }
.fx { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
  color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 12%, transparent); }
.fx sup { font-size: 9px; }
.trait { display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px; font-size: 11px; color: var(--muted); border: 1px solid var(--line); }
.elite-tag { display: inline-block; margin-inline-end: 4px; padding: 0 7px; border-radius: 6px; font-family: var(--font); font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
  text-transform: uppercase; color: #1a1206; background: var(--elite); vertical-align: middle; }
.is-elite { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--elite) 55%, transparent), 0 0 40px -18px var(--elite); }
.splat.crit { background: linear-gradient(135deg, #f8e3a8, #e2b65a 50%, #a87a2a); color: #1a1206; font-size: 19px; }
.splat.soft { background: #2a3550; font-size: 13px; }
.energy { --c: #a98bff; }
.trait.mech { color: var(--c); border-color: color-mix(in srgb, var(--c) 45%, transparent); }
.charge { margin-top: 8px; padding: 8px 10px; border-radius: 10px; text-align: start; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 50%, transparent);
  background: color-mix(in srgb, var(--c) 10%, transparent); animation: chargePulse 1s ease-in-out infinite; }
.charge .bar > i { background: var(--c); }
@keyframes chargePulse { 50% { box-shadow: 0 0 18px -6px var(--c); } }
:root[data-motion='reduce'] .charge { animation: none; }
.phase-tag { display: inline-block; margin-top: -2px; margin-bottom: 6px; padding: 1px 8px; border-radius: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #fff; background: #b3202a; }
.live { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; font-size: 12.5px; color: var(--muted); padding-top: 10px; border-top: 1px solid var(--line); }
.live b { color: var(--ink); }
.live-title { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold); cursor: help; }
.party { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.party.waiting { opacity: 0.55; filter: grayscale(0.4); }
.wait-note { flex-basis: 100%; }
.party-member { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 3px; border-radius: 10px; background: var(--tint-1); border: 1px solid var(--line); }
.notes { grid-column: 1 / -1; list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; font-size: 12px; color: var(--ink-2); max-width: 520px; justify-self: center; width: 100%; }
.notes li { display: flex; gap: 8px; }
.ab-row { display: flex; justify-content: center; gap: 6px; margin-top: 8px; }
.ab-slot { position: relative; opacity: 0.55; transition: opacity 0.2s; }
.ab-slot.ready { opacity: 1; filter: drop-shadow(0 0 6px #a98bff); }
.ab-cd { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 10px; font-size: 12px; color: #fff;
  background: conic-gradient(rgba(10, 8, 20, 0.75) var(--p), rgba(10, 8, 20, 0.25) 0); }
.portrait { position: relative; width: 92px; margin: 0 auto; }
.splat { margin-left: var(--dx, 0px); top: calc(18px + var(--dy, 0px)); }
.splat.merc { left: 50%; font-size: 13.5px; min-width: 28px; padding: 2px 7px; top: calc(40px + var(--dy, 0px)); }
.splat.cast { background: linear-gradient(135deg, #8b6dff, #5b3fbf); font-size: 13px; top: -16px; margin-left: 0; white-space: nowrap; animation-duration: 1.1s; }
.splat.fx { font-size: 13px; min-width: 26px; padding: 2px 7px; top: 58px; color: #10121a; }
/* Stunned: the portrait dims and stars circle over it */
.portrait.stunned :deep(.tile) { filter: grayscale(0.55) brightness(0.7); transition: filter 0.2s; }
.stun-ring { position: absolute; left: 50%; top: -14px; width: 76px; height: 26px; margin-left: -38px; pointer-events: none; z-index: 1; color: #f6dc9a;
  filter: drop-shadow(0 0 4px rgba(246, 220, 154, 0.8)); }
.stun-ring :deep(svg) { position: absolute; top: 4px; left: 29px; animation: orbit 1.2s linear infinite; }
.stun-ring :deep(svg:nth-child(2)) { animation-delay: -0.4s; }
.stun-ring :deep(svg:nth-child(3)) { animation-delay: -0.8s; }
@keyframes orbit {
  0% { transform: translate(-30px, 0) scale(0.85); opacity: 0.75; }
  25% { transform: translate(0, 7px) scale(1.2); opacity: 1; }
  50% { transform: translate(30px, 0) scale(0.85); opacity: 0.75; }
  75% { transform: translate(0, -6px) scale(0.6); opacity: 0.4; }
  100% { transform: translate(-30px, 0) scale(0.85); opacity: 0.75; }
}
:root[data-motion='reduce'] .stun-ring :deep(svg) { animation: none; }
@media (prefers-reduced-motion: reduce) { .stun-ring :deep(svg) { animation: none; } }
/* ---------- the stage: a warm light on the hero's side, a red one on the creature's, embers rising ---------- */
.arena { --hero-c: var(--gold); --foe-c: #e0554b; isolation: isolate;
  background: radial-gradient(420px 260px at 22% 30%, color-mix(in srgb, var(--hero-c) 11%, transparent), transparent 70%),
    radial-gradient(420px 260px at 78% 30%, color-mix(in srgb, var(--foe-c) 14%, transparent), transparent 70%),
    linear-gradient(180deg, transparent 55%, rgba(0, 0, 0, 0.18)), var(--arena-bg); }
.arena.is-elite { --foe-c: var(--elite); }
.arena.is-boss { --foe-c: #ff3b3b; }
.arena > :not(.embers) { position: relative; z-index: 1; }
.embers { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.embers i { position: absolute; bottom: -8px; left: var(--x); width: var(--s, 3px); height: var(--s, 3px); border-radius: 50%; opacity: 0;
  background: var(--c, var(--foe-c)); box-shadow: 0 0 6px 1px var(--c, var(--foe-c)); animation: ember var(--d, 9s) linear infinite; animation-delay: var(--w, 0s); }
.embers i:nth-child(odd) { --c: var(--hero-c); }
.embers i:nth-child(1) { --x: 6%; --d: 10s; --w: -2s; } .embers i:nth-child(2) { --x: 14%; --d: 8s; --w: -6s; --s: 2px; }
.embers i:nth-child(3) { --x: 23%; --d: 11s; --w: -4s; } .embers i:nth-child(4) { --x: 31%; --d: 9s; --w: -1s; --s: 2px; }
.embers i:nth-child(5) { --x: 40%; --d: 12s; --w: -8s; } .embers i:nth-child(6) { --x: 52%; --d: 10s; --w: -3s; --s: 2px; }
.embers i:nth-child(7) { --x: 60%; --d: 9s; --w: -7s; } .embers i:nth-child(8) { --x: 68%; --d: 11s; --w: -5s; --s: 4px; }
.embers i:nth-child(9) { --x: 76%; --d: 8s; --w: -2s; --s: 2px; } .embers i:nth-child(10) { --x: 84%; --d: 12s; --w: -9s; }
.embers i:nth-child(11) { --x: 91%; --d: 10s; --w: -4s; --s: 2px; } .embers i:nth-child(12) { --x: 97%; --d: 9s; --w: -6s; }
@keyframes ember {
  0% { transform: translate(0, 0); opacity: 0; }
  12% { opacity: 0.7; }
  50% { transform: translate(14px, -190px); }
  80% { opacity: 0.35; }
  100% { transform: translate(-6px, -380px); opacity: 0; }
}
:root[data-theme="light"] .embers i { box-shadow: none; opacity: 0.5; }

/* ---------- the fighters: a rune circle under each, a slow breath, the creature falling and returning ---------- */
.portrait { --side: var(--hero-c); }
.portrait.foe-side { --side: var(--foe-c); }
.ped { position: absolute; left: 50%; top: 24px; width: 132px; height: 132px; margin-left: -66px; border-radius: 50%; pointer-events: none; z-index: -1;
  transform: rotateX(76deg); background: radial-gradient(closest-side, color-mix(in srgb, var(--side) 30%, transparent), transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--side) 35%, transparent), 0 0 24px -4px var(--side); }
.ped i { position: absolute; inset: 12px; border-radius: 50%; border: 2px dashed color-mix(in srgb, var(--side) 55%, transparent); animation: spin 22s linear infinite; }
.foe-side .ped i { animation-direction: reverse; }
@keyframes spin { to { transform: rotate(360deg); } }
.idle { animation: breathe 3.6s ease-in-out infinite; }
.idle.late { animation-delay: -1.8s; }
@keyframes breathe { 50% { transform: translateY(-4px); } }
.hit-layer :deep(.tile) { box-shadow: 0 14px 30px -12px var(--side), 0 0 0 1px color-mix(in srgb, var(--side) 25%, transparent); }
.foe-body { transition: opacity 0.4s, transform 0.4s, filter 0.4s; }
.portrait.down .foe-body { opacity: 0.22; transform: translateY(8px) scale(0.88); filter: grayscale(1); }
.portrait.down .ped { opacity: 0.35; }
.portrait.down .idle { animation-play-state: paused; }
/* Low health: the hero's circle and portrait pulse red */
.portrait.low { --side: #ff4d5e; }
.portrait.low .hit-layer :deep(.tile) { animation: danger 1.1s ease-in-out infinite; }
@keyframes danger { 50% { box-shadow: 0 0 0 2px rgba(255, 77, 94, 0.55), 0 0 26px -2px #ff4d5e; } }

/* ---------- a cut across whoever is struck; a critical hit adds a burst ---------- */
.cut { position: absolute; left: 50%; top: 46px; width: 110px; height: 4px; margin: -2px 0 0 -55px; border-radius: 4px; pointer-events: none; z-index: 2;
  background: linear-gradient(90deg, transparent, #fff 45%, color-mix(in srgb, var(--side) 60%, #fff) 60%, transparent);
  box-shadow: 0 0 12px 2px color-mix(in srgb, var(--side) 70%, transparent); transform: rotate(-35deg) scaleX(0); animation: slash 0.45s cubic-bezier(.2,.8,.2,1) forwards; }
.cut.flip { --r: 35deg; transform: rotate(35deg) scaleX(0); }
@keyframes slash {
  0% { transform: rotate(var(--r, -35deg)) scaleX(0); opacity: 1; }
  40% { transform: rotate(var(--r, -35deg)) scaleX(1); opacity: 1; }
  100% { transform: rotate(var(--r, -35deg)) scaleX(1.1) translateY(4px); opacity: 0; }
}
.cut.crit { height: 6px; width: 140px; margin-left: -70px; }
.cut.crit::after { content: ''; position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
  border: 3px solid #ffe3a3; box-shadow: 0 0 22px 4px rgba(255, 210, 120, 0.6), inset 0 0 18px rgba(255, 210, 120, 0.5); animation: burst 0.45s ease-out forwards; }
@keyframes burst { from { transform: scale(0.2); opacity: 1; } to { transform: scale(1.15); opacity: 0; } }

/* ---------- numbers: rounded, lit, a pop and a soft float; criticals louder ---------- */
.splat { border-radius: 999px; padding: 3px 11px; border: 1px solid rgba(255, 255, 255, 0.28); text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
  background: linear-gradient(180deg, #ef4b55, #a3141f); box-shadow: 0 6px 16px -4px rgba(163, 20, 31, 0.7); animation-name: pop-float; font-variant-numeric: tabular-nums; }
.splat.miss { background: linear-gradient(180deg, #4b84d6, #24508f); box-shadow: 0 6px 16px -6px rgba(36, 80, 143, 0.8); }
.splat.merc { background: linear-gradient(180deg, #8a62e6, #5432a8); }
.splat.soft { background: linear-gradient(180deg, #3d4a6b, #263049); }
.splat.crit { animation-name: pop-crit; border-color: rgba(255, 255, 255, 0.6); text-shadow: none; box-shadow: 0 0 22px -2px rgba(255, 200, 90, 0.85); }
@keyframes pop-float {
  0% { opacity: 0; transform: translate(-50%, 10px) scale(0.5); }
  14% { opacity: 1; transform: translate(-50%, -2px) scale(1.2); }
  26% { transform: translate(-50%, 0) scale(1); }
  72% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, -30px) scale(0.92); }
}
@keyframes pop-crit {
  0% { opacity: 0; transform: translate(-50%, 8px) scale(0.4) rotate(-8deg); }
  16% { opacity: 1; transform: translate(-50%, -6px) scale(1.45) rotate(3deg); }
  30% { transform: translate(-50%, -2px) scale(1.15) rotate(0); }
  75% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, -36px) scale(1); }
}

/* ---------- health bars keep a pale trail of the damage just taken ---------- */
.bar.thick { overflow: hidden; }
.bar.thick > i { position: relative; z-index: 1; }
.trail { position: absolute; left: 0; top: 0; bottom: 0; border-radius: inherit; background: rgba(255, 240, 220, 0.55); transition: width 0.6s cubic-bezier(.4,0,.2,1) 0.35s; }
:root[data-theme="light"] .trail { background: rgba(120, 60, 40, 0.3); }
/* Timers glow at their tip */
.fighter .bar.thin > i { box-shadow: 0 0 8px -1px var(--c, var(--gold)); }

/* ---------- the VS between them: a ringed seal with a thin line through it ---------- */
.vs { position: relative; width: 62px; height: 62px; margin: 46px auto 0; display: grid; place-items: center; opacity: 1; }
.vs::before { content: ''; position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(from 0deg, var(--hero-c), transparent 30%, var(--foe-c) 50%, transparent 80%, var(--hero-c));
  -webkit-mask: radial-gradient(closest-side, transparent calc(100% - 2px), #000 calc(100% - 1px)); mask: radial-gradient(closest-side, transparent calc(100% - 2px), #000 calc(100% - 1px));
  animation: spin 8s linear infinite; }
.vs::after { content: ''; position: absolute; left: 50%; top: -40px; bottom: -40px; width: 1px; margin-left: -0.5px; z-index: -1;
  background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--gold) 45%, transparent), transparent); }
.vs span { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; font-size: 19px; letter-spacing: 0.04em; color: var(--gold-hi);
  background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--gold) 22%, var(--panel-solid)), var(--panel-solid));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 35%, transparent), 0 0 24px -6px var(--gold); animation: seal 3.2s ease-in-out infinite; }
@keyframes seal { 50% { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 55%, transparent), 0 0 30px -2px var(--gold); } }
@media (max-width: 900px) {
  .vs { margin: 4px auto; width: 52px; height: 52px; }
  .vs span { width: 40px; height: 40px; font-size: 16px; }
  .vs::after { top: 50%; bottom: auto; left: -60px; right: -60px; width: auto; height: 1px; margin: 0;
    background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--gold) 45%, transparent), transparent); }
}

/* ---------- quieter settings ---------- */
:global(body.fx-reduced) .embers, :global(body.fx-minimal) .embers { display: none; }
:global(body.fx-reduced) .idle, :global(body.fx-reduced) .ped i, :global(body.fx-reduced) .vs::before, :global(body.fx-reduced) .vs span { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .embers { display: none; }
  .idle, .ped i, .vs::before, .vs span, .portrait.low .hit-layer :deep(.tile) { animation: none; }
}
</style>
