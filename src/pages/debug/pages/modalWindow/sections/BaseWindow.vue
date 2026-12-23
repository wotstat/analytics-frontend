<template>
  <DebugSection title="Базовое окно" id="base"
    description="ModalWindow — Teleport в body + Transition + ModalWindowContent. Пропсы, слоты и порядок событий open → before-open → close → after-close сверены по коду."
    source="src/shared/ui/modalWindow/ModalWindow.vue">

    <div class="debug-row" id="backgrounds">
      <button class="debug-btn" @click="preview = 'pattern'">Открыть окно с полосами</button>
      <button class="debug-btn" @click="preview = 'installer'">Открыть с градиентами установщика</button>
      <span class="debug-hint">При прокрутке фон должен оставаться неподвижным и совпадать на границе шапки.</span>
    </div>

    <ModalWindow
      :class="`debug-${preview}-background`"
      title="Проверка прокрутки многострочного заголовка на цветном фоне"
      title-size="large"
      :display="!!preview"
      @close="preview = undefined">
      <p v-for="n in 80" :key="n" class="sample-row">Строка содержимого {{ n }}</p>
    </ModalWindow>

    <div class="debug-row" id="short-scroll">
      <button class="debug-btn" @click="showShortScroll = true">Открыть окно с короткой прокруткой</button>
      <label class="debug-control">
        <input type="checkbox" v-model="fourLines">
        <span class="debug-label">Заголовок в 4 строки</span>
      </label>
      <label class="debug-control">
        <span class="debug-label">Длина прокрутки</span>
        <select v-model="distanceIndex">
          <option v-for="(offset, index) in scrollOffsets" :key="index" :value="index">
            {{ lastLineStart + offset }} px
          </option>
        </select>
      </label>
      <span class="debug-hint">
        До {{ lastLineStart }} px включительно заголовок остаётся large.
        При длине прокрутки {{ lastLineStart + 1 }}–{{ lastLineStart + fadeDistance - 1 }} px переход в compact занимает 200 мс,
        от {{ lastLineStart + fadeDistance }} px — следует за прокруткой.
      </span>
    </div>

    <ModalWindow
      class="debug-short-scroll"
      :title="fourLines ? 'Проверка\nзаголовка\nв четыре\nстроки' : 'Короткая\nпрокрутка'"
      title-size="large"
      :display="showShortScroll"
      @close="showShortScroll = false">
      <div class="short-list" :style="{ '--scroll-offset': `${scrollOffsets[distanceIndex]}px` }">
        <p v-for="n in 7" :key="n">Строка содержимого {{ n }}</p>
        <p>Конец списка</p>
      </div>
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
      Многострочный заголовок свернётся, когда последняя строка начнёт уходить за верхний край. Однострочный останется крупным.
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
        <span class="debug-label">Фон</span>
        <select v-model="background">
          <option value="">Обычный</option>
          <option value="recipe">Рецепт енота</option>
          <option value="installer">Градиенты установщика</option>
        </select>
      </label>
      <button class="debug-btn" @click="open">Открыть ModalWindow</button>
    </div>

    <ModalWindow
      :title="title || 'Без заголовка'"
      :title-size="titleSize"
      :class="background && `debug-${background}-background`"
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
import { computed, ref } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import DebugSection from '@/pages/debug/shared/DebugSection.vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'
import ModalWindowContent from '@/shared/ui/modalWindow/ModalWindowContent.vue'
import EventLog from '@/pages/debug/shared/EventLog.vue'
import { useEventLog } from '@/pages/debug/shared/useEventLog'

const title = ref('Статистика боёв на выбранной технике')
const titleSize = ref<'large' | 'compact'>('compact')
const marginBlockStart = ref(0)
const background = ref('')
const preview = ref<'pattern' | 'installer'>()
const showShortScroll = ref(false)
const fourLines = ref(false)
const distanceIndex = ref(2)
const mobile = useMediaQuery('(max-width: 700px)')
const lineHeight = computed(() => mobile.value ? 32 : 40)
const lastLineStart = computed(() => lineHeight.value * (fourLines.value ? 3 : 1))
const fadeDistance = computed(() => Math.ceil(lineHeight.value * 0.85))
const scrollOffsets = computed(() => [3 - lineHeight.value, 0, 1, fadeDistance.value - 1, fadeDistance.value])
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

:global(.modal-window.debug-installer-background > .modal) {
  background:
    radial-gradient(ellipse min(620px, 72vw) 540px at 0 310px, rgb(85 141 104 / 9.75%), transparent),
    radial-gradient(ellipse min(710px, 78vw) 600px at 100% calc(100% - 200px), rgb(83 137 99 / 8.25%), transparent),
    linear-gradient(125deg, transparent 30%, #0b0f1440 51%, transparent 72%),
    radial-gradient(ellipse 85% 125% at 110% 0%, #0e1319 8%, #13191f99 40%, transparent 88%),
    radial-gradient(ellipse 85% 60% at -10% 105%, #0f131880, transparent 85%),
    #1b1f23;
  background-repeat: no-repeat;
}

.sample-row {
  padding-block: 8px;
  border-bottom: 1px solid #ffffff24;
}

:global(.modal-window.debug-short-scroll > .modal) {
  container-type: size;
}

.short-list {
  // Отсчитываем прокрутку от момента, когда последняя строка доходит до шапки.
  height: calc(100cqh - var(--expanded-header-height) - 15px + var(--scroll-offset));
  display: grid;

  p {
    display: flex;
    align-items: center;
    line-height: 20px;
    border-bottom: 1px solid #ffffff24;
  }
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
