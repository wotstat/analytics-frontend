<template>
  <figure
    ref="carousel"
    class="carousel"
    :style="{ height: inlineHeight, '--slide-spring': slideSpring }"
    @pointerdown="suppressClick = false"
    @dragstart.prevent="suppressClick = true"
    @click.capture="suppressClick && $event.detail && $event.stopPropagation()">
    <dialog
      ref="viewer"
      class="viewer"
      @keydown.esc.stop
      @keydown.left.prevent="step(-1)"
      @keydown.right.prevent="step(1)"
      @close="inlineHeight = undefined">
      <CloseButton class="close" @click="viewer?.close()" />
    </dialog>

    <Teleport :to="viewer" :disabled="!expanded">
      <div class="stage" @click="toggleViewer">
        <div
          ref="track"
          class="track"
          :class="{ dragging: drag, settling, fitted: !expanded && slideRatio }"
          :style="{ columnGap: `${slideGap}px`, '--slide-ratio': slideRatio }"
          @load.capture="updateSlideRatio"
          @pointerdown="startDrag"
          @pointermove="moveDrag"
          @pointerup="finishDrag"
          @lostpointercapture="finishDrag"
          @wheel.passive="stopSettling"
          @scroll="syncSlide">
          <img v-if="slides.length > 1" :src="slides[slides.length - 1].src" loading="lazy" />
          <slot />
          <img v-if="slides.length > 1" :src="slides[0].src" loading="lazy" />
        </div>
        <button v-if="!expanded" type="button" class="expand">
          <FullscreenOpenIcon class="icon" />
        </button>
      </div>
      <div v-if="slides.length > 1" class="controls">
        <div v-if="!expanded" class="previews" ref="previews">
          <button v-for="(slide, index) in slides"
            :key="index"
            type="button"
            :class="{ active: index === active }"
            @click="select(index)">
            <img :src="slide.src" loading="lazy" />
          </button>
        </div>
        <button type="button" class="arrow previous" @click="step(-1)">
          <DropdownArrow horizontal angle="large" />
        </button>
        <span class="counter" :data-total="slides.length">
          <span>{{ active + 1 }} / {{ slides.length }}</span>
        </span>
        <button type="button" class="arrow" @click="step(1)">
          <DropdownArrow horizontal angle="large" />
        </button>
      </div>
    </Teleport>
  </figure>
</template>

<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { animate, spring, springValue, wrap } from 'motion'
import FullscreenOpenIcon from '@/assets/icons/fullscreenOpen.svg'
import CloseButton from '@/shared/ui/modalWindow/buttons/closeButton/CloseButton.vue'
import { releaseNoScroll, requestNoScroll } from '@/shared/ui/noScroll/noScroll'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'

const carousel = useTemplateRef('carousel')
const viewer = useTemplateRef('viewer')
const inlineHeight = ref<string>()
const expanded = computed(() => inlineHeight.value !== undefined)
const track = useTemplateRef('track')
const { width: trackWidth } = useElementSize(track)
const slideGap = 8
const previews = useTemplateRef('previews')
const { width: previewWidth } = useElementSize(previews)
const slides = shallowRef<HTMLImageElement[]>([])
const slideRatio = ref<number>()
const active = ref(0)
type DragSample = { left: number, time: number }
const drag = shallowRef<{
  pointerId: number
  x: number
  y: number
  center: number
  left: number
  samples: DragSample[]
}>()
const springOptions = { stiffness: 625, damping: 50, restDelta: 0.0001, restSpeed: 0.01 }
const slideSpring = spring({ ...springOptions, keyframes: [0, 1] }).toString()
const arrowPosition = springValue<number>(1, springOptions)
let arrowTarget = 1
const settling = shallowRef<{ stop: () => void }>()
const suppressClick = ref(false)
const velocityWindowMs = 120
const minFlickDistance = 32
const flickSpeed = 650 // пикселей в секунду

onMounted(() => {
  if (!track.value) return
  slides.value = Array.from(track.value.querySelectorAll('img'))
  updateSlideRatio()
})

function updateSlideRatio() {
  const ratios = slides.value.filter(img => img.naturalHeight).map(img => img.naturalWidth / img.naturalHeight)
  if (!ratios.length) return

  // При близких пропорциях убираем поля по высоте, подрезая края максимум на 1%.
  const widest = Math.max(...ratios)
  slideRatio.value = widest <= Math.min(...ratios) * 1.01 ? widest : undefined
}

function toggleViewer() {
  if (!viewer.value || !carousel.value) return
  if (expanded.value) return viewer.value.close()

  // Сохраняем место карусели в тексте, пока она перенесена в диалог.
  inlineHeight.value = `${carousel.value.offsetHeight}px`
  viewer.value.showModal()
}

watch(expanded, (open, _, onCleanup) => {
  if (!open) return
  requestNoScroll()
  onCleanup(releaseNoScroll)
})

// После добавления копий по краям, переноса в диалог или поворота экрана
// заново выравниваем текущий кадр по ширине карусели.
watch([slides, expanded, trackWidth], () => {
  drag.value = undefined
  if (slides.value.length > 1) select(active.value)
}, { flush: 'post' })

// clientWidth округляет ширину, и к концу ленты ошибка накапливается до нескольких пикселей.
function slideStep(el: HTMLElement) {
  return (trackWidth.value || el.clientWidth) + slideGap
}

function startDrag(event: PointerEvent) {
  const el = track.value
  stopSettling()
  if (!el || event.pointerType !== 'mouse' || event.button !== 0 || slides.value.length < 2) return

  event.preventDefault()
  el.setPointerCapture(event.pointerId)
  drag.value = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    center: 0,
    left: el.scrollLeft,
    samples: [{ left: el.scrollLeft, time: event.timeStamp }]
  }
}

function moveDrag(event: PointerEvent) {
  const el = track.value
  const start = drag.value
  if (!el || !start || start.pointerId !== event.pointerId) return

  const stride = slideStep(el)
  const dx = start.x - event.clientX
  if (!suppressClick.value) {
    if (Math.hypot(dx, start.y - event.clientY) < 5) return
    suppressClick.value = true

    // У крайних копий переносим точку захвата к оригиналу с тем же смещением.
    const column = Math.round(el.scrollLeft / stride)
    start.center = (slideIndex(column) + 1) * stride
    start.left = start.center + el.scrollLeft - column * stride
    start.samples[0].left = start.left
  }

  el.scrollLeft = Math.max(start.center - stride, Math.min(start.left + dx, start.center + stride))
  if (start.samples.at(-1)?.left === el.scrollLeft) return

  start.samples.push({ left: el.scrollLeft, time: event.timeStamp })
  while (start.samples.length > 2 && start.samples[0].time < event.timeStamp - velocityWindowMs) {
    start.samples.shift()
  }
}

function releaseVelocity(samples: DragSample[], time: number) {
  const first = samples[0]
  const last = samples[samples.length - 1]
  const elapsed = Math.max(16, last.time - first.time)

  // Отпускание обычно приходит чуть позже последнего движения. При паузе скорость плавно гаснет.
  const pause = Math.max(0, time - last.time - 16)
  const velocity = (last.left - first.left) * 1000 / elapsed
  return velocity * Math.max(0, 1 - pause / velocityWindowMs)
}

function snapTarget(center: number, left: number, stride: number, velocity: number) {
  const offset = left - center
  if (Math.abs(offset) < minFlickDistance) return center

  // При равномерном торможении путь пропорционален квадрату скорости.
  // Считаем его в долях кадра, чтобы взмах работал одинаково на любой ширине.
  const direction = Math.sign(offset)
  const momentum = 0.5 * (velocity / flickSpeed) ** 2 * Math.sign(velocity)
  const projected = Math.abs(offset) / stride + direction * momentum
  return projected >= 0.5 ? center + direction * stride : center
}

function finishDrag(event: PointerEvent) {
  const el = track.value
  const start = drag.value
  if (!el || !start || start.pointerId !== event.pointerId) return
  if (event.type === 'pointerup') moveDrag(event)
  drag.value = undefined
  if (!suppressClick.value) return

  // При быстром взмахе захват может пропасть раньше pointerup.
  // Координаты lostpointercapture ненадёжны, но скорость картинки уже известна.
  const velocity = releaseVelocity(start.samples, event.timeStamp)
  const left = snapTarget(start.center, el.scrollLeft, slideStep(el), velocity)
  if (Math.abs(el.scrollLeft - left) < 1) return syncSlide()

  // Критическое демпфирование доводит кадр до цели без отскока.
  const frequency = 12 + Math.min(18, Math.abs(velocity) / 120)
  const maxSpeed = Math.abs(left - el.scrollLeft) * frequency
  settling.value = animate(el.scrollLeft, left, {
    type: 'spring',
    velocity: Math.max(-maxSpeed, Math.min(velocity, maxSpeed)),
    stiffness: frequency ** 2,
    damping: 2 * frequency,
    restDelta: 0.1,
    onUpdate: value => el.scrollLeft = value,
    onComplete: finishSettling
  })
}

function finishSettling() {
  settling.value = undefined
  syncSlide()
}

function stopSettling() {
  settling.value?.stop()
  settling.value = undefined
}

onScopeDispose(stopSettling)

function slideIndex(column: number) {
  return wrap(0, slides.value.length, column - 1)
}

function syncSlide() {
  const el = track.value
  if (!el?.clientWidth || slides.value.length < 2 || el.clientWidth !== Math.round(trackWidth.value)) return

  const stride = slideStep(el)
  const column = Math.round(el.scrollLeft / stride)
  active.value = slideIndex(column)
  if (column === active.value + 1) return

  // Когда копия целиком в кадре, возвращаемся к её оригиналу без видимого сдвига.
  if (drag.value || settling.value) return
  if (Math.abs(el.scrollLeft - column * stride) >= 1) return
  el.scrollLeft = (active.value + 1) * stride
}

function select(index: number) {
  const el = track.value
  if (!el) return

  stopSettling()
  active.value = index
  el.scrollTo({ left: (index + 1) * slideStep(el), behavior: 'instant' })

  // При прерывании плавной прокрутки браузер может применить её последний сдвиг.
  requestAnimationFrame(() => {
    const left = (index + 1) * slideStep(el)
    if (active.value === index && Math.abs(el.scrollLeft - left) >= 1) el.scrollLeft = left
  })
}

arrowPosition.on('change', position => {
  const el = track.value
  if (!el || settling.value !== arrowPosition) return

  // На границе ленты сохраняем дробное смещение между соседними кадрами.
  el.scrollLeft = (slideIndex(position) + 1) * slideStep(el)
})
arrowPosition.on('animationComplete', finishSettling)

function step(direction: -1 | 1) {
  const el = track.value
  if (!el?.clientWidth || drag.value || slides.value.length < 2) return

  if (settling.value !== arrowPosition) {
    stopSettling()
    const position = el.scrollLeft / slideStep(el)
    arrowPosition.jump(position)
    arrowTarget = Math.round(position)
    settling.value = arrowPosition
  }

  // Повторные клики меняют цель одной пружины, сохраняя скорость движения.
  arrowTarget += direction
  arrowPosition.set(arrowTarget)
}

watch([active, previewWidth], ([index]) => {
  const strip = previews.value
  const button = strip?.children[index]
  if (!strip || !(button instanceof HTMLElement)) return

  const left = button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2
  strip.scrollTo({ left, behavior: 'smooth' })
})
</script>

<style lang="scss" scoped>
.carousel {
  margin: 1em 0;

  &:first-child {
    margin-top: 0;
  }
}

.stage {
  position: relative;
  cursor: zoom-in;

  .expand {
    position: absolute;
    top: 10px;
    right: 10px;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background-color: rgb(255 255 255 / 15%);
    backdrop-filter: blur(8px);
    color: white;
    transition: opacity 0.15s ease-out, background-color 0.15s ease-out;

    .icon {
      width: 22px;
      filter: drop-shadow(0 1px 2px rgb(0 0 0 / 55%));
    }

    &:hover {
      background-color: rgb(255 255 255 / 25%);
    }
  }

  @media (hover: hover) and (pointer: fine) {
    &:not(:hover) .expand {
      opacity: 0;
      pointer-events: none;
    }
  }
}

.track {
  // Крайняя копия и оригинал должны попадать на одну и ту же границу пикселя.
  width: round(down, 100%, 1px);
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 100%;
  align-items: center;
  overflow-x: auto;
  overscroll-behavior-x: none;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  border-radius: 0.5em;

  &.fitted {
    aspect-ratio: var(--slide-ratio);
    grid-template-rows: 100%;
    max-height: min(60dvh, 480px);
    overflow-y: hidden;
  }

  &.dragging {
    cursor: grabbing;
  }

  &.dragging,
  &.settling {
    scroll-snap-type: none;
  }

  // Markdown оборачивает соседние картинки в один или несколько абзацев.
  :deep(p) {
    display: contents;
  }

  :deep(br) {
    display: none;
  }

  :deep(img) {
    width: 100%;
    height: auto;
    max-height: min(60dvh, 480px);
    object-fit: contain;
    scroll-snap-align: start;
  }
}

.controls {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  font-size: 14px;

  .previews {
    position: relative;
    display: flex;
    flex: 1;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    overscroll-behavior-x: contain;

    button {
      flex: 0 0 clamp(54px, 15%, 96px);
      aspect-ratio: 16 / 10;
      border-radius: 6px;
      overflow: hidden;
      opacity: 0.55;
      transition: opacity var(--slide-spring);

      &:hover,
      &.active {
        opacity: 1;
      }

      &.active {
        outline: 2px solid white;
        outline-offset: -2px;
      }
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: inherit;
    }
  }

  .counter {
    display: grid;
    place-items: center;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;

    &::before,
    span {
      grid-area: 1 / 1;
    }

    &::before {
      content: '00 / ' attr(data-total);
      visibility: hidden;
    }
  }

  .arrow {
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: rgb(255 255 255 / 10%);
    transition: background-color 0.15s ease-out;

    &:hover {
      background-color: rgb(255 255 255 / 20%);
    }

    &.previous {
      transform: rotate(180deg);
    }
  }
}

.viewer {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  padding: 0;
  margin: 0;
  border: none;
  color: white;
  background-color: #101010;
  overflow: hidden;
  overscroll-behavior: contain;

  .stage {
    height: 100%;
    cursor: zoom-out;
  }

  .track {
    height: 100%;
    grid-template-rows: 100%;
    border-radius: 0;

    :deep(img) {
      height: 100%;
      max-height: none;
      border-radius: 0;
    }
  }

  .close,
  .controls .arrow,
  .counter {
    background-color: rgb(45 45 45 / 70%);
    backdrop-filter: blur(8px);
  }

  .close,
  .controls .arrow {
    width: 42px;
    height: 42px;

    &:hover {
      background-color: rgb(65 65 65 / 85%);
    }
  }

  .close {
    position: absolute;
    z-index: 1;
    top: 16px;
    right: 16px;
  }

  .controls {
    position: absolute;
    inset: 16px;
    justify-content: space-between;
    pointer-events: none;
    margin: 0;

    .arrow {
      pointer-events: auto;
      font-size: 19px;
    }

    .counter {
      position: absolute;
      top: 0;
      left: 0;
      padding: 6px 12px;
      border-radius: 20px;
    }

    @media (orientation: portrait) {
      top: auto;
      bottom: max(24px, env(safe-area-inset-bottom));
      justify-content: center;
      gap: 16px;

      .counter {
        position: static;
      }
    }
  }
}
</style>
