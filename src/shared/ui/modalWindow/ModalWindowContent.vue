<template>
  <div class="modal-window">
    <div class="background" @click="emit('close')"></div>
    <div class="modal" :class="{ large: isLarge, 'timed-collapse': timedCollapse }" :style="headerStyle">
      <header :class="{ 'show-border': showHeaderBorder }">
        <slot name="header">
          <div class="title-line">
            <h1 v-if="!isLarge" class="compact-title">{{ title }}</h1>
            <div v-else-if="canCollapse"
              class="compact-title"
              :class="{ selectable: compactOpacity > largeOpacity }"
              :style="{ opacity: compactOpacity }">
              {{ title }}
            </div>
            <div ref="controls" class="controls">
              <slot name="controls"></slot>
              <CloseButton v-if="!hideCloseButton" @click="emit('close')" />
            </div>
          </div>
          <div v-if="!isLarge && slots['header-content']" class="content-line">
            <slot name="header-content"></slot>
          </div>
        </slot>
      </header>

      <main ref="scroll" class="nice-scrollbar" @scroll="handleScroll">
        <template v-if="isLarge">
          <h1
            ref="largeTitle"
            class="large-title"
            :class="{ pinned: !multiline }"
            :style="{ opacity: largeOpacity }">{{ title }}</h1>
          <div v-if="slots['header-content']"
            ref="headerContent"
            class="content-line"
            :class="{ pinned: scrollTop >= lastLineStart }">
            <slot name="header-content"></slot>
          </div>
          <div ref="body" class="body">
            <slot></slot>
          </div>
        </template>
        <slot v-else></slot>
        <div v-if="slots['footer-content']" ref="scrollEnd" class="scroll-end"></div>
      </main>

      <footer v-if="slots['footer-content']" :class="{ 'show-border': !atEnd }">
        <slot name="footer-content"></slot>
      </footer>
    </div>
  </div>
</template>


<script setup lang="ts">
import { computed, ref, toRef, useSlots, useTemplateRef, watch } from 'vue'
import { useNoScroll } from '../noScroll/noScroll'
import { onKeyDown, useElementSize, useElementVisibility, useResizeObserver } from '@vueuse/core'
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
const isLarge = toRef(() => titleSize === 'large' && !slots.header)

const scroll = useTemplateRef('scroll')
const scrollEnd = useTemplateRef('scrollEnd')
const scrollTop = ref(0)
const maxScrollTop = ref(0)
const atEnd = useElementVisibility(scrollEnd, { scrollTarget: scroll, initialValue: true })

const largeTitle = useTemplateRef('largeTitle')
const controls = useTemplateRef('controls')
const headerContent = useTemplateRef('headerContent')
const body = useTemplateRef('body')
const controlsWidth = ref(0)
const lineHeight = ref(0)
const titleHeight = ref(0)
const lastLineStart = computed(() => largeTitle.value ? Math.max(0, titleHeight.value - lineHeight.value) : 0)
const multiline = computed(() => lastLineStart.value > 0)
const compactFadeEnd = 0.85
const canCollapse = computed(() => multiline.value && maxScrollTop.value > lastLineStart.value)
const timedCollapse = computed(() => canCollapse.value
  && maxScrollTop.value < lastLineStart.value + lineHeight.value * compactFadeEnd)
const showHeaderBorder = computed(() => scrollTop.value > lastLineStart.value)

const { width: headerWidth } = useElementSize(() => largeTitle.value && scroll.value)
const { height: headerContentHeight } = useElementSize(headerContent, undefined, { box: 'border-box' })

const headerStyle = computed(() => {
  if (!largeTitle.value) return
  return {
    '--controls-width': `${controlsWidth.value}px`,
    '--header-width': headerWidth.value ? `${headerWidth.value}px` : undefined,
    '--header-content-height': `${headerContentHeight.value}px`,
  }
})

const largeOpacity = computed(() => 1 - titleFade(0, 0.8))
const compactOpacity = computed(() => titleFade(0.3, compactFadeEnd))

function titleFade(start: number, end: number) {
  const offset = scrollTop.value - lastLineStart.value
  if (!canCollapse.value || offset <= 0) return 0
  if (timedCollapse.value) return 1
  const progress = (offset / lineHeight.value - start) / (end - start)
  return easeInOutSine(Math.min(1, Math.max(0, progress)))
}

function handleScroll() {
  scrollTop.value = Math.max(0, scroll.value?.scrollTop ?? 0)
}

useResizeObserver(() => largeTitle.value && controls.value, ([entry]) => {
  requestAnimationFrame(() => controlsWidth.value = entry.contentRect.width)
})

useResizeObserver(largeTitle, ([entry]) => {
  lineHeight.value = parseFloat(getComputedStyle(entry.target).lineHeight)
  titleHeight.value = entry.contentRect.height
})

function updateMaxScrollTop() {
  const el = scroll.value
  if (el) maxScrollTop.value = el.scrollHeight - el.clientHeight
}

useResizeObserver([scroll, body, largeTitle], updateMaxScrollTop)
// Высота строки в скролле обновляется после применения --header-content-height.
watch(headerContentHeight, updateMaxScrollTop, { flush: 'post' })

useNoScroll()
onKeyDown('Escape', () => emit('close'))

</script>


<style lang="scss" scoped>
$border-width: 1px;
$border-transparent: $border-width solid transparent;
$border: $border-width solid rgba(255, 255, 255, 0.05);
$title-height: 50px;
$header-inset: 1px;
$inner-radius: calc($title-height / 2);
$header-row-height: calc(var(--header-content-height, 0px) + $border-width);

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
    border-radius: $inner-radius + $border-width;
    box-sizing: border-box;
    overflow: hidden;

    background-color: rgb(38, 38, 38);
    // Внешний background сбрасывает origin в padding-box, и под рамку попадает повтор градиента.
    background-origin: border-box !important;
    border: $border;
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
        align-items: center;
        height: $title-height;

        .controls {
          margin: 0 10px 0 auto;
          display: flex;
          align-items: center;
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
      margin: 0 3px 0 15px;
      overflow-y: scroll;
      scrollbar-gutter: stable;
      padding-right: 3px;
      padding-bottom: 15px;
      flex: 1;

      &::-webkit-scrollbar-track {
        margin-block-end: 15px;
        margin-block-start: calc(var(--pinned-height, 0px) + var(--margin-block-start, 0px));
      }
    }

    .large-title,
    .compact-title {
      transition: none;
    }

    &.timed-collapse {
      .large-title,
      .compact-title {
        transition: opacity 0.2s ease-in-out;
      }
    }

    &.large {
      --pinned-height: #{calc($title-height + $header-row-height)};
      position: relative;
      isolation: isolate;

      // Шапка остаётся на месте при оттягивании скролла в iOS.
      >header {
        position: absolute;
        inset: 0 0 auto;
        z-index: 3;
        height: var(--pinned-height);
        box-sizing: border-box;
        pointer-events: none;

        .compact-title.selectable,
        .controls {
          pointer-events: auto;
        }
      }

      // Фон совпадает с окном по внешнему контуру, видимая часть не заходит на рамку и скроллбар.
      &::before {
        $inset: $border-width + $header-inset;

        content: '';
        position: absolute;
        inset: -$border-width;
        z-index: 1;
        pointer-events: none;
        background: inherit;
        padding: $inset;
        border-radius: inherit;
        background-clip: content-box;
        clip-path: inset(0 calc(100% - var(--header-width, 100%) - $inset) calc(100% - var(--pinned-height) - $border-width) 0);
      }
    }

    &.large>main {
      $scroll-radius: $inner-radius - $header-inset;
      $scroll-title-height: $title-height - $header-inset;
      $content-start: 15px - $header-inset;

      display: grid;
      grid-template-columns: minmax(0, 1fr);
      // При закреплении шапки её строки сохраняют место в скролле.
      grid-template-rows: auto $header-row-height;
      align-content: start;
      margin: $header-inset 2px 0 $header-inset;
      border-radius: $scroll-radius $scroll-radius 0 0;
      padding-inline: 0;

      // Оставляем область для начала прокрутки поверх скрытого под заголовком контента.
      &::before {
        content: '';
        grid-area: 1 / 1;
        position: sticky;
        inset: 0 auto auto 0;
        z-index: 1;
        height: $scroll-title-height;
      }

      .large-title {
        grid-area: 1 / 1;
        position: sticky;
        left: 0;
        z-index: 2;
        margin: 0;
        padding-inline: $content-start calc(15px + var(--controls-width, 0px));
        font-size: 36px;
        line-height: 40px;
        padding-block: (5px - $header-inset) 5px;
        white-space: pre-line;
        overflow-wrap: anywhere;

        &.pinned {
          top: $header-inset;
          pointer-events: none;
        }
      }

      .content-line {
        align-self: start;
        position: sticky;
        inset: $scroll-title-height auto auto 0;
        z-index: 2;

        &.pinned {
          top: $title-height;
        }
      }

      // Относительно .modal, чтобы при оттягивании за край main шапка оставалась на месте.
      .pinned {
        position: absolute;
        left: $header-inset;
        width: var(--header-width, 100%);
        box-sizing: border-box;
      }

      .body {
        grid-row: 3;
        margin-inline: $content-start 4px;
        isolation: isolate;
      }

      .scroll-end {
        grid-row: 4;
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
