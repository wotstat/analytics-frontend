<template>
  <ModalWindow
    :display="visible && looksLikeModsFolder !== undefined"
    title="Игра не обнаружена"
    title-size="large"
    class="folder-error-popup"
    @close="visible = false"
    @after-close="emit('close')">
    <div v-if="looksLikeModsFolder || isVersionFolder" class="hint">
      <strong>Почти правильно</strong>
      <p>
        Вы выбрали папку {{ isVersionFolder ? 'с версией ' : '' }}<code>{{ handle.name }}</code>.
        Выберите корневую папку игры.
      </p>
      <div class="path">
        <span>…/</span>
        <span class="target">GAME</span>
        <span>/</span>
        <span :class="{ current: looksLikeModsFolder }">{{ looksLikeModsFolder ? handle.name : 'mods' }}</span>
        <span>/</span>
        <span :class="{ current: isVersionFolder }">{{ isVersionFolder ? handle.name : latestGameVersion?.lesta.modsFolder }}</span>
      </div>
    </div>

    <div v-else class="layout">
      <div class="hint">
        <strong>Папка <code>{{ handle.name }}</code> не является папкой игры.</strong>
        <p>
          Необходимо выбрать папку, в которую у вас установлена игра. В ней должны быть файл
          <code>Tanki.exe</code> или <code>WorldOfTanks.exe</code>, а также папка <code>mods</code>.
        </p>
        <p>
          Определить эту папку можно с помощью лаунчера игры: нажмите кнопку <code>Настройки игры</code> → <code>Показать в папке</code>.
        </p>
      </div>
      <img :src="ShowGameFolder" alt="Показать в папке">
    </div>
  </ModalWindow>
</template>

<script setup lang="ts">
import { computedAsync } from '@vueuse/core'
import { computed, ref } from 'vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import { latestGameVersion } from '@/shared/game/domain/gameVersion'
import ShowGameFolder from '../assets/show-game-folder.jpg'

const { handle } = defineProps<{ handle: FileSystemDirectoryHandle }>()
const emit = defineEmits<{ close: [] }>()
const visible = ref(true)

const versionPattern = /^\d+\.\d+\.\d+\.\d+$/
const isVersionFolder = computed(() => versionPattern.test(handle.name))
const looksLikeModsFolder = computedAsync(async () => {
  if (handle.name !== 'mods' && handle.name !== 'res_mods') return false
  try {
    for await (const entry of handle.values()) {
      if (entry.kind === 'directory' && versionPattern.test(entry.name)) return true
    }
  } catch (error) {
    console.warn('Не удалось проверить содержимое папки модов', error)
  }
  return false
})
</script>

<style lang="scss" scoped>
:global(.folder-error-popup.modal-window > .modal) {
  height: auto;
  width: 640px;
}

.layout {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 16px;

  .hint {
    flex: 1 1 270px;
  }

  img {
    width: min(290px, 100%);
    height: auto;
    border-radius: 10px;
  }
}

.hint {
  display: grid;
  gap: 14px;
  min-width: 0;
  overflow-wrap: anywhere;

  code {
    font-size: 14px;
    border-radius: 5px;
    background-color: #1e1e1e;
    border: 1px solid #555;
    padding: 2px 4px;
  }
}

.path {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  padding: 8px;
  border-radius: 7px;
  color: #aaa;
  background-color: #1e1e1e;
  border: 1px solid #555;
  font-family: SFMono-Regular, Consolas, Liberation Mono, Menlo, monospace;

  .target {
    font-weight: bold;
    color: #ff9800;
  }

  .current {
    font-weight: bold;
  }
}
</style>
