import { computed, ref, watch, type Ref } from 'vue'

export function useColumnSelectionHeight(table: Ref<HTMLElement | null>, columnsOpen: Ref<boolean>) {
  const height = ref(0)
  // Перезагрузка данных не должна сдвигать кнопку и закрывать открытый селектор.
  watch(columnsOpen, open => {
    height.value = open ? table.value?.getBoundingClientRect().height ?? 0 : 0
  }, { flush: 'sync' })
  return computed(() => ({ minHeight: columnsOpen.value ? `${height.value}px` : undefined }))
}
