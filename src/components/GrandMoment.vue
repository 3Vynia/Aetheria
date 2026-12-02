<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { G } from '../game/engine.js'
import { SKILLS } from '../game/data/skills.js'
import { guildName } from '../i18n/names.js'
import { play } from '../game/sound.js'
import GameIcon from './GameIcon.vue'

/* The great moments of a hero's life, shown big in the middle of the screen for a few seconds:
   a skill mastered, a guild's seat won, the roaming beast slain. Smaller news stay as notices */
const { t } = useI18n()
const moment = ref(null)
let timer = 0
function show(m) {
  moment.value = m
  play('rare')
  clearTimeout(timer)
  timer = setTimeout(() => { moment.value = null }, 6000)
}
const close = () => { moment.value = null; clearTimeout(timer) }
const offs = []
onMounted(() => {
  offs.push(G.on('levelup', d => { if (d.level === 99) show({ icon: SKILLS[d.skill].icon, tone: 'gold', title: t('moments.mastered'), text: t('moments.masteredText', { skill: SKILLS[d.skill].name }) }) }))
  offs.push(G.on('guildLeader', d => show({ icon: 'crowned-skull', tone: 'gold', title: t('moments.leader'), text: t('moments.leaderText', { guild: guildName(d.guild) }) })))
  offs.push(G.on('beastSlain', d => show({ icon: 'crowned-skull', tone: 'ruby', title: t('moments.beast'), text: t('hunt.beastSlain', { name: t(`hunt.roamers.${d.id}.name`) }) })))
})
onBeforeUnmount(() => { offs.forEach(off => off?.()); clearTimeout(timer) })
</script>

<template>
  <Transition name="moment">
    <div v-if="moment" class="grand" :class="'t-' + moment.tone" role="status" @click="close">
      <div class="rays" aria-hidden="true" />
      <div class="box">
        <span class="crest"><GameIcon :name="moment.icon" :size="48" /></span>
        <h2>{{ moment.title }}</h2>
        <p>{{ moment.text }}</p>
        <span class="tap">{{ $t('moments.tap') }}</span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.grand { --tone: var(--a-gold, #f0c46a); position: fixed; inset: 0; z-index: 900; display: grid; place-items: center; padding: 16px; cursor: pointer;
  background: radial-gradient(circle, color-mix(in srgb, var(--tone) 18%, transparent), rgba(5, 4, 11, 0.7) 60%); }
.t-ruby { --tone: var(--a-ruby, #e0554b); }
.rays { position: absolute; width: 640px; height: 640px; max-width: 120vw; max-height: 120vw; border-radius: 50%; pointer-events: none;
  background: repeating-conic-gradient(color-mix(in srgb, var(--tone) 22%, transparent) 0 8deg, transparent 8deg 22deg); animation: turn 16s linear infinite;
  -webkit-mask: radial-gradient(circle, #000, transparent 70%); mask: radial-gradient(circle, #000, transparent 70%); }
.box { position: relative; text-align: center; padding: 30px 44px 22px; border-radius: 26px; max-width: 440px; background: var(--a-glass-solid, #151324);
  border: 1px solid color-mix(in srgb, var(--tone) 45%, transparent); box-shadow: 0 0 60px -20px var(--tone), 0 30px 70px -30px #000; animation: rise 0.5s cubic-bezier(0.2, 1.3, 0.4, 1); }
.crest { width: 104px; height: 118px; margin: -84px auto 12px; display: grid; place-items: center; color: #fff; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%);
  background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--tone) 80%, #fff), color-mix(in srgb, var(--tone) 50%, #120a24)); filter: drop-shadow(0 0 20px var(--tone)); }
h2 { margin: 0; font-family: var(--a-display, serif); font-weight: 400; font-size: 34px; letter-spacing: 0.04em; background: linear-gradient(180deg, #fff, var(--tone)); -webkit-background-clip: text; background-clip: text; color: transparent; }
p { margin: 8px 0 14px; color: var(--a-ink-2, #ddd); }
.tap { font-size: 12px; color: var(--a-mist, #999); }
.moment-enter-from, .moment-leave-to { opacity: 0; }
.moment-enter-active, .moment-leave-active { transition: opacity 0.3s; }
@keyframes rise { from { opacity: 0; transform: translateY(30px) scale(0.9); } }
@keyframes turn { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .rays, .box { animation: none; } }
</style>
