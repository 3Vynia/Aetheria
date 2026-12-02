<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue'

/* An arcane text area, taking the same props as PrimeVue's Textarea (v-model, autoResize, fluid) */
const props = withDefaults(defineProps<{ autoResize?: boolean, fluid?: boolean }>(), { autoResize: false, fluid: false })
const model = defineModel<string>({ default: '' })
const el = ref<HTMLTextAreaElement | null>(null)
const grow = () => { if (!props.autoResize || !el.value) return; el.value.style.height = 'auto'; el.value.style.height = el.value.scrollHeight + 'px' }
watch(model, () => nextTick(grow))
onMounted(grow)
</script>

<template>
  <textarea ref="el" v-model="model" class="p-textarea p-component" :class="{ 'p-textarea-fluid': fluid, 'p-textarea-resizable': autoResize }" @input="grow" />
</template>
