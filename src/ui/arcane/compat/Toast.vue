<script setup lang="ts">
import { computed } from 'vue'
import { toasts, removeToast, holdToast, releaseToast } from './toast'

/* The corner where notices appear, keeping PrimeVue's class names and its #message slot ({ message }).
   A notice stays while the pointer is over it. Only the newest few show at once, so a burst of news never
   covers the screen: the rest wait behind a small counter, which clears them all when clicked */
withDefaults(defineProps<{ position?: string }>(), { position: 'top-right' })
const SHOWN = 3
const shown = computed(() => toasts.slice(0, SHOWN))
const waiting = computed(() => Math.max(0, toasts.length - SHOWN))
const clearWaiting = () => toasts.slice(SHOWN).forEach(m => removeToast(m.id))
</script>

<template>
  <div class="p-toast p-component" :class="'p-toast-' + position" aria-live="polite">
    <TransitionGroup name="a-toast">
      <div v-for="m in shown" :key="m.id" class="p-toast-message" :class="'p-toast-message-' + m.severity" role="status" @pointerenter="holdToast(m.id)" @pointerleave="releaseToast(m.id)">
        <div class="p-toast-message-content">
          <slot name="message" :message="m"><span class="p-toast-detail">{{ m.detail }}</span></slot>
          <button type="button" class="p-toast-close-button" aria-label="×" @click="removeToast(m.id)">×</button>
        </div>
      </div>
    </TransitionGroup>
    <button v-if="waiting" type="button" class="a-toast-more" :aria-label="'+' + waiting" @click="clearWaiting">+{{ waiting }}</button>
  </div>
</template>
