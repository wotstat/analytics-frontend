import type { Ref } from 'vue'

export function useColumnSelectionHeight(table: Ref<HTMLElement | null>) {
  // Перезагрузка данных не должна сдвигать кнопку и закрывать открытый селектор.
  function preserveHeight() {
    const element = table.value
    if (!element) return
    element.style.minHeight = `${element.getBoundingClientRect().height}px`
  }

  function releaseOnClose(open: boolean) {
    if (!open) table.value?.style.removeProperty('min-height')
  }

  return { preserveHeight, releaseOnClose }
}
