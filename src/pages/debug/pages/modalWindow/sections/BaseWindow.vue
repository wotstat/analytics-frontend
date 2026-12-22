<template>
  <DebugSection title="Базовое окно" id="base"
    description="ModalWindow — Teleport в body + Transition + ModalWindowContent. Пропсы, слоты и порядок событий open → before-open → close → after-close сверены по коду."
    source="src/shared/ui/modalWindow/ModalWindow.vue">

    <div class="debug-row">
      <button class="debug-btn" @click="showPattern = true">Открыть окно с фоном</button>
      <span class="debug-hint">При прокрутке полосы должны оставаться неподвижными и совпадать на границе шапки.</span>
    </div>

    <ModalWindow
      class="debug-pattern-background"
      title="Проверка прокрутки многострочного заголовка на цветном фоне"
      title-size="large"
      :display="showPattern"
      @close="showPattern = false">
      <p v-for="n in 80" :key="n" class="sample-row">Строка содержимого {{ n }}</p>
    </ModalWindow>

    <table class="debug-table">
      <thead>
        <tr>
          <th>компонент</th>
          <th>пропсы</th>
          <th>события</th>
          <th>слоты</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th>ModalWindow</th>
          <td>title, titleSize?, display, marginBlockStart?</td>
          <td>close, before-open, after-close</td>
          <td>default, header, controls, header-content, footer-content</td>
        </tr>
        <tr>
          <th>ModalWindowContent</th>
          <td>title, titleSize?, hideCloseButton?</td>
          <td>close</td>
          <td>default, header, controls, header-content, footer-content</td>
        </tr>
      </tbody>
    </table>

    <p class="debug-note">
      По умолчанию заголовок занимает одну строку (compact). Выбери large и сузь окно или введи длинный текст.
      При прокрутке многострочный заголовок свернётся до одной строки. Короткий останется крупным.
    </p>

    <div class="debug-row">
      <label class="debug-control">
        <span class="debug-label">title</span>
        <input type="text" v-model="title">
      </label>
      <label class="debug-control">
        <span class="debug-label">titleSize</span>
        <select v-model="titleSize">
          <option value="compact">compact</option>
          <option value="large">large</option>
        </select>
      </label>
      <label class="debug-control">
        <span class="debug-label">marginBlockStart (px)</span>
        <input type="number" v-model.number="marginBlockStart" placeholder="0">
      </label>
      <label class="debug-control">
        <input type="checkbox" v-model="recipeBackground">
        <span class="debug-label">Фон рецепта енота</span>
      </label>
      <button class="debug-btn" @click="open">Открыть ModalWindow</button>
    </div>

    <ModalWindow
      :title="title || 'Без заголовка'"
      :title-size="titleSize"
      :class="{ 'debug-recipe-background': recipeBackground }"
      :display
      :margin-block-start="marginBlockStart || 0"
      @close="close"
      @before-open="push('before-open')"
      @after-close="push('after-close')">
      <template #controls>
        <span class="debug-value controls-marker">controls</span>
      </template>

      <template #header-content>
        <p class="debug-hint slot-hint">header-content: строка под заголовком, над скроллом</p>
      </template>

      <p v-for="n in 45" :key="n">Строка содержимого {{ n }} — default slot, скроллится вместе с main.</p>

      <template #footer-content>
        <p class="debug-hint slot-hint">footer-content: строка над футером, вне скролла</p>
      </template>
    </ModalWindow>

    <EventLog :entries="entries" @clear="clear" title="Жизненный цикл: open → before-open → close → after-close"
      empty="Нажми «Открыть ModalWindow»" />

    <p class="debug-note">
      <span class="debug-value">before-open</span> стреляет в момент начала transition-появления,
      <span class="debug-value">after-close</span> — только когда transition-исчезновение (0.3s) уже закончилось и
      ModalWindowContent размонтирован. Между своим <span class="debug-value">close</span> (по клику/Escape) и
      реальным исчезновением из DOM проходят эти же 0.3s — сравни время в логе.
    </p>

    <div class="debug-row">
      <label class="debug-control">
        <input type="checkbox" v-model="hideCloseButton">
        <span class="debug-label">hideCloseButton</span>
      </label>
      <button class="debug-btn" @click="directDisplay = true">Открыть ModalWindowContent напрямую</button>
    </div>

    <ModalWindowContent v-if="directDisplay" title="В обход ModalWindow" :hide-close-button="hideCloseButton"
      @close="directDisplay = false">
      <p>
        Этот экземпляр — ModalWindowContent без Teleport и без Transition, вызван прямо со страницы.
        Видимость крестика задаёт чекбокс выше.
      </p>
    </ModalWindowContent>
  </DebugSection>
</template>


<script setup lang="ts">
import { ref } from 'vue'
import DebugSection from '@/pages/debug/shared/DebugSection.vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import ModalWindowContent from '@/shared/ui/modalWindow/ModalWindowContent.vue'
import EventLog from '@/pages/debug/shared/EventLog.vue'
import { useEventLog } from '@/pages/debug/shared/useEventLog'

const title = ref('Статистика боёв на выбранной технике')
const titleSize = ref<'large' | 'compact'>('compact')
const marginBlockStart = ref(0)
const recipeBackground = ref(false)
const showPattern = ref(false)
const display = ref(false)
const hideCloseButton = ref(false)
const directDisplay = ref(false)

const { entries, push, clear } = useEventLog()

function open() {
  display.value = true
  push('open (клик по кнопке)')
}

function close() {
  push('close (получено событие @close)')
  display.value = false
}
</script>


<style scoped lang="scss">
:global(.modal-window.debug-pattern-background > .modal) {
  background:
    repeating-linear-gradient(130deg, #ffffff26 0 2px, transparent 2px 32px),
    linear-gradient(145deg, #164f65, #402755 55%, #1c2537);
}

.sample-row {
  padding-block: 8px;
  border-bottom: 1px solid #ffffff24;
}

:global(.modal-window.debug-recipe-background > .modal) {
  background:
    linear-gradient(180deg, #2c21198c, #1f1211),
    #1f1211 url('@/pages/services/pages/raccoonRecipes/background/raid.webp') 30% center / cover no-repeat;
}

.slot-hint {
  padding: 0 15px;
}

.controls-marker {
  padding: 0 0.4em;
}
</style>
