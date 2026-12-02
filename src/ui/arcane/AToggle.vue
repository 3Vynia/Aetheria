<script setup lang="ts">
/* A rune switch: a gem slides along a groove and lights up when on */
withDefaults(defineProps<{ label?: string, disabled?: boolean }>(), { label: '', disabled: false })
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <label class="a-toggle" :class="{ on: model, disabled }">
    <input v-model="model" type="checkbox" role="switch" :disabled="disabled" />
    <span class="groove"><span class="gem" /></span>
    <span v-if="label" class="txt">{{ label }}</span>
  </label>
</template>

<style scoped>
.a-toggle { display: inline-flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; }
.a-toggle.disabled { opacity: 0.55; cursor: not-allowed; }
input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.groove { position: relative; width: 50px; height: 26px; flex-shrink: 0; border-radius: 99px; background: var(--a-track); box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.6), inset 0 0 0 1px var(--a-edge); transition: background 0.25s; }
.gem { position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%);
  background: radial-gradient(circle at 40% 30%, #fff, #b9b3cc 60%, #6f6a85); transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1), background 0.25s, filter 0.25s; }
.on .groove { background: color-mix(in srgb, var(--a-gold) 30%, var(--a-track)); box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.4), inset 0 0 0 1px color-mix(in srgb, var(--a-gold) 60%, transparent); }
.on .gem { transform: translateX(24px); background: radial-gradient(circle at 40% 30%, #fff, var(--a-gold-hi) 40%, var(--a-gold) 70%, #a06f1f); filter: drop-shadow(0 0 6px var(--a-gold)); }
input:focus-visible + .groove { outline: 2px solid var(--a-aether); outline-offset: 2px; }
.txt { font-weight: 500; }
</style>
