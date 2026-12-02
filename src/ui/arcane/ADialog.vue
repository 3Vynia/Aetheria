<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'
import GameIcon from '../../components/GameIcon.vue'

/* A framed window over the game: a gem crest, a title, its text and the actions at the foot. Escape closes it */
withDefaults(defineProps<{ title?: string, icon?: string, tone?: 'gold' | 'ruby' | 'aether' }>(), { title: '', icon: '', tone: 'gold' })
const open = defineModel<boolean>({ default: false })
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') open.value = false }
watch(open, v => { if (v) document.addEventListener('keydown', esc); else document.removeEventListener('keydown', esc) }, { immediate: true })
onBeforeUnmount(() => document.removeEventListener('keydown', esc))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="a-dialog-veil arcane" @click.self="open = false">
      <div class="a-dialog a-glass" :class="'t-' + tone" role="dialog" aria-modal="true" :aria-label="title">
        <span v-if="icon" class="crest"><GameIcon :name="icon" :size="30" /></span>
        <h2 class="a-display">{{ title }}</h2>
        <div class="body"><slot /></div>
        <footer v-if="$slots.actions" class="actions"><slot name="actions" /></footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.a-dialog-veil { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 16px; background: rgba(5, 4, 11, 0.6); backdrop-filter: blur(4px); animation: fade 0.2s; }
.a-dialog { --tone: var(--a-gold); width: min(460px, 100%); padding: 26px 26px 20px; border-radius: 24px; text-align: center; background: var(--a-glass-solid); position: relative; animation: rise 0.3s cubic-bezier(0.2, 1.2, 0.4, 1);
  border-color: color-mix(in srgb, var(--tone) 40%, var(--a-edge)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 0 50px -20px var(--tone), var(--a-shadow); }
.t-ruby { --tone: var(--a-ruby); }
.t-aether { --tone: var(--a-aether); }
.crest { width: 62px; height: 70px; margin: -60px auto 10px; display: grid; place-items: center; color: #fff; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%);
  background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--tone) 85%, #fff), color-mix(in srgb, var(--tone) 50%, #120a24)); filter: drop-shadow(0 0 14px color-mix(in srgb, var(--tone) 60%, transparent)); }
h2 { margin: 0 0 8px; font-size: 22px; font-weight: 400; }
.body { color: var(--a-ink-2); line-height: 1.5; }
.actions { display: flex; gap: 10px; justify-content: center; margin-top: 20px; flex-wrap: wrap; }
@keyframes fade { from { opacity: 0; } }
@keyframes rise { from { opacity: 0; transform: translateY(20px) scale(0.96); } }
</style>
