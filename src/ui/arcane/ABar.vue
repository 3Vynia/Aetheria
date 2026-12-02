<script setup lang="ts">
import { computed } from 'vue'

/* A glass tube filled with light: health, experience or any progress; ticks mark its quarters when asked */
const props = withDefaults(defineProps<{ value: number, max?: number, kind?: 'hp' | 'xp' | 'gold' | 'arcane' | 'leaf', label?: string, size?: 'sm' | 'md' | 'lg', ticks?: boolean }>(),
  { max: 100, kind: 'xp', label: '', size: 'md', ticks: false })
const pct = computed(() => Math.max(0, Math.min(1, props.max ? props.value / props.max : 0)) * 100)
</script>

<template>
  <div class="a-bar" :class="[kind, size]" role="progressbar" :aria-valuenow="Math.round(value)" :aria-valuemin="0" :aria-valuemax="max">
    <i class="fill" :style="{ width: pct + '%' }" />
    <span v-if="ticks" class="ticks" aria-hidden="true"><b /><b /><b /></span>
    <span v-if="label" class="lbl">{{ label }}</span>
  </div>
</template>

<style scoped>
.a-bar { --a: var(--a-aether); --b: #d8f6ff; position: relative; height: 16px; border-radius: 99px; overflow: hidden; background: var(--a-track);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.6), inset 0 0 0 1px var(--a-edge); }
.sm { height: 8px; } .lg { height: 22px; }
.hp { --a: #b8243a; --b: #ff7a8c; }
.gold { --a: #c68a2a; --b: #ffe3a3; }
.arcane { --a: #6f4fd6; --b: #d4c4ff; }
.leaf { --a: #2f9a62; --b: #a8f5c8; }
.fill { position: absolute; inset: 2px auto 2px 2px; max-width: calc(100% - 4px); border-radius: 99px; background: linear-gradient(90deg, var(--a), var(--b), var(--a)); background-size: 200% 100%;
  animation: flow 3.5s linear infinite; box-shadow: 0 0 12px -2px var(--b); transition: width 0.5s cubic-bezier(0.3, 1, 0.5, 1); }
.sm .fill { inset: 1px auto 1px 1px; }
.fill::after { content: ''; position: absolute; inset: 1px 6px auto; height: 35%; border-radius: 99px; background: rgba(255, 255, 255, 0.5); }
.ticks { position: absolute; inset: 0; display: flex; justify-content: space-evenly; pointer-events: none; }
.ticks b { width: 1px; background: rgba(255, 255, 255, 0.18); }
.lbl { position: absolute; inset: 0; display: grid; place-items: center; font: 800 10.5px var(--a-font); letter-spacing: 0.08em; color: #fff; text-shadow: 0 1px 2px #000; white-space: nowrap; }
.lg .lbl { font-size: 12px; }
@keyframes flow { to { background-position: 200% 0; } }
:root[data-theme="light"] .lbl { color: #241c3a; text-shadow: 0 0 3px #fff, 0 0 6px #fff; }
</style>
