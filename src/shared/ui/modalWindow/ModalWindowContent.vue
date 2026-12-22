<template>
  <div class="modal-window">
    <div class="background" @click="emit('close')"></div>
    <div class="modal" :class="{ large: titleSize === 'large' && !slots.header }" :style="scrollStyle">
      <header :class="{ 'show-border': showHeaderBorder }">
        <slot name="header">
          <div class="title-line">
            <h1 v-if="titleSize === 'compact'" class="compact-title">{{ title }}</h1>
            <div v-else-if="multiline" class="compact-title" :style="{ opacity: compactOpacity }">
              {{ title }}
            </div>
            <div ref="controls" class="controls">
              <slot name="controls"></slot>
              <CloseButton v-if="!hideCloseButton" @click="emit('close')" />
            </div>
          </div>
          <div v-if="titleSize === 'compact' && slots['header-content']" class="content-line">
            <slot name="header-content"></slot>
          </div>
        </slot>
      </header>

      <main ref="scroll" class="nice-scrollbar" @scroll="handleScroll">
        <template v-if="titleSize === 'large' && !slots.header">
          <h1
            ref="largeTitle"
            class="large-title"
            :class="{ pinned: !multiline }"
            :style="{ opacity: largeOpacity }">{{ title }}</h1>
          <div
            ref="headerContent"
            class="content-line"
            :class="{ pinned: remainingTitleHeight === 0, 'show-border': showHeaderBorder }">
            <slot name="header-content"></slot>
          </div>
          <div class="body">
            <slot></slot>
          </div>
        </template>
        <slot v-else></slot>
      </main>

      <footer v-if="slots['footer-content']" :class="{ 'show-border': showFooterBorder }">
        <slot name="footer-content"></slot>
      </footer>
    </div>
  </div>
</template>


<script setup lang="ts">
import { computed, onMounted, ref, useSlots, useTemplateRef } from 'vue'
import { useNoScroll } from '../noScroll/noScroll'
import { onKeyDown, useElementSize, useResizeObserver } from '@vueuse/core'
import CloseButton from '@/shared/ui/modalWindow/buttons/closeButton/CloseButton.vue'
import { easeInOutSine } from '@/shared/ui/tween/easing'

const { titleSize = 'compact' } = defineProps<{
  title: string
  titleSize?: 'large' | 'compact'
  hideCloseButton?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const slots = useSlots()
const largeTitle = useTemplateRef('largeTitle')
const controls = useTemplateRef('controls')
const controlsWidth = ref(0)
const headerContent = useTemplateRef('headerContent')
const scroll = useTemplateRef('scroll')

const { height: headerContentHeight } = useElementSize(headerContent, undefined, { box: 'border-box' })
const { width: headerWidth } = useElementSize(() => largeTitle.value && scroll.value)

const scrollTop = ref(0)
const showFooterBorder = ref(false)

const titleHeight = ref(0)
const lineHeight = ref(0)
const multiline = computed(() => !!largeTitle.value && titleHeight.value > lineHeight.value)
const lastLineStart = computed(() => multiline.value ? titleHeight.value - lineHeight.value : 0)
const showHeaderBorder = computed(() => scrollTop.value > lastLineStart.value)

const remainingTitleHeight = computed(() => Math.max(0, lastLineStart.value - Math.max(0, scrollTop.value)))
const scrollStyle = computed(() => {
  if (!headerContent.value) return
  return {
    '--controls-width': `${controlsWidth.value}px`,
    '--header-width': headerWidth.value ? `${headerWidth.value}px` : undefined,
    '--header-content-height': `${headerContentHeight.value}px`,
    '--remaining-title-height': `${remainingTitleHeight.value}px`,
  }
})

const lastLineProgress = computed(() => multiline.value ? (scrollTop.value - lastLineStart.value) / lineHeight.value : 0)
const largeOpacity = computed(() => 1 - titleFade(0, 0.8))
const compactOpacity = computed(() => titleFade(0.3, 0.85))

function titleFade(start: number, end: number) {
  const progress = (lastLineProgress.value - start) / (end - start)
  return easeInOutSine(Math.min(1, Math.max(0, progress)))
}

useNoScroll()

function measureControls() {
  controlsWidth.value = controls.value?.offsetWidth ?? 0
}

// Новый отступ может изменить число строк. Разносим замеры кнопок и заголовка по кадрам.
useResizeObserver(() => largeTitle.value && controls.value, () => requestAnimationFrame(measureControls))

useResizeObserver(largeTitle, ([entry]) => {
  lineHeight.value = parseFloat(getComputedStyle(entry.target).lineHeight)
  titleHeight.value = Math.round(entry.contentRect.height)
  handleScroll()
})

function handleScroll() {
  const target = scroll.value
  if (!target) return
  scrollTop.value = target.scrollTop
  showFooterBorder.value = target.scrollHeight - target.scrollTop > target.clientHeight + 1
}

onMounted(() => {
  if (largeTitle.value) measureControls()
  handleScroll()
})
onKeyDown('Escape', () => emit('close'))

</script>


<style lang="scss" scoped>
$border-transparent: 1px solid transparent;
$border: 1px solid rgba(255, 255, 255, 0.05);
$title-height: 50px;

.modal-window {
  position: fixed;
  inset: 0;
  z-index: 1000;

  display: flex;

  .background {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: -1;
  }

  .modal {
    border-radius: calc($title-height / 2 + 1px);
    box-sizing: border-box;

    background-color: rgb(38, 38, 38);
    border: 1px solid rgba(255, 255, 255, 0.05);
    box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);

    width: 800px;
    height: 900px;
    max-height: calc(100dvh - 30px);
    max-width: calc(100vw - 30px);
    margin: auto;
    display: flex;
    flex-direction: column;

    .compact-title {
      margin: 0;
      padding: 0 15px;
      font-size: 19px;
      font-weight: bold;
      line-height: 1.1;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    >header {
      border-bottom: $border-transparent;

      &.show-border {
        border-bottom: $border;
      }

      .title-line {
        display: flex;
        justify-content: space-between;
        align-items: center;
        min-height: $title-height;
        max-height: $title-height;
        padding: 0;

        .controls {
          margin-right: 10px;
          display: flex;
          flex: none;
        }
      }
    }

    footer {
      border-top: $border-transparent;

      &.show-border {
        border-top: $border;
      }
    }

    main {
      margin: 0 15px;
      overflow-y: scroll;
      scrollbar-gutter: stable;
      margin-right: 3px;
      padding-right: 3px;
      padding-bottom: 15px;
      flex: 1;

      &::-webkit-scrollbar-track {
        margin-block-end: 15px;
        margin-block-start: var(--margin-block-start, 0px);
      }
    }

    &.large {
      --pinned-height: calc(#{$title-height} + var(--header-content-height, 0px));
      position: relative;
      isolation: isolate;

      // Шапка остаётся на месте при оттягивании скролла в iOS.
      >header {
        position: absolute;
        inset: 0 0 auto;
        z-index: 3;
        border-bottom: none;
        pointer-events: none;

        .controls {
          margin-left: auto;
          align-items: center;
          pointer-events: auto;
        }
      }

      // Фон совпадает с окном по размеру, но виден только под шапкой до края скроллбара.
      &::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background: inherit;
        border-radius: inherit;
        clip-path: inset(0 calc(100% - var(--header-width, 100%)) calc(100% - var(--pinned-height)) 0);
      }
    }

    &.large>main {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      // При закреплении шапки её строки сохраняют место в скролле.
      grid-template-rows: max-content var(--header-content-height, max-content) max-content;
      align-content: start;
      margin: 0 2px 0 0;
      padding-inline: 0;
      border-top-left-radius: inherit;
      border-top-right-radius: inherit;

      // Оставляем область для начала прокрутки поверх скрытого под заголовком контента.
      &::before {
        content: '';
        grid-area: 1 / 1;
        position: sticky;
        inset: 0 auto auto 0;
        z-index: 1;
        height: $title-height;
      }

      &::-webkit-scrollbar-track {
        margin-block-start: calc(var(--pinned-height) + var(--remaining-title-height, 0px) + var(--margin-block-start, 0px));
      }

      .large-title {
        grid-area: 1 / 1;
        position: sticky;
        left: 0;
        z-index: 2;
        margin: 0;
        padding-inline: 15px calc(15px + var(--controls-width, 0px));
        font-size: 36px;
        line-height: 40px;
        padding-block: 5px;
        white-space: pre-line;
        overflow-wrap: anywhere;

        &.pinned {
          top: 0;
          pointer-events: none;
        }
      }

      .content-line {
        grid-row: 2;
        align-self: start;
        position: sticky;
        inset: $title-height auto auto 0;
        z-index: 2;
        border-bottom: $border-transparent;

        &.show-border {
          border-bottom: $border;
        }
      }

      // Относительно .modal, чтобы при оттягивании за край main шапка оставалась на месте.
      .pinned {
        position: absolute;
        width: var(--header-width, 100%);
        box-sizing: border-box;
      }

      .body {
        grid-row: 3;
        min-width: min-content;
        margin-inline: 15px 4px;
        isolation: isolate;
      }
    }

    &:has(footer) {
      main {
        padding-bottom: 5px;

        &::-webkit-scrollbar-track {
          margin-block-end: 5px;
        }
      }
    }
  }

  @media screen and (max-width: 700px) {
    .modal {
      width: 100vw;
      max-width: 100vw;
      height: calc(100dvh - 30px);
      max-height: 100vh;
      margin: 0;
      margin-top: auto;

      border-bottom-left-radius: 0;
      border-bottom-right-radius: 0;

      &.large>main .large-title {
        font-size: 32px;
      }
    }
  }
}
</style>
