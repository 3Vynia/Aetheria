<script setup lang="ts">
import GameIcon from '../../components/GameIcon.vue'

/* A game button: it sits on a darker edge and sinks when pressed; gold for the main action, glass for the rest */
withDefaults(defineProps<{ kind?: 'gold' | 'glass' | 'ruby' | 'aether' | 'ghost', icon?: string, size?: 'sm' | 'md' | 'lg', disabled?: boolean, block?: boolean, badge?: string | number | null }>(),
  { kind: 'glass', icon: '', size: 'md', disabled: false, block: false, badge: null })
</script>

<template>
  <button class="a-btn" :class="[kind, size, { block }]" :disabled="disabled" type="button">
    <GameIcon v-if="icon" :name="icon" :size="size === 'sm' ? 14 : size === 'lg' ? 20 : 17" />
    <span class="txt"><slot /></span>
    <span v-if="badge != null && badge !== ''" class="badge">{{ badge }}</span>
  </button>
</template>

<style scoped>
.a-btn { --face: var(--a-glass-hi); --rim: var(--a-edge); --ink: var(--a-ink); --depth: rgba(0, 0, 0, 0.45);
  position: relative; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid var(--rim); cursor: pointer;
  color: var(--ink); background: var(--face); font: 700 15px var(--a-font); letter-spacing: 0.02em; border-radius: 999px; padding: 9px 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 3px 0 var(--depth), 0 10px 22px -14px var(--depth); transition: transform 0.12s, box-shadow 0.12s, filter 0.2s;
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); -webkit-tap-highlight-color: transparent; }
.a-btn::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 40%, rgba(255, 255, 255, 0.45) 50%, transparent 60%); transform: translateX(-120%); transition: transform 0.6s; pointer-events: none; }
.a-btn:hover:not(:disabled) { filter: brightness(1.12); }
.a-btn:hover:not(:disabled)::after { transform: translateX(120%); }
.a-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 0 0 var(--depth); }
.gold { --face: linear-gradient(180deg, #ffe7a8, #f0c46a 45%, #c68a2a); --rim: #f6d58a; --ink: #2a1a05; --depth: #6f4b1e; }
.ruby { --face: linear-gradient(180deg, #ff9b8c, var(--a-ruby) 50%, #a52a22); --rim: #ffad9f; --ink: #fff; --depth: #5e1510; }
.aether { --face: linear-gradient(180deg, #c6f0ff, var(--a-aether) 50%, #2a8fbd); --rim: #c6f0ff; --ink: #062033; --depth: #0e4a66; }
.ghost { --face: transparent; --rim: transparent; box-shadow: none; backdrop-filter: none; }
.ghost:active:not(:disabled) { transform: none; }
.sm { font-size: 13px; padding: 6px 14px; gap: 6px; }
.lg { font-size: 17px; padding: 12px 26px; }
.block { width: 100%; }
.a-btn:disabled { cursor: not-allowed; filter: grayscale(0.8) brightness(0.75); opacity: 0.7; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); }
.badge { min-width: 20px; height: 20px; padding: 0 6px; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: var(--a-on-gold); background: var(--a-gold);
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.gold .badge { background: #2a1a05; color: var(--a-gold-hi); }
</style>
