<template>
  <ModProgressWindow
    ref="progressWindow"
    :visible
    :report-title="error ? 'Не удалось скачать архив' : ''"
    :finished
    :progress
    @close="onClose"
    @after-close="emit('close')">
    <img :src="MedalSrc" class="fetch-only">
    <p v-if="error">{{ error }}</p>
    <div v-else-if="finished" class="done">
      <h1>Готово!</h1>
      <p>Распакуйте архив в папку с игрой</p>
      <img :src="MedalSrc" class="medal">
    </div>
  </ModProgressWindow>
</template>

<script setup lang="ts">
import { onUnmounted, ref, useTemplateRef, watch } from 'vue'
import type { GameVendor } from '@/shared/game/domain/wot'
import MedalSrc from '../../assets/medal.webp'
import { download } from '../../utils/downloader'
import ModProgressWindow from '../ModProgressWindow.vue'
import { exportArchive } from './exportArchive'

const props = defineProps<{
  mods: string[]
  vendor: GameVendor
}>()

const emit = defineEmits<{ close: [] }>()
const progressWindow = useTemplateRef<InstanceType<typeof ModProgressWindow>>('progressWindow')
const visible = ref(false)
const finished = ref(false)
const error = ref('')
const progress = ref<{ index: number, total: number, mod: string }>()
const { status, abortController } = download(props.mods, props.vendor)
const showTimer = setTimeout(() => visible.value = true, 100)

watch(status, async state => {
  if (state.type === 'downloading') {
    progress.value = state
    return
  }
  if (state.type !== 'done' && state.type !== 'error') return

  clearTimeout(showTimer)
  visible.value = true
  if (state.type === 'error') {
    console.warn('Не удалось загрузить модификации', state.error)
    error.value = 'Не удалось загрузить модификации. Проверьте подключение и попробуйте ещё раз.'
  } else {
    try {
      await exportArchive(state.mods, props.vendor)
      await progressWindow.value?.waitForProgress()
    } catch (cause) {
      console.warn('Не удалось создать архив', cause)
      error.value = 'Не удалось создать архив. Попробуйте ещё раз.'
    }
  }

  progress.value = undefined
  finished.value = true
}, { immediate: true })

function onClose() {
  if (!finished.value && status.value.type === 'done') return
  if (!finished.value) abortController.abort()
  visible.value = false
}

onUnmounted(() => {
  clearTimeout(showTimer)
  abortController.abort()
})
</script>

<style lang="scss" scoped>
.done {
  position: relative;
  display: grid;
  align-content: center;
  min-height: 100%;
  text-align: center;
  box-sizing: border-box;
  padding: 0 min(80px, 18vw);

  h1 {
    font-size: 2.5rem;
    margin: 0 0 20px;
  }

  .medal {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: min(100px, 18vw);
    user-select: none;
    pointer-events: none;
  }
}
</style>
