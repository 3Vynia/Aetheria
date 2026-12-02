<script setup lang="ts">
import GameIcon from '../../components/GameIcon.vue'

/* A pane of aether glass with a title plate and filigree in two corners: the panel every screen is built from */
withDefaults(defineProps<{ title?: string, icon?: string, tone?: 'plain' | 'gold' | 'aether' | 'ruby', ornate?: boolean }>(), { title: '', icon: '', tone: 'plain', ornate: true })
</script>

<template>
  <section class="a-frame a-glass" :class="['t-' + tone, { ornate }]">
    <svg v-if="ornate" class="fil tl" viewBox="0 0 40 40" aria-hidden="true"><path d="M2 22 V8 Q2 2 8 2 H22 M2 14 Q10 14 10 6 M6 30 Q4 18 16 6 M30 6 Q18 4 6 16" /></svg>
    <svg v-if="ornate" class="fil br" viewBox="0 0 40 40" aria-hidden="true"><path d="M2 22 V8 Q2 2 8 2 H22 M2 14 Q10 14 10 6 M6 30 Q4 18 16 6 M30 6 Q18 4 6 16" /></svg>
    <header v-if="title || $slots.actions" class="head">
      <span v-if="icon" class="crest"><GameIcon :name="icon" :size="16" /></span>
      <h3 class="a-display">{{ title }}</h3>
      <span class="rule" />
      <slot name="actions" />
    </header>
    <slot />
  </section>
</template>

<style scoped>
.a-frame { --tone: var(--a-gold); position: relative; border-radius: var(--a-radius); padding: 18px 20px; }
.t-aether { --tone: var(--a-aether); }
.t-ruby { --tone: var(--a-ruby); }
.t-gold { border-color: color-mix(in srgb, var(--a-gold) 35%, var(--a-edge)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 0 30px -18px var(--a-gold), var(--a-shadow); }
.fil { position: absolute; width: 34px; height: 34px; fill: none; stroke: color-mix(in srgb, var(--tone) 70%, transparent); stroke-width: 1.4; stroke-linecap: round; pointer-events: none; opacity: 0.75; }
.fil.tl { top: 6px; left: 6px; }
.fil.br { bottom: 6px; right: 6px; transform: rotate(180deg); }
.head { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; }
.ornate .head { padding-left: 10px; }
.crest { width: 28px; height: 32px; display: grid; place-items: center; color: var(--tone); flex-shrink: 0;
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); background: color-mix(in srgb, var(--tone) 16%, transparent); }
h3 { margin: 0; font-size: 16px; font-weight: 400; color: var(--a-ink); white-space: nowrap; }
.rule { flex: 1; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 45%, transparent), transparent); position: relative; }
.rule::before { content: ''; position: absolute; left: 0; top: -3px; width: 7px; height: 7px; transform: rotate(45deg); background: var(--tone); opacity: 0.8; }
</style>
