<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SelectButton from '../ui/arcane/compat/SelectButton.vue'
import { FX_LEVELS, fxPref, setFx } from '../theme.js'

/* How much the arcane look moves and blurs on this device */
const { t } = useI18n()
const options = computed(() => FX_LEVELS.map(value => ({ value, label: t('settings.fxLevels.' + value) })))
const current = computed({ get: () => fxPref.value, set: v => v && setFx(v) })
</script>

<template>
  <SelectButton v-model="current" :options="options" optionLabel="label" optionValue="value" dataKey="value" :allowEmpty="false" size="small" :aria-label="$t('settings.fx')" />
</template>
