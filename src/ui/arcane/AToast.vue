<script setup lang="ts">
import GameIcon from '../../components/GameIcon.vue'

/* A notice as it slides in at the corner: an icon gem, the message, and a colour by how much it matters */
withDefaults(defineProps<{ icon?: string, tone?: 'info' | 'success' | 'warn' | 'rare' }>(), { icon: 'sparkles', tone: 'info' })
defineEmits<{ close: [] }>()
</script>

<template>
  <div class="a-toast a-glass" :class="'t-' + tone" role="status">
    <span class="gem"><GameIcon :name="icon" :size="18" /></span>
    <span class="msg"><slot /></span>
    <button type="button" class="x" aria-label="Cerrar" @click="$emit('close')">×</button>
  </div>
</template>

<style scoped>
.a-toast { --c: var(--a-aether); display: flex; align-items: center; gap: 12px; padding: 10px 12px 10px 10px; border-radius: 16px; max-width: 380px; background: var(--a-glass-solid);
  border-color: color-mix(in srgb, var(--c) 40%, var(--a-edge)); box-shadow: inset 3px 0 0 var(--c), var(--a-shadow); animation: slide 0.35s cubic-bezier(0.2, 1.2, 0.4, 1); }
.t-success { --c: var(--a-leaf); } .t-warn { --c: var(--a-warn); } .t-rare { --c: var(--a-gold); box-shadow: inset 3px 0 0 var(--c), 0 0 26px -10px var(--c), var(--a-shadow); }
.gem { width: 34px; height: 38px; flex-shrink: 0; display: grid; place-items: center; color: #fff; clip-path: polygon(50% 0, 96% 25%, 96% 75%, 50% 100%, 4% 75%, 4% 25%);
  background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 85%, #fff), color-mix(in srgb, var(--c) 45%, #120a24)); }
.msg { flex: 1; font-size: 14px; line-height: 1.4; }
.x { border: 0; background: none; color: var(--a-mist); font-size: 20px; cursor: pointer; line-height: 1; padding: 2px 4px; }
.x:hover { color: var(--a-ink); }
@keyframes slide { from { opacity: 0; transform: translateX(30px); } }
</style>
