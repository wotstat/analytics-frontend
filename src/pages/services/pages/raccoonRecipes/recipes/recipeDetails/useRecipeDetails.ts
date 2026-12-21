import { computed, onActivated, unref, type MaybeRef, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isErrorStatus, loading, queryComputed } from '@/db'
import type { QueryRegion } from '@/shared/game/domain/region/regions'
import { stringParam } from '@/shared/uiKit/queryStorage/params'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { readRecipeId, recipeQueryKey } from '../../utils/recipeUrl'
import {
  expandRaidRecipeGroups, recipeGroupsQuery, recipesQueryOptions, type RaidRecipe, type RaidRecipeGroup,
} from '../../utils/recipesQuery'
import { compareOutcomeChance } from '../sort/sortRecipes'

const recipeParam = stringParam(undefined, { label: recipeQueryKey, key: 'raccoonRecipes.recipe' })

export function useRecipeRoute() {
  const route = useRoute()
  const router = useRouter()
  const page = route.matched.at(-1)
  const { patch, flush } = useQueryStorage({ recipe: recipeParam })

  // Страницы рецептов остаются в KeepAlive и используют один параметр рецепта.
  const recipeId = computed(() => {
    if (route.matched.at(-1) !== page) return undefined
    return readRecipeId(route.query[recipeQueryKey])
  })
  const catalogLocation = computed(() => {
    const { [recipeQueryKey]: _, ...query } = route.query
    return { path: route.path, query, hash: route.hash }
  })
  const catalogUrl = computed(() => router.resolve(catalogLocation.value).fullPath)

  onActivated(() => {
    // Открытый рецепт задаёт ссылка, даже если queryStorage запомнил предыдущий.
    if (!route.query[recipeQueryKey]) patch({ recipe: undefined })
  })

  function closeRecipe() {
    if (router.options.history.state.back === catalogUrl.value) return router.back()
    patch({ recipe: undefined })
    return flush('recipe')
  }

  return { recipeId, catalogLocation, catalogUrl, closeRecipe }
}

function recipeLocation(recipeId: string, region: QueryRegion) {
  return {
    path: '/services/raccoon-recipes',
    query: { [recipeQueryKey]: recipeId, region: region === 'RU' ? undefined : region },
  }
}

export function useRecipeDetails(
  recipeId: Ref<string | undefined>,
  region: MaybeRef<QueryRegion>,
  listedOutcomes?: Ref<readonly RaidRecipe[] | undefined>,
) {
  const router = useRouter()
  const linkedRecipe = queryComputed<RaidRecipeGroup>(() => {
    const id = recipeId.value
    if (id === undefined || listedOutcomes?.value) return null
    return recipeGroupsQuery(unref(region), { recipeIds: [id] })
  }, recipesQueryOptions)

  const shareUrl = computed(() => {
    const id = recipeId.value
    if (!id) return ''
    const { href } = router.resolve(recipeLocation(id, unref(region)))
    return new URL(href, window.location.origin).href
  })

  return computed(() => {
    const id = recipeId.value
    const currentRegion = unref(region)
    const listed = listedOutcomes?.value
    const { data, status } = linkedRecipe.value

    const outcomes = listed ?? expandRaidRecipeGroups(data.filter(group =>
      group.recipeId === id && group.region === currentRegion)).sort(compareOutcomeChance)

    return {
      display: id !== undefined,
      outcomes,
      loading: !listed && status === loading,
      failed: !listed && isErrorStatus(status),
      region: currentRegion,
      shareUrl: shareUrl.value,
    }
  })
}
