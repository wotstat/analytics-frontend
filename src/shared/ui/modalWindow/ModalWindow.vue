<template>
  <Teleport to="body">
    <Transition appear @before-enter="emit('before-open')" @after-leave="emit('after-close')">
      <ModalWindowContent v-if="display"
        v-bind="$attrs"
        :title
        :title-size="titleSize"
        :style="{ '--margin-block-start': `${marginBlockStart}px` }"
        @close="emit('close')">
        <template #header v-if="slots['header']">
          <slot name="header"></slot>
        </template>
        <template #controls v-if="slots['controls']">
          <slot name="controls"></slot>
        </template>

        <template #header-content v-if="slots['header-content']">
          <slot name="header-content"></slot>
        </template>

        <slot></slot>

        <template #footer-content v-if="slots['footer-content']">
          <slot name="footer-content"></slot>
        </template>
      </ModalWindowContent>
    </Transition>
  </Teleport>
</template>


<script setup lang="ts">
import { useSlots } from 'vue'
import ModalWindowContent from './ModalWindowContent.vue'

defineOptions({ inheritAttrs: false })

const { marginBlockStart = 0 } = defineProps<{
  title: string
  titleSize?: 'large' | 'compact'
  display: boolean
  marginBlockStart?: number
}>()

const emit = defineEmits<{
  (e: 'close'): void,
  (e: 'before-open'): void
  (e: 'after-close'): void
}>()

const slots = useSlots()

</script>


<style lang="scss" scoped>
.v-enter-active,
.v-leave-active {
  transition: opacity 0.3s ease;

  :deep(.background) {
    transition: opacity 0.3s ease;
  }

  :deep(.modal) {
    transition: transform 0.3s ease, opacity 0.3s ease;
  }

}

.v-enter-from,
.v-leave-to {

  :deep(.background) {
    opacity: 0;
  }

  :deep(.modal) {
    transform: translateY(20px);
    opacity: 0;
  }
}
</style>
