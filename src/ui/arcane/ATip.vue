<script setup lang="ts">
import { ref } from 'vue'

/* A hint that floats above whatever it wraps, on hover or focus: a small title and its text */
withDefaults(defineProps<{ title?: string, text?: string }>(), { title: '', text: '' })
const show = ref(false)
</script>

<template>
  <span class="a-tip" @pointerenter="show = true" @pointerleave="show = false" @focusin="show = true" @focusout="show = false">
    <slot />
    <span v-if="show && (title || text || $slots.content)" class="bubble a-glass" role="tooltip">
      <b v-if="title">{{ title }}</b>
      <span v-if="text">{{ text }}</span>
      <slot name="content" />
    </span>
  </span>
</template>

<style scoped>
.a-tip { position: relative; display: inline-flex; }
.bubble { position: absolute; z-index: 40; bottom: calc(100% + 10px); left: 50%; transform: translateX(-50%); width: max-content; max-width: 240px; padding: 9px 12px; border-radius: 12px;
  background: var(--a-glass-solid); display: flex; flex-direction: column; gap: 2px; font-size: 13px; line-height: 1.4; color: var(--a-ink-2); text-align: start; pointer-events: none; animation: pop 0.15s ease-out; }
.bubble::after { content: ''; position: absolute; top: 100%; left: 50%; width: 10px; height: 10px; transform: translate(-50%, -5px) rotate(45deg); background: var(--a-glass-solid); border-right: 1px solid var(--a-edge); border-bottom: 1px solid var(--a-edge); }
.bubble b { color: var(--a-gold-hi); font-family: var(--a-display); font-weight: 400; letter-spacing: 0.04em; }
@keyframes pop { from { opacity: 0; transform: translate(-50%, 4px); } }
</style>
