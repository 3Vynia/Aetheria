<script setup lang="ts">
import GameIcon from '../../components/GameIcon.vue'

/* A small label: a resource, a state or a reward */
withDefaults(defineProps<{ icon?: string, tone?: 'plain' | 'gold' | 'aether' | 'arcane' | 'leaf' | 'ruby' }>(), { icon: '', tone: 'plain' })
</script>

<template>
  <span class="a-chip" :class="'t-' + tone"><GameIcon v-if="icon" :name="icon" :size="13" /><slot /></span>
</template>

<style scoped>
.a-chip { --c: var(--a-ink-2); display: inline-flex; align-items: center; gap: 6px; padding: 3px 11px; border-radius: 99px; font: 700 12.5px var(--a-font); color: var(--c);
  background: color-mix(in srgb, var(--c) 10%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); font-variant-numeric: tabular-nums; white-space: nowrap; }
.t-gold { --c: var(--a-gold); } .t-aether { --c: var(--a-aether); } .t-arcane { --c: var(--a-arcane); } .t-leaf { --c: var(--a-leaf); } .t-ruby { --c: var(--a-ruby); }
</style>
