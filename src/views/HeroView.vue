<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useConfirm } from '../ui/arcane/compat/confirm'
import { SET_OF } from '../game/data/sets.js'
import { findAction } from '../game/data/actions.js'
import Tabs from '../ui/arcane/compat/Tabs.vue'
import TabList from '../ui/arcane/compat/TabList.vue'
import Tab from '../ui/arcane/compat/Tab.vue'
import TabPanels from '../ui/arcane/compat/TabPanels.vue'
import TabPanel from '../ui/arcane/compat/TabPanel.vue'
import Badge from '../ui/arcane/compat/Badge.vue'
import Button from '../ui/arcane/compat/Button.vue'
import { G, state } from '../game/engine.js'
import { SKILLS } from '../game/data/skills.js'
import { ITEMS, SLOTS, STAT_LABELS } from '../game/data/items.js'
import { BLESSINGS } from '../game/data/progression.js'
import { ROLES, DIFFICULTIES, TOOL_TYPES } from '../game/data/character.js'
import { DRINKS } from '../game/data/tavern.js'
import { PRAYERS, GRACE_SPEED } from '../game/data/extras.js'
import { fmt, fmtTime, fmtClock, fmtHour } from '../game/format.js'
import { tm } from '../i18n/index.js'
import GameIcon from '../components/GameIcon.vue'
import HelpTip from '../components/HelpTip.vue'
import { itemTip } from '../ui/tips.js'
import ItemTile from '../components/ItemTile.vue'
import AttributesPanel from '../components/AttributesPanel.vue'
import TalentsPanel from '../components/TalentsPanel.vue'
import SetBonuses from '../components/SetBonuses.vue'
import CombatStats from '../components/CombatStats.vue'
import AppearanceDialog from '../components/AppearanceDialog.vue'
import ShareCard from '../components/ShareCard.vue'

const tab = ref('overview')
const { t } = useI18n()
const confirm = useConfirm()

// Taking gear off asks first, and says what is lost: combat bonuses, set bonuses or the action in progress
function setLoss(id) {
  const set = SET_OF[id]
  if (!set) return null
  const worn = G.setPieces(set)
  return set.bonuses.some(b => worn >= b.n && worn - 1 < b.n) ? set : null
}
function ask(header, lines, onAccept) {
  confirm.require({
    header, message: lines.join(' '), icon: 'pi pi-question-circle',
    acceptLabel: t('hero.unequip'), rejectLabel: t('common.cancel'), rejectProps: { severity: 'secondary', outlined: true },
    accept: onAccept,
  })
}
function askUnequip(slot) {
  const id = state.equipment[slot]
  const lines = [t('hero.unequipMessage', { item: ITEMS[id].name })]
  if (state.activity?.type === 'combat') lines.push(t('hero.unequipCombat'))
  const set = setLoss(id)
  if (set) lines.push(t('hero.unequipSet', { set: set.name }))
  ask(t('hero.unequipTitle', { slot: SLOTS[slot].name }), lines, () => G.unequip(slot))
}
function askUnequipTool(type) {
  const id = state.tools[type]
  const lines = [t('hero.unequipMessage', { item: ITEMS[id].name })]
  const act = state.activity
  const action = act?.type === 'skill' ? findAction(act.skill, act.action) : null
  const busy = action?.tool?.type === type
  if (busy) lines.push(t('hero.unequipToolBusy', { action: action.name }))
  ask(t('hero.unequipTitle', { slot: TOOL_TYPES[type].name }), lines, () => { if (busy) G.stop(); G.unequipTool(type) })
}
const appearance = ref(false)
const sharing = ref(false)
const b = computed(() => G.bonuses())
const activeBlessings = computed(() => BLESSINGS.filter(x => G.blessed(x.id)))
const drink = computed(() => (state.tavern.drink ? DRINKS.find(d => d.id === state.tavern.drink.id) : null))
const prayer = computed(() => PRAYERS.find(p => p.id === state.prayer) || null)
const ev = computed(() => G.currentEvent())
const anyEffect = computed(() => !!state.omens.boon || activeBlessings.value.length || state.buffs.potion || state.buffs.elixir > 0 || drink.value || prayer.value || (ev.value && state.event) || state.grace)
const sets = computed(() => G.activeSets().filter(x => x.worn >= x.set.bonuses[0].n))
const statRows = computed(() => Object.entries(STAT_LABELS).map(([k, l]) => ({ k, l, v: k === 'mDmg' ? `+${Math.round(b.value[k] * 100)}%` : `+${b.value[k]}` })))
const role = computed(() => ROLES[state.role])
const diff = computed(() => DIFFICULTIES[state.difficulty])
// Translated once per new entry, not on every tick the screen redraws
const diary = computed(() => state.log.slice(0, 60).map(l => ({ icon: l.icon, text: tm(l), hour: fmtHour(l.t) })))
// The paper doll: half the gear slots on each side of the portrait
const LEFT = ['head', 'amulet', 'body', 'legs']
const RIGHT = ['cape', 'weapon', 'shield', 'ammo']
// The lower half of the overview: the hero's record, or the latest entries of the diary
const side = ref('record')
</script>

<template>
  <div class="sheet">
    <!-- The stage: the hero in the middle, their gear around them like a paper doll -->
    <section class="stage">
      <div class="doll left">
        <template v-for="slot in LEFT" :key="slot">
          <button v-if="state.equipment[slot]" class="gear filled" v-tooltip.right="() => itemTip(state.equipment[slot], $t('hero.clickToRemove'))" @click="askUnequip(slot)">
            <ItemTile :item="state.equipment[slot]" size="md" :tip="false" :qty="ITEMS[state.equipment[slot]].stackEquip ? G.qty(state.equipment[slot]) : null" />
            <span class="gear-txt"><small>{{ SLOTS[slot].name }}</small><b>{{ ITEMS[state.equipment[slot]].name }}<i v-if="G.enchantLevel(slot)" class="ench"> +{{ G.enchantLevel(slot) }}</i></b></span>
          </button>
          <div v-else class="gear"><ItemTile :icon="SLOTS[slot].icon" size="md" empty :tip="false" /><span class="gear-txt"><small>{{ SLOTS[slot].name }}</small><b class="faint">{{ $t('hero.empty') }}</b></span></div>
        </template>
      </div>

      <div class="centre">
        <div class="portrait" :style="{ '--t': state.tint }">
          <span class="halo" aria-hidden="true" />
          <ItemTile :icon="state.avatar" :tint="state.tint" size="xl" :tip="false" />
          <span class="lvl" v-tooltip.top="$t('hero.heroLevel')">{{ G.heroLevel() }}</span>
        </div>
        <h1 class="name">{{ state.name }}</h1>
        <div v-if="G.heroTitle()" class="title">{{ G.heroTitle().name }}</div>
        <div class="tags">
          <span class="tag" :style="{ color: role.color }"><GameIcon :name="role.icon" :size="13" /> {{ role.name }}</span>
          <span class="tag" :style="{ color: G.race().color }" v-tooltip.top="$t(`races.${G.raceId()}.trait`) + ': ' + $t(`races.${G.raceId()}.traitText`)"><GameIcon :name="G.race().icon" :size="13" /> {{ G.race().name }}</span>
          <span class="tag hue" :style="{ '--hue': diff.color }">{{ diff.name }}</span>
          <span v-if="state.integrity?.status === 'creator'" class="tag gold" v-tooltip.top="$t('integrity.creatorHint')"><GameIcon name="quill-ink" :size="13" /> {{ $t('integrity.creator') }}</span>
          <span v-else-if="state.integrity?.status === 'altered'" class="tag bad" v-tooltip.top="$t('integrity.alteredHint')"><GameIcon name="broken-shield" :size="13" /> {{ $t('integrity.altered') }}</span>
        </div>
        <div class="meters">
          <div class="meter"><span class="m-lbl">{{ $t('stats.hitpoints') }}</span><div class="bar hp-ok thick"><i :style="{ width: (Math.max(0, state.hp) / G.maxHp()) * 100 + '%' }" /></div><span class="m-val tnum">{{ Math.max(0, state.hp) }}/{{ G.maxHp() }}</span></div>
          <div class="meter"><span class="m-lbl">{{ $t('hero.heroLevel') }}</span><div class="bar thick"><i :style="{ width: G.heroProgress() * 100 + '%' }" /></div><span class="m-val tnum">{{ Math.round(G.heroProgress() * 100) }}%</span></div>
        </div>
        <div class="big-stats">
          <div><b class="tnum">{{ G.combatLevel() }}</b><span>{{ $t('stats.combatLevel') }}</span></div>
          <div><b class="tnum">{{ G.totalLevel() }}</b><span>{{ $t('stats.totalLevel') }}</span></div>
          <div><b class="tnum">{{ G.questsDone() }}</b><span>{{ $t('hero.quests') }}</span></div>
        </div>
        <div class="row" style="justify-content:center;gap:6px">
          <Button :label="$t('cosmetics.edit')" icon="pi pi-palette" size="small" severity="secondary" @click="appearance = true" />
          <Button :label="$t('share.button')" icon="pi pi-image" size="small" severity="secondary" @click="sharing = true" />
        </div>
        <AppearanceDialog v-model:visible="appearance" />
        <ShareCard v-model:visible="sharing" />
      </div>

      <div class="doll right">
        <template v-for="slot in RIGHT" :key="slot">
          <button v-if="state.equipment[slot]" class="gear filled" v-tooltip.left="() => itemTip(state.equipment[slot], $t('hero.clickToRemove'))" @click="askUnequip(slot)">
            <ItemTile :item="state.equipment[slot]" size="md" :tip="false" :qty="ITEMS[state.equipment[slot]].stackEquip ? G.qty(state.equipment[slot]) : null" />
            <span class="gear-txt"><small>{{ SLOTS[slot].name }}</small><b>{{ ITEMS[state.equipment[slot]].name }}<i v-if="G.enchantLevel(slot)" class="ench"> +{{ G.enchantLevel(slot) }}</i></b></span>
          </button>
          <div v-else class="gear"><ItemTile :icon="SLOTS[slot].icon" size="md" empty :tip="false" /><span class="gear-txt"><small>{{ SLOTS[slot].name }}</small><b class="faint">{{ $t('hero.empty') }}</b></span></div>
        </template>
      </div>

      <!-- Tools, along the foot of the stage -->
      <div class="tools">
        <span class="tools-lbl">{{ $t('hero.tools') }} <HelpTip k="sections.tools" /></span>
        <template v-for="(t, type) in TOOL_TYPES" :key="type">
          <button v-if="state.tools[type]" class="tool filled" v-tooltip.top="() => itemTip(state.tools[type], $t('hero.clickToRemove'))" @click="askUnequipTool(type)">
            <ItemTile :item="state.tools[type]" size="sm" :tip="false" /><span class="tool-tier">{{ G.toolTier(type) }}</span>
          </button>
          <span v-else class="tool" v-tooltip.top="t.name + ' · ' + $t('hero.noTool')"><ItemTile :icon="t.icon" size="sm" empty :tip="false" /></span>
        </template>
      </div>
    </section>

    <!-- What the hero can grow: skills, attributes and talents -->
    <Tabs v-model:value="tab">
      <TabList>
        <Tab value="overview"><GameIcon name="crossed-swords" :size="15" /> {{ $t('hero.tabs.overview') }}</Tab>
        <Tab value="attributes"><GameIcon name="muscle-up" :size="15" /> {{ $t('hero.tabs.attributes') }} <Badge v-if="G.attrPoints()" :value="G.attrPoints()" size="small" style="margin-inline-start:6px" /></Tab>
        <Tab value="talents"><GameIcon name="star-formation" :size="15" /> {{ $t('hero.tabs.talents') }} <Badge v-if="G.talentPoints()" :value="G.talentPoints()" severity="info" size="small" style="margin-inline-start:6px" /></Tab>
      </TabList>
      <TabPanels style="background:transparent;padding:18px 0 0">
        <TabPanel value="overview">
          <div class="lower">
            <div>
              <div class="section-title" style="margin-top:0">{{ $t('hero.skills') }} <HelpTip k="sections.skills" /></div>
              <div class="skills-grid">
                <router-link v-for="(s, id) in SKILLS" :key="id" :to="'/skill/' + id" class="skill-card" :class="{ maxed: G.level(id) >= 99 }" :style="{ '--c': s.color }">
                  <ItemTile :icon="s.icon" :tint="s.color" size="md" :tip="false" />
                  <div class="grow" style="min-width:0">
                    <div class="sk-name">{{ s.name }}</div>
                    <div class="bar thin"><i :style="{ width: G.levelProgress(id) * 100 + '%' }" /></div>
                  </div>
                  <span class="sk-lvl tnum">{{ G.level(id) }}</span>
                  <span v-if="G.prestigeOf(id)" class="sk-prest" v-tooltip.top="$t('prestige.button')"><GameIcon name="sparkles" :size="11" />{{ G.prestigeOf(id) }}</span>
                </router-link>
              </div>
            </div>

            <aside class="stack">
              <div v-if="anyEffect" class="panel pad">
                <h3 class="panel-title"><GameIcon name="sparkles" /> {{ $t('hero.activeEffects') }} <HelpTip k="sections.effects" /></h3>
                <div class="row wrap">
                  <span v-for="bl in activeBlessings" :key="bl.id" class="tag gold"><GameIcon :name="bl.icon" :size="13" /> {{ bl.name }} · {{ fmtClock(state.blessings[bl.id]) }}</span>
                  <span v-if="state.buffs.potion" class="tag arcane"><GameIcon name="round-potion" :size="13" /> {{ ITEMS[state.buffs.potion.id].name }} · {{ fmtClock(state.buffs.potion.t) }}</span>
                  <span v-if="drink" class="tag gold"><GameIcon :name="drink.icon" :size="13" /> {{ drink.name }} · {{ fmtClock(state.tavern.drink.t) }}</span>
                  <span v-if="prayer" class="tag ok"><GameIcon :name="prayer.icon" :size="13" /> {{ $t('hero.inCombat', { name: prayer.name }) }}</span>
                  <span v-if="state.omens.boon" class="tag ok"><GameIcon name="sparkles" :size="13" /> {{ $t(`omens.boons.${state.omens.boon.id}.name`) }} · {{ fmtClock(state.omens.boon.t) }}</span>
                  <span v-if="ev && state.event" class="tag arcane"><GameIcon :name="ev.icon" :size="13" /> {{ ev.name }} · {{ fmtClock(state.event.t) }}</span>
                  <span v-if="state.grace" class="tag ok"><GameIcon name="star-swirl" :size="13" /> {{ $t('hero.grace', { v: Math.round(state.grace * GRACE_SPEED * 100) }) }}</span>
                  <span v-if="state.buffs.elixir > 0" class="tag gold"><GameIcon name="bubbling-flask" :size="13" /> {{ $t('hero.elixir') }} · {{ fmtClock(state.buffs.elixir) }}</span>
                </div>
              </div>

              <CombatStats />

              <div class="panel pad">
                <h3 class="panel-title"><GameIcon name="checked-shield" /> {{ $t('hero.gearBonuses') }}</h3>
                <div class="bonus-grid">
                  <div v-for="r in statRows" :key="r.k" class="bonus"><b class="tnum">{{ r.v }}</b><span>{{ r.l }} <HelpTip :k="'stats.' + r.k" /></span></div>
                </div>
                <template v-if="sets.length">
                  <div class="section-title" style="margin:18px 0 10px">{{ $t('sets.title') }} <HelpTip k="sections.sets" /></div>
                  <div class="stack" style="gap:8px"><SetBonuses v-for="x in sets" :key="x.set.id" :set="x.set" pieces /></div>
                </template>
              </div>

              <div class="panel pad">
                <div class="seg">
                  <button :class="{ on: side === 'record' }" @click="side = 'record'"><GameIcon name="scroll-unfurled" :size="14" /> {{ $t('hero.chronicle') }}</button>
                  <button :class="{ on: side === 'diary' }" @click="side = 'diary'"><GameIcon name="quill-ink" :size="14" /> {{ $t('hero.diary') }}</button>
                </div>
                <template v-if="side === 'record'">
                  <div class="kv"><span>{{ $t('hero.playTime') }}</span><b>{{ fmtTime(state.stats.playTime) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.actions') }}</span><b>{{ fmt(state.stats.actions) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.harvests') }}</span><b>{{ fmt(state.stats.harvests || 0) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.kills') }}</span><b>{{ fmt(state.stats.kills) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.deaths') }}</span><b>{{ fmt(state.stats.deaths) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.goldEarned') }}</span><b class="gold-text">{{ fmt(state.stats.goldEarned) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.towerBest') }}</span><b>{{ $t('tower.floorN', { n: state.tower.best }) }}</b></div>
                  <div class="kv"><span>{{ $t('hero.maxMastery') }}</span><b>{{ G.maxMastery() }}</b></div>
                  <div class="kv"><span>{{ $t('hero.offlineCap') }} <HelpTip k="hero.offline" /></span><b>{{ $t('time.hours', { n: +G.offlineCapHours().toFixed(1) }) }}</b></div>
                </template>
                <div v-else class="diary">
                  <div v-for="(l, i) in diary" :key="i" class="diary-row"><GameIcon :name="l.icon" :size="16" /><span class="grow">{{ l.text }}</span><span class="faint small tnum">{{ l.hour }}</span></div>
                  <div v-if="!state.log.length" class="muted small">{{ $t('hero.diaryEmpty') }}</div>
                </div>
              </div>
            </aside>
          </div>
        </TabPanel>
        <TabPanel value="attributes"><AttributesPanel /></TabPanel>
        <TabPanel value="talents"><TalentsPanel /></TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<style scoped>
.sheet { display: flex; flex-direction: column; gap: 20px; }
/* ---------- the stage ---------- */
.stage { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 360px) minmax(0, 1fr); gap: 18px; align-items: center; padding: 26px 24px 18px; border-radius: 26px; overflow: hidden;
  background: radial-gradient(60% 90% at 50% 30%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 70%), var(--panel); border: 1px solid var(--line);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), var(--shadow); }
.stage::before { content: ''; position: absolute; left: 50%; top: 52%; width: 520px; height: 520px; max-width: 120%; transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none;
  border: 1px dashed color-mix(in srgb, var(--gold) 22%, transparent); box-shadow: inset 0 0 0 60px color-mix(in srgb, var(--gold) 3%, transparent); }
.doll { display: flex; flex-direction: column; gap: 12px; position: relative; z-index: 1; }
.doll.right { align-items: stretch; }
.gear { display: flex; align-items: center; gap: 12px; padding: 8px 12px 8px 8px; border-radius: 16px; min-width: 0; color: inherit; font: inherit; text-align: start;
  background: var(--tint-1); border: 1px dashed var(--tint-border); }
.doll.right .gear { flex-direction: row-reverse; text-align: end; padding: 8px 8px 8px 12px; }
.gear.filled { border-style: solid; border-color: var(--line); cursor: pointer; background: var(--tint-2); transition: border-color 0.2s, transform 0.2s; }
.gear.filled:hover { border-color: color-mix(in srgb, var(--danger) 60%, transparent); transform: translateY(-2px); }
.gear-txt { display: flex; flex-direction: column; min-width: 0; }
.gear-txt small { font-size: 10.5px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
.gear-txt b { font-weight: 600; font-size: 13.5px; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ench { color: var(--violet); font-style: normal; }
.centre { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; }
.portrait { position: relative; display: grid; place-items: center; width: 150px; height: 150px; }
.portrait :deep(.tile) { transform: scale(1.55); }
.halo { position: absolute; inset: -6px; border-radius: 50%; background: conic-gradient(from 0deg, transparent, color-mix(in srgb, var(--t) 60%, var(--gold)), transparent 40%, color-mix(in srgb, var(--gold) 70%, transparent), transparent 80%);
  -webkit-mask: radial-gradient(circle, transparent 62%, #000 63%, #000 67%, transparent 68%); mask: radial-gradient(circle, transparent 62%, #000 63%, #000 67%, transparent 68%); animation: spin 14s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.lvl { position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%); min-width: 44px; padding: 3px 12px; font: 800 16px var(--font); color: #2a1a05; background: var(--gold-grad); border-radius: 99px;
  box-shadow: 0 0 0 3px var(--bg), 0 0 18px -4px var(--gold); }
.name { margin: 6px 0 0; font-family: var(--font-display); font-weight: 400; font-size: 30px; line-height: 1.05; }
.title { font-family: var(--font-display); font-size: 14px; letter-spacing: 0.06em; color: var(--gold-hi); margin-top: -4px; }
.tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.meters { width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.meter { display: grid; grid-template-columns: 90px 1fr 60px; align-items: center; gap: 8px; font-size: 12.5px; }
.m-lbl { color: var(--muted); text-align: start; }
.m-val { text-align: end; font-weight: 700; }
.big-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; width: 100%; margin: 6px 0 4px; }
.big-stats div { padding: 8px 4px; border-radius: 14px; background: var(--tint-2); border: 1px solid var(--line); display: flex; flex-direction: column; }
.big-stats b { font-family: var(--font-display); font-weight: 400; font-size: 24px; color: var(--gold-hi); line-height: 1.1; }
.big-stats span { font-size: 11px; color: var(--muted); }
.tools { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px; margin-top: 6px; padding-top: 14px; border-top: 1px solid var(--line); position: relative; z-index: 1; }
.tools-lbl { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--muted); margin-inline-end: 6px; }
.tool { position: relative; display: inline-grid; border: 0; background: none; padding: 0; cursor: default; }
.tool.filled { cursor: pointer; }
.tool.filled:hover { transform: translateY(-2px); }
.tool-tier { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; display: grid; place-items: center; font: 800 10.5px var(--font); color: #2a1a05; background: var(--gold-grad); border-radius: 99px; }
/* ---------- below ---------- */
.lower { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 18px; align-items: start; }
.skills-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }
.skill-card { position: relative; display: flex; gap: 12px; align-items: center; padding: 12px 14px 12px 10px; border-radius: 16px; background: var(--panel); border: 1px solid var(--line);
  color: inherit; text-decoration: none; transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s; }
.skill-card:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--c) 55%, transparent); box-shadow: 0 10px 24px -14px var(--c); }
.skill-card.maxed { border-color: color-mix(in srgb, var(--gold) 45%, var(--line)); }
.sk-name { font-weight: 700; margin-bottom: 7px; }
.sk-lvl { font-family: var(--font-display); font-size: 24px; color: color-mix(in srgb, var(--c) 60%, #fff); min-width: 34px; text-align: end; }
:root[data-theme="light"] .sk-lvl { color: color-mix(in srgb, var(--c) 70%, #000); }
.sk-prest { position: absolute; top: 4px; right: 8px; display: inline-flex; align-items: center; gap: 2px; font-size: 10.5px; color: var(--gold-hi); }
.bonus-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.bonus { display: flex; flex-direction: column; padding: 8px 10px; border-radius: 12px; background: var(--tint-1); border: 1px solid var(--line); }
.bonus b { font-size: 18px; color: var(--gold-hi); }
.bonus span { font-size: 12px; color: var(--muted); }
.seg { display: flex; gap: 4px; margin-bottom: 10px; padding: 4px; border-radius: 99px; background: var(--tint-1); border: 1px solid var(--line); }
.seg button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 10px; border: 0; border-radius: 99px; background: none; color: var(--muted); font: 700 13px var(--font); cursor: pointer; }
.seg button.on { color: var(--ink); background: color-mix(in srgb, var(--gold) 20%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 45%, transparent); }
.diary { max-height: 360px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
.diary-row { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px dashed var(--line); font-size: 13.5px; }
.diary-row .gi { color: var(--gold); }
@media (max-width: 1250px) { .lower { grid-template-columns: 1fr; } }
@media (max-width: 980px) {
  .stage { grid-template-columns: 1fr 1fr; padding: 20px 14px 14px; }
  .centre { grid-column: 1 / -1; order: -1; }
  .stage::before { display: none; }
}
@media (max-width: 560px) { .gear-txt b { font-size: 12.5px; } .gear { gap: 8px; } }
@media (prefers-reduced-motion: reduce) { .halo { animation: none; } }
/* The effects setting: fewer effects stop the halo, the lightest drops the frosted glass too */
:global(body.fx-reduced) .halo, :global(body.fx-minimal) .halo { animation: none; }
:global(body.fx-minimal) .stage { backdrop-filter: none; -webkit-backdrop-filter: none; background: var(--a-glass-solid, var(--panel-solid)); }
</style>
