import { createInjectionState, useLocalStorage } from '@vueuse/core'
import { computed, onActivated, reactive, unref, watch, type MaybeRef, type Ref } from 'vue'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { recipeSeason } from '../../utils/recipesQuery'
import { readRecipeId } from '../../utils/recipeUrl'
import type { RecipeMode } from '../modes/recipeModes'

export const [provideRecipeFavorites, useRecipeFavorites] = createInjectionState((
  region: MaybeRef<QueryRegion>,
  mode?: Ref<RecipeMode>,
) => {
  const saved = useLocalStorage(`raccoonRecipes.favorites.${recipeSeason}`, new Set<string>(), {
    writeDefaults: false,
  })
  const prefix = computed(() => `${unref(region)}:`)

  // Снятую закладку можно вернуть, пока открыта текущая вкладка «Избранное».
  const removed = reactive(new Set<string>())
  if (mode) {
    const clearRemoved = () => removed.clear()
    watch([mode, prefix], clearRemoved)
    onActivated(clearRemoved)
  }

  const ids = computed(() => {
    const result = new Set<string>()
    const regionPrefix = prefix.value

    for (const key of [...saved.value, ...removed]) {
      if (typeof key !== 'string' || !key.startsWith(regionPrefix)) continue
      const id = readRecipeId(key.slice(regionPrefix.length))
      if (id) result.add(id)
    }

    return [...result].sort()
  })

  function state(id: string) {
    const key = prefix.value + id
    if (saved.value.has(key)) return 'saved'
    if (removed.has(key)) return 'removed'
    return 'empty'
  }

  function toggle(id: string) {
    const key = prefix.value + id
    if (!saved.value.has(key)) {
      removed.delete(key)
      saved.value.add(key)
      return
    }

    saved.value.delete(key)
    if (mode?.value === 'favorites') removed.add(key)
  }

  return { ids, state, toggle }
})
