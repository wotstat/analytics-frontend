import { createSharedComposable, useLocalStorage } from '@vueuse/core'

export const useTablePreferences = createSharedComposable(() => ({
  showValueBars: useLocalStorage('vehicles-table-show-value-bars', true),
  extendedPalette: useLocalStorage('vehicles-table-extended-value-bar-palette', true),
  pinCompared: useLocalStorage('vehicles-table-pin-compared', false),
}))
