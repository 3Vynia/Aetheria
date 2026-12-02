<script setup lang="ts">
/* A count to pick, with gem buttons on each side and quick amounts below */
const props = withDefaults(defineProps<{ min?: number, max?: number, step?: number, quick?: number[] }>(), { min: 1, max: 9999, step: 1, quick: () => [] })
const model = defineModel<number>({ default: 1 })
const set = (v: number) => { model.value = Math.max(props.min, Math.min(props.max, Math.round(Number.isFinite(v) ? v : props.min))) }
</script>

<template>
  <div class="a-number">
    <div class="row">
      <button type="button" class="step" aria-label="−" :disabled="model <= min" @click="set(model - step)">−</button>
      <input class="a-glass" type="number" inputmode="numeric" :min="min" :max="max" :value="model" @change="set(Number(($event.target as HTMLInputElement).value))" />
      <button type="button" class="step" aria-label="+" :disabled="model >= max" @click="set(model + step)">+</button>
    </div>
    <div v-if="quick.length" class="quick">
      <button v-for="q in quick" :key="q" type="button" :class="{ on: model === Math.min(q, max) }" @click="set(q)">{{ q >= max ? 'Máx' : q }}</button>
    </div>
  </div>
</template>

<style scoped>
.a-number { display: inline-flex; flex-direction: column; gap: 8px; }
.row { display: flex; align-items: center; gap: 8px; }
input { width: 96px; padding: 8px 10px; border-radius: 12px; text-align: center; color: var(--a-ink); font: 800 17px var(--a-font); font-variant-numeric: tabular-nums; -moz-appearance: textfield; appearance: textfield; }
input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.step { width: 38px; height: 42px; border: 0; cursor: pointer; font: 800 20px var(--a-font); color: var(--a-on-gold);
  clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%); background: linear-gradient(180deg, #ffe7a8, #f0c46a 50%, #b9822c); transition: transform 0.12s, filter 0.2s; }
.step:hover:not(:disabled) { filter: brightness(1.12); }
.step:active:not(:disabled) { transform: scale(0.92); }
.step:disabled { filter: grayscale(1) brightness(0.6); cursor: not-allowed; }
.quick { display: flex; gap: 4px; flex-wrap: wrap; }
.quick button { padding: 3px 10px; border-radius: 99px; border: 1px solid var(--a-edge); background: var(--a-glass); color: var(--a-mist); font: 700 12px var(--a-font); cursor: pointer; }
.quick button.on, .quick button:hover { color: var(--a-gold-hi); border-color: color-mix(in srgb, var(--a-gold) 50%, var(--a-edge)); }
</style>
