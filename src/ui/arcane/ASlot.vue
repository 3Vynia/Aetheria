<script setup lang="ts">
import { computed } from 'vue'
import GameIcon from '../../components/GameIcon.vue'

/* An item, skill or node slot: a hexagon tinted by rarity, with its count; the rarest catch the light */
type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic'
const props = withDefaults(defineProps<{ icon?: string, rarity?: Rarity, qty?: string | number | null, size?: number, selected?: boolean, empty?: boolean, color?: string }>(),
  { icon: '', rarity: 'common', qty: null, size: 58, selected: false, empty: false, color: '' })
const tint = computed(() => props.color || `var(--a-r-${props.rarity})`)
const shines = computed(() => !props.empty && (props.rarity === 'legendary' || props.rarity === 'mythic'))
</script>

<template>
  <div class="a-slot" :class="{ selected, empty, shines }" :style="{ '--c': tint, '--s': size + 'px' }">
    <span class="hex"><GameIcon v-if="icon && !empty" :name="icon" :size="Math.round(size * 0.48)" /></span>
    <small v-if="qty != null && qty !== '' && !empty" class="qty">{{ qty }}</small>
  </div>
</template>

<style scoped>
.a-slot { position: relative; width: var(--s); height: calc(var(--s) * 1.1); flex-shrink: 0; transition: transform 0.2s; }
.hex { position: absolute; inset: 0; display: grid; place-items: center; color: color-mix(in srgb, var(--c) 30%, #fff);
  clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%);
  background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 42%, transparent), color-mix(in srgb, var(--c) 14%, var(--a-glass-solid)) 75%); }
.hex::before { content: ''; position: absolute; inset: 0; clip-path: inherit; padding: 1.5px; background: linear-gradient(160deg, color-mix(in srgb, var(--c) 85%, #fff), color-mix(in srgb, var(--c) 35%, transparent));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
.hex :deep(.gi) { position: relative; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6)); }
:root[data-theme="light"] .hex { color: color-mix(in srgb, var(--c) 75%, #000); }
.a-slot:hover { transform: translateY(-3px); }
.selected .hex { box-shadow: none; background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 60%, transparent), color-mix(in srgb, var(--c) 22%, var(--a-glass-solid)) 75%); }
.selected::after { content: ''; position: absolute; inset: -5px; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%); border: 0; background: color-mix(in srgb, var(--a-gold) 70%, transparent); z-index: -1; filter: blur(4px); }
.empty .hex { background: var(--a-track); color: transparent; }
.empty .hex::before { background: var(--a-edge); }
.shines { filter: drop-shadow(0 0 10px color-mix(in srgb, var(--c) 55%, transparent)); }
.shines .hex::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 40%, rgba(255, 255, 255, 0.55) 50%, transparent 60%) no-repeat; background-size: 250% 100%; animation: glint 4.5s ease-in-out infinite; }
@keyframes glint { 0%, 70% { background-position: 150% 0; } 90%, 100% { background-position: -60% 0; } }
/* the count sits on its own small dark plate, readable on any slot and in either theme */
.qty { position: absolute; right: -2px; bottom: 0; z-index: 1; padding: 0 5px; border-radius: 6px; font: 800 11px/16px var(--a-font); color: #fff; background: rgba(10, 8, 20, 0.78); font-variant-numeric: tabular-nums; }
</style>
