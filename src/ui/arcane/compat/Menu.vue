<script setup lang="ts">
import { ref } from 'vue'
import Popover from './Popover.vue'
import GameIcon from '../../../components/GameIcon.vue'

/* An arcane pop-up menu ({ label, icon, command, separator }) opened with toggle(event); icon is a game icon's name */
type Item = { label?: string, icon?: string, command?: () => void, separator?: boolean, disabled?: boolean }
defineProps<{ model: Item[], popup?: boolean }>()
const pop = ref<InstanceType<typeof Popover> | null>(null)
const run = (i: Item) => { if (i.disabled) return; pop.value?.hide(); i.command?.() }
defineExpose({ toggle: (e: Event) => pop.value?.toggle(e), show: (e: Event) => pop.value?.show(e), hide: () => pop.value?.hide() })
</script>

<template>
  <Popover ref="pop" class="p-menu">
    <ul class="p-menu-list" role="menu">
      <template v-for="(i, n) in model" :key="n">
        <li v-if="i.separator" class="p-menu-separator" role="separator"><i /></li>
        <li v-else role="none"><button type="button" role="menuitem" class="p-menu-item" :disabled="i.disabled" @click="run(i)"><span v-if="i.icon" class="mi-icon"><GameIcon :name="i.icon" :size="16" /></span><span class="mi-label">{{ i.label }}</span></button></li>
      </template>
    </ul>
  </Popover>
</template>
