<script setup lang="ts">
import { toasts, removeToast, holdToast, releaseToast } from './toast'

/* The corner where notices appear, keeping PrimeVue's class names and its #message slot ({ message }).
   A notice stays while the pointer is over it */
withDefaults(defineProps<{ position?: string }>(), { position: 'top-right' })
</script>

<template>
  <div class="p-toast p-component" :class="'p-toast-' + position" aria-live="polite">
    <TransitionGroup name="a-toast">
      <div v-for="m in toasts" :key="m.id" class="p-toast-message" :class="'p-toast-message-' + m.severity" role="status" @pointerenter="holdToast(m.id)" @pointerleave="releaseToast(m.id)">
        <div class="p-toast-message-content">
          <slot name="message" :message="m"><span class="p-toast-detail">{{ m.detail }}</span></slot>
          <button type="button" class="p-toast-close-button" aria-label="×" @click="removeToast(m.id)">×</button>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>
