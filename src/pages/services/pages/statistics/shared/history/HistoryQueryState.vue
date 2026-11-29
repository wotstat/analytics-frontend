<template>
  <template v-if="status === loading">
    <Loader class="loader" />
    <span>Загрузка истории…</span>
  </template>
  <template v-else-if="isErrorStatus(status)">
    <span>Не удалось загрузить историю</span>
    <button class="retry" type="button" @click="retry">Попробовать ещё раз</button>
  </template>
  <span v-else>{{ emptyMessage }}</span>
</template>

<script setup lang="ts">
import { isErrorStatus, loading, type Status } from '@/db'
import Loader from '@/shared/ui/loaders/loader/Loader.vue'

withDefaults(defineProps<{ status: Status, retry: () => void, emptyMessage?: string }>(), {
  emptyMessage: 'По выбранным фильтрам пока нет данных',
})
</script>

<style scoped lang="scss">
.loader {
  font-size: 3px;
  margin-bottom: 16px;
}

.retry {
  color: var(--blue-thin-color);

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      color: white;
    }
  }
}
</style>
