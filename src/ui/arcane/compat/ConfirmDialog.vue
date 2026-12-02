<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Dialog from './Dialog.vue'
import Button from './Button.vue'
import { current } from './confirm'

/* The window for every confirmation of the game: its icon in a gem, the question, and the two answers */
const { t } = useI18n()
const c = computed(() => current.value)
const danger = computed(() => (c.value?.acceptProps as { severity?: string } | undefined)?.severity === 'danger')
function answer(yes: boolean) {
  const opts = current.value
  current.value = null
  if (!opts) return
  if (yes) opts.accept?.()
  else opts.reject?.()
  opts.onHide?.()
}
const shown = computed({ get: () => !!current.value, set: v => { if (!v) answer(false) } })
</script>

<template>
  <Dialog v-model:visible="shown" :header="c?.header || ''" modal dismissableMask class="a-confirm" :class="{ danger }">
    <div class="a-confirm-body">
      <span v-if="c?.icon" class="a-confirm-gem"><i :class="c.icon" /></span>
      <p>{{ c?.message }}</p>
    </div>
    <template #footer>
      <Button :label="c?.rejectLabel || t('common.cancel')" severity="secondary" v-bind="c?.rejectProps || {}" @click="answer(false)" />
      <Button :label="c?.acceptLabel || 'OK'" v-bind="c?.acceptProps || {}" @click="answer(true)" />
    </template>
  </Dialog>
</template>
