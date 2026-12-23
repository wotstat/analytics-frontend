<template>
  <div class="modal-window">
    <div class="background" @click="emit('close')"></div>
    <div class="modal" :class="{ large: isLarge, multiline, 'timed-collapse': timedCollapse }" :style="headerStyle">
      <header ref="header" :class="{ 'show-border': showHeaderBorder }">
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

      <main ref="scroll"
        class="nice-scrollbar"
        :style="{ '--scrollbar-width': `${scrollbarWidth}px` }"
        @scroll="handleScroll">
        <template v-if="isLarge">
          <h1
            ref="largeTitle"
            class="large-title"
            :class="{ pinned: !multiline }"
            :style="{ opacity: largeOpacity }">{{ title }}</h1>
          <div v-if="slots['header-content']"
            ref="headerContent"
            class="content-line"
            :class="{ pinned: !multiline || scrollTop > pinStart }">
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
const scrollbarWidth = computed(() => {
  const el = scroll.value
  return el ? el.offsetWidth - el.clientWidth : 0
})
const scrollTop = ref(0)
const maxScrollTop = ref(0)
const atEnd = useElementVisibility(scrollEnd, { scrollTarget: scroll, initialValue: true })

const largeTitle = useTemplateRef('largeTitle')
const controls = useTemplateRef('controls')
const header = useTemplateRef('header')
const headerContent = useTemplateRef('headerContent')
const body = useTemplateRef('body')
const pinStart = ref(0)
const controlsWidth = ref(0)
const lineHeight = ref(0)
const titleHeight = ref(0)
const lastLineStart = computed(() => {
  if (!largeTitle.value || titleHeight.value <= lineHeight.value) return 0
  // После text-box-trim высота текста равна высоте заглавных букв плюс один line-height за каждый перенос.
  const lines = Math.ceil(titleHeight.value / lineHeight.value)
  return (lines - 1) * lineHeight.value
})
const multiline = computed(() => lastLineStart.value > 0)
const compactFadeEnd = 0.85
const canCollapse = computed(() => multiline.value && maxScrollTop.value > lastLineStart.value)
const timedCollapse = computed(() => canCollapse.value
  && maxScrollTop.value < lastLineStart.value + lineHeight.value * compactFadeEnd)
const showHeaderBorder = computed(() => scrollTop.value > pinStart.value)

const { width: headerWidth } = useElementSize(() => largeTitle.value && scroll.value)
const { height: headerContentHeight } = useElementSize(headerContent, undefined, { box: 'border-box' })

const largeOpacity = computed(() => 1 - titleFade(0, 0.8))
const compactOpacity = computed(() => titleFade(0.3, compactFadeEnd))

const headerStyle = computed(() => {
  if (!largeTitle.value) return
  return {
    '--title-cap-height': `${titleHeight.value - lastLineStart.value}px`,
    '--controls-width': `${controlsWidth.value}px`,
    '--header-width': headerWidth.value ? `${headerWidth.value}px` : undefined,
    '--header-content-height': `${headerContentHeight.value}px`,
  }
})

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

function updateScrollMetrics() {
  const el = scroll.value
  if (!el) return
  maxScrollTop.value = el.scrollHeight - el.clientHeight

  // Строка под заголовком доезжает до компактной шапки чуть позже начала затухания.
  pinStart.value = multiline.value && body.value && header.value
    ? body.value.offsetTop - header.value.offsetHeight
    : 0
}

useResizeObserver([scroll, body, largeTitle], updateScrollMetrics)
watch([titleHeight, headerContentHeight], updateScrollMetrics, { flush: 'post' })

useNoScroll()
onKeyDown('Escape', () => emit('close'))

</script>


<style lang="scss" scoped>
$border-width: 1px;
$border-transparent: $border-width solid transparent;
$border: $border-width solid rgba(255, 255, 255, 0.05);
$header-inset: 1px;
$modal-padding: 15px;
// У заглавных букв вроде «М» и «Н» остаётся около 2px слева, а верхний просвет убирает text-box-trim.
$large-title-padding-block: $modal-padding + 2px;
$compact-title-height: 50px;
$inner-radius: calc(var(--title-line-height) / 2);
$header-row-height: calc(var(--header-content-height, 0px) + $border-width);

// При смене режима в WebKit явно прерываем переход по времени.
.large-title,
.compact-title {
  transition: none;
}

.timed-collapse {
  .large-title,
  .compact-title {
    transition: opacity 0.2s ease-in-out;
  }
}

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
    --title-line-height: #{$compact-title-height};

    border-radius: calc($inner-radius + $border-width);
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
      padding: 0 $modal-padding;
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
        height: var(--title-line-height);

        .controls {
          margin: 0 calc($inner-radius - 15px) 0 auto;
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
      --scrollbar-inset: calc((#{$modal-padding} - var(--scrollbar-width)) / 2);
      --content-end: calc(#{$modal-padding} - var(--scrollbar-inset) - var(--scrollbar-width));

      margin: 0 var(--scrollbar-inset) 0 $modal-padding;
      overflow-y: scroll;
      scrollbar-gutter: stable;
      padding-right: var(--content-end);
      padding-bottom: $modal-padding;
      flex: 1;

      &::-webkit-scrollbar-track {
        margin-block-end: $modal-padding;
        margin-block-start: calc(var(--expanded-header-height, 0px) + var(--margin-block-start, 0px));
      }
    }

    &.large {
      --large-title-height: #{max($compact-title-height, var(--title-cap-height, 0px) + 2 * $large-title-padding-block)};
      --expanded-header-height: #{calc(var(--large-title-height) + $header-row-height)};
      --pinned-height: #{calc(var(--title-line-height) + $header-row-height)};
      position: relative;
      isolation: isolate;

      &:not(.multiline) {
        --title-line-height: var(--large-title-height);
      }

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
      $scroll-radius: calc($inner-radius - $header-inset);
      $scroll-title-height: calc(var(--title-line-height) - $header-inset);
      $content-start: $modal-padding - $header-inset;

      display: grid;
      grid-template-columns: minmax(0, 1fr);
      // При закреплении шапки её строки сохраняют место в скролле.
      grid-template-rows: auto $header-row-height;
      align-content: start;
      margin: $header-inset var(--scrollbar-inset) 0 $header-inset;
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
        padding-block: ($large-title-padding-block - $header-inset) $large-title-padding-block;
        padding-inline: $content-start calc($modal-padding + var(--controls-width, 0px));
        font-size: 36px;
        line-height: 40px;
        text-box-edge: cap alphabetic;
        text-box-trim: trim-both;
        white-space: pre-line;
        overflow-wrap: anywhere;

        &.pinned {
          top: $header-inset;
        }
      }

      .content-line {
        align-self: start;
        position: sticky;
        inset: $scroll-title-height auto auto 0;
        z-index: 2;

        &.pinned {
          top: var(--title-line-height);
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
        margin-inline: $content-start var(--content-end);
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

      main {
        --scrollbar-inset: 3px;
      }

      &.large>main {
        --scrollbar-inset: 2px;

        .large-title {
          font-size: 30px;
          line-height: 32px;
        }
      }
    }
  }
}
</style>
