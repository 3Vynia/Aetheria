<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { setTheme, resolvedTheme } from '../theme.ts'
import AFrame from '../ui/arcane/AFrame.vue'
import AButton from '../ui/arcane/AButton.vue'
import ATabs from '../ui/arcane/ATabs.vue'
import ASlot from '../ui/arcane/ASlot.vue'
import ABar from '../ui/arcane/ABar.vue'
import AToggle from '../ui/arcane/AToggle.vue'
import ASelect from '../ui/arcane/ASelect.vue'
import ADialog from '../ui/arcane/ADialog.vue'
import ATip from '../ui/arcane/ATip.vue'
import AChip from '../ui/arcane/AChip.vue'
import ANumber from '../ui/arcane/ANumber.vue'
import AToast from '../ui/arcane/AToast.vue'
import GameIcon from '../components/GameIcon.vue'

/* The arcane catalogue: every new piece, put together the way the game will use it, to look at and approve
   before any screen moves over. Only on the redesign branch; sample data throughout */
const router = useRouter()
const theme = ref(resolvedTheme())
function flip() { theme.value = theme.value === 'dark' ? 'light' : 'dark'; setTheme(theme.value) }
const fx = ref<'full' | 'reduced' | 'minimal'>('full')

const tab = ref('tasks')
const tabs = [{ value: 'tasks', label: 'Encargos', icon: 'death-skull' }, { value: 'bounties', label: 'Recompensas', icon: 'scroll-unfurled', badge: 2 }, { value: 'beast', label: 'Bestia', icon: 'wolf-howl' }, { value: 'crafts', label: 'Oficios', icon: 'anvil-impact' }, { value: 'shop', label: 'Tienda', icon: 'two-coins' }]
const ITEMS = [['broadsword', 'legendary', '1'], ['checked-shield', 'epic', '1'], ['gem-pendant', 'epic', '1'], ['health-potion', 'common', '48'], ['round-potion', 'uncommon', '12'], ['rune-stone', 'rare', '9,8K'],
  ['gold-bar', 'common', '320'], ['cut-diamond', 'mythic', '3'], ['meat', 'common', '214'], ['locked-chest', 'rare', '5'], ['scroll-unfurled', 'epic', '2'], ['', 'common', '']] as const
const picked = ref(0)
const SKILLS = [['mining', 'Minería', '#e2b65a', 99, 100], ['anvil-impact', 'Herrería', '#e07a5f', 99, 100], ['rune-stone', 'Runas', '#a98bff', 99, 100], ['fishing', 'Pesca', '#7fdcff', 87, 64], ['crossed-swords', 'Ataque', '#ff6f8a', 92, 40], ['sprout', 'Agricultura', '#6fe0a0', 78, 22]] as const
const sound = ref(true)
const quiet = ref(false)
const auto = ref(true)
const lang = ref<string | null>('es')
const style = ref<string | null>(null)
const count = ref(25)
const dialog = ref(false)
const ruby = ref(false)
const toasts = ref([{ id: 1, tone: 'rare', icon: 'cut-diamond', text: '¡Gema legendaria: Corazón de dragón!' }, { id: 2, tone: 'success', icon: 'death-skull', text: 'Encargo completado: +46 puntos de cazador' }, { id: 3, tone: 'warn', icon: 'crossed-swords', text: 'Rivelle te desafía por el liderazgo' }])
let seq = 10
const notify = () => toasts.value.unshift({ id: ++seq, tone: 'info', icon: 'sparkles', text: 'Nuevo cartel en el tablón de recompensas' })
</script>

<template>
  <div class="arcane catalog" :class="'fx-' + fx">
    <div class="a-sky" aria-hidden="true"><i /><i /><i /></div>
    <div class="wrap">
      <header class="top">
        <div>
          <div class="a-label">Rediseño · catálogo de piezas</div>
          <h1 class="a-display">Aetheria <em>Arcana</em></h1>
          <p>Todas las piezas nuevas juntas, como las usará el juego. Datos de ejemplo.</p>
        </div>
        <div class="controls">
          <AButton icon="sun" size="sm" @click="flip">{{ theme === 'dark' ? 'Ver tema claro' : 'Ver tema oscuro' }}</AButton>
          <ASelect v-model="fx" :options="[{ value: 'full', label: 'Efectos completos' }, { value: 'reduced', label: 'Efectos reducidos' }, { value: 'minimal', label: 'Efectos mínimos' }]" />
          <AButton kind="ghost" size="sm" icon="cross-mark" @click="router.push('/')">Volver al juego</AButton>
        </div>
      </header>

      <div class="grid two">
        <AFrame title="Héroe" icon="crowned-skull" tone="gold">
          <div class="hero">
            <div class="portrait"><GameIcon name="wizard-staff" :size="54" /><span class="lvl">100</span></div>
            <div class="grow">
              <h2 class="a-display">Aurelia, <em>la que recuerda</em></h2>
              <div class="sub">Maga · Élfica · Vida 7 · Líder de la Orden del Laurel</div>
              <ABar :value="259" :max="259" kind="hp" label="259 / 259 VIDA" />
              <ABar :value="46" kind="xp" label="NIVEL 100 · 46 %" ticks style="margin-top:6px" />
              <div class="chips"><AChip icon="two-coins" tone="gold">1.000,02 B</AChip><AChip icon="crystal-growth" tone="aether">1.406</AChip><AChip icon="laurel-crown" tone="arcane">Liga · 1.º</AChip></div>
            </div>
          </div>
        </AFrame>
        <AFrame title="Ahora mismo" icon="hourglass" tone="aether">
          <div class="now">
            <ASlot icon="rune-stone" rarity="epic" :size="70" />
            <div class="grow">
              <b class="a-display big">Runa de alma</b>
              <div class="sub">Runas · nivel 99 · 0,5 s por acción</div>
              <ABar :value="68" kind="arcane" size="sm" />
              <div class="stats"><div><b>2,23 M</b><span>XP por hora</span></div><div><b>1.311</b><span>hechas</span></div><div><b>62 %</b><span>conservar</span></div></div>
            </div>
          </div>
        </AFrame>
      </div>

      <AFrame title="Pestañas" icon="scroll-unfurled">
        <ATabs v-model="tab" :tabs="tabs" />
        <p class="note">La placa dorada se desliza a la pestaña elegida. Con las flechas del teclado también se cambia.</p>
      </AFrame>

      <div class="grid two">
        <AFrame title="Inventario" icon="knapsack">
          <div class="inv">
            <button v-for="(it, i) in ITEMS" :key="i" type="button" class="slot-btn" @click="picked = i">
              <ASlot :icon="it[0]" :rarity="it[1]" :qty="it[2]" :selected="picked === i" :empty="!it[0]" />
            </button>
          </div>
          <div class="legend">
            <span v-for="r in ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']" :key="r" class="leg" :style="{ '--c': `var(--a-r-${r})` }"><i />{{ { common: 'Común', uncommon: 'Poco común', rare: 'Rara', epic: 'Épica', legendary: 'Legendaria', mythic: 'Mítica' }[r] }}</span>
          </div>
        </AFrame>
        <AFrame title="Oficios" icon="sparkles">
          <div class="skills">
            <ATip v-for="s in SKILLS" :key="s[1]" :title="s[1]" :text="s[3] === 99 ? 'Maestría completa' : `${s[4]} % hasta el nivel ${s[3] + 1}`">
              <div class="skill a-glass" tabindex="0">
                <ASlot :icon="s[0]" :color="s[2]" :size="40" />
                <div class="grow"><b>{{ s[1] }}</b><span :style="{ color: s[2] }">{{ s[3] }}</span><ABar :value="s[4]" size="sm" kind="gold" /></div>
              </div>
            </ATip>
          </div>
        </AFrame>
      </div>

      <AFrame title="Botones" icon="crossed-swords">
        <div class="row">
          <AButton kind="gold" icon="ankh">Renacer</AButton>
          <AButton icon="open-book">Ver ramas</AButton>
          <AButton kind="ruby" icon="crossed-swords" @click="ruby = true">Desafiar</AButton>
          <AButton kind="aether" icon="world">Viajar</AButton>
          <AButton kind="gold" icon="locked-chest" :badge="3">Abrir cofres</AButton>
          <AButton kind="ghost" icon="cross-mark">Cancelar</AButton>
          <AButton kind="gold" disabled>Sin fragmentos</AButton>
        </div>
        <div class="row">
          <AButton kind="gold" size="sm">Pequeño</AButton><AButton kind="gold">Normal</AButton><AButton kind="gold" size="lg">Grande</AButton>
        </div>
        <p class="note">Los botones se hunden al pulsarlos y un destello los cruza al pasar el ratón.</p>
      </AFrame>

      <div class="grid three">
        <AFrame title="Ajustes" icon="gears">
          <div class="stack">
            <AToggle v-model="sound" label="Sonido" />
            <AToggle v-model="quiet" label="Avisos discretos" />
            <AToggle v-model="auto" label="Comer automáticamente" />
            <AToggle :model-value="false" label="Bloqueado" disabled />
          </div>
        </AFrame>
        <AFrame title="Selectores" icon="compass">
          <div class="stack">
            <span class="a-label">Idioma</span>
            <ASelect v-model="lang" :options="[{ value: 'es', label: 'Español' }, { value: 'en', label: 'English' }, { value: 'ja', label: '日本語' }, { value: 'zh', label: '简体中文' }]" />
            <span class="a-label">Estilo de combate</span>
            <ASelect v-model="style" placeholder="Elige un estilo" :options="[{ value: 'melee', label: 'Cuerpo a cuerpo', icon: 'broadsword', hint: 'Fuerza y defensa' }, { value: 'ranged', label: 'Distancia', icon: 'bow-arrow', hint: 'Precisión' }, { value: 'magic', label: 'Magia', icon: 'wizard-staff', hint: 'Daño elemental' }]" />
          </div>
        </AFrame>
        <AFrame title="Cantidad" icon="locked-chest">
          <div class="stack">
            <span class="a-label">Abrir cofres de gemas</span>
            <ANumber v-model="count" :max="120" :quick="[1, 10, 50, 120]" />
            <AButton kind="gold" icon="locked-chest" block>Abrir {{ count }}</AButton>
          </div>
        </AFrame>
      </div>

      <div class="grid two">
        <AFrame title="Avisos" icon="scroll-unfurled">
          <div class="toasts">
            <AToast v-for="t in toasts.slice(0, 4)" :key="t.id" :tone="t.tone as 'info'" :icon="t.icon" @close="toasts = toasts.filter(x => x.id !== t.id)">{{ t.text }}</AToast>
          </div>
          <AButton size="sm" icon="sparkles" style="margin-top:12px" @click="notify">Lanzar un aviso</AButton>
        </AFrame>
        <AFrame title="Ventanas" icon="ankh">
          <p class="note" style="margin-top:0">Las confirmaciones y las ventanas llevan una gema arriba, del color de lo que está en juego.</p>
          <div class="row">
            <AButton kind="gold" icon="ankh" @click="dialog = true">¿Renacer?</AButton>
            <AButton kind="ruby" icon="crossed-swords" @click="ruby = true">¿Desafiar al líder?</AButton>
          </div>
        </AFrame>
      </div>
    </div>

    <ADialog v-model="dialog" title="¿Renacer?" icon="ankh">
      Tu héroe vuelve a empezar desde cero y recibes <b>212 fragmentos de éter</b>. Conservas el árbol, las gemas y los trofeos.
      <template #actions><AButton @click="dialog = false">Todavía no</AButton><AButton kind="gold" icon="ankh" @click="dialog = false">Renacer ahora</AButton></template>
    </ADialog>
    <ADialog v-model="ruby" title="¿Desafiar al líder?" icon="crossed-swords" tone="ruby">
      Si pierdes el duelo tendrás que esperar un día para volver a intentarlo.
      <template #actions><AButton @click="ruby = false">Cancelar</AButton><AButton kind="ruby" icon="crossed-swords" @click="ruby = false">Desafiar</AButton></template>
    </ADialog>
  </div>
</template>

<style scoped>
.catalog { position: fixed; inset: 0; z-index: 60; overflow-y: auto; overflow-x: hidden; }
.wrap { position: relative; z-index: 1; max-width: 1240px; margin: 0 auto; padding: 28px max(16px, 3vw) 80px; display: flex; flex-direction: column; gap: 18px; }
.top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
h1 { margin: 4px 0; font-size: clamp(34px, 5vw, 52px); font-weight: 400; line-height: 1; }
h1 em, h2 em { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; color: var(--a-gold); text-transform: none; letter-spacing: 0; }
.top p { margin: 6px 0 0; color: var(--a-mist); }
.controls { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.grid { display: grid; gap: 18px; }
.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.hero { display: flex; gap: 18px; align-items: center; }
.portrait { position: relative; width: 104px; height: 104px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; color: #fff;
  background: radial-gradient(circle at 35% 30%, #c9b8ff, #3a2a8f); box-shadow: 0 0 0 2px color-mix(in srgb, var(--a-gold) 70%, transparent), 0 0 30px -6px var(--a-arcane); }
.lvl { position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); padding: 1px 12px; border-radius: 99px; font: 800 13px var(--a-font); color: var(--a-on-gold); background: linear-gradient(135deg, #ffe7ae, var(--a-gold)); }
.grow { flex: 1; min-width: 0; }
h2 { margin: 0; font-size: 26px; font-weight: 400; line-height: 1.1; }
.sub { color: var(--a-mist); font-size: 14px; margin: 3px 0 10px; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
.now { display: flex; gap: 16px; align-items: center; }
.big { font-size: 20px; }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.stats div { padding: 8px 10px; border-radius: 12px; background: var(--a-glass); border: 1px solid var(--a-edge); }
.stats b { display: block; font-size: 17px; font-variant-numeric: tabular-nums; }
.stats span { font-size: 11.5px; color: var(--a-mist); }
.note { color: var(--a-mist); font-size: 13px; margin: 10px 0 0; }
.inv { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; justify-items: center; }
.slot-btn { border: 0; background: none; padding: 0; cursor: pointer; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 14px; font-size: 12.5px; color: var(--a-mist); }
.leg { display: inline-flex; align-items: center; gap: 6px; }
.leg i { width: 10px; height: 11px; background: var(--c); clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%); }
.skills { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.skills > .a-tip { display: block; }
.skill { display: flex; align-items: center; gap: 10px; padding: 8px 12px 8px 8px; border-radius: 14px; width: 100%; cursor: default; }
.skill b { font-size: 14px; }
.skill span { float: right; font: 800 17px var(--a-font); font-variant-numeric: tabular-nums; }
.skill :deep(.a-bar) { margin-top: 6px; clear: both; }
.row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.row + .row { margin-top: 12px; }
.stack { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.stack .a-select { width: 100%; }
.toasts { display: flex; flex-direction: column; gap: 8px; }
@media (max-width: 900px) { .two, .three { grid-template-columns: 1fr; } }
@media (max-width: 560px) { .inv { grid-template-columns: repeat(4, minmax(0, 1fr)); } .skills { grid-template-columns: 1fr; } .hero { flex-direction: column; align-items: flex-start; } }
</style>
