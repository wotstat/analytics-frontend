<template>
  <Teleport to="body">
    <Transition
      appear
      @before-enter="emit('before-open')"
      @after-leave="emit('after-close')">
      <ModalWindowContent v-if="display"
        v-bind="$attrs"
        :title
        :title-size="titleSize"
        :style="{ '--margin-block-start': `${marginBlockStart}px` }"
        @close="emit('close')">
        <template v-if="$slots.header" #header>
          <slot name="header" />
        </template>

        <template v-if="$slots.controls" #controls>
          <slot name="controls" />
        </template>

        <template v-if="$slots['header-content']" #header-content>
          <slot name="header-content" />
        </template>

        <slot />

        <template v-if="$slots['footer-content']" #footer-content>
          <slot name="footer-content" />
        </template>
      </ModalWindowContent>
    </Transition>
  </Teleport>
</template>


<script setup lang="ts">
import ModalWindowContent from './ModalWindowContent.vue'

defineOptions({ inheritAttrs: false })

const { marginBlockStart = 0 } = defineProps<{
  title: string
  titleSize?: 'large' | 'compact'
  display: boolean
  marginBlockStart?: number
}>()

const emit = defineEmits<{
  close: []
  'before-open': []
  'after-close': []
}>()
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
