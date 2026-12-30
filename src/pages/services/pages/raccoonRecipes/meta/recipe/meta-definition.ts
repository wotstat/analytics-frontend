import { defineMetaDefinition, everyMinutes } from '@/meta/utils'
import { readQueryParams } from '@/shared/uiKit/queryStorage/utils/queryParamUtils'
import { recipeCanonical, recipeQueryKey, recipeRegionParam, recipeUrl, readRecipeId } from '../../utils/recipeUrl'
import { isRecipesPage, recipesPageMeta, researchPage } from '../meta-definition'
import { recipeMetaTags } from '../utils/recipeMetaData'
import RaccoonRecipeMetaCard from './RaccoonRecipeMetaCard.vue'
import { recipeMetaContext, recipeMetaKey } from './recipeMetaContext'

const recipeIdFromUrl = (url: URL) => readRecipeId(url.searchParams.get(recipeQueryKey))

function findRecipe(url: URL, recipes: Awaited<ReturnType<typeof recipeMetaContext.load>> | undefined) {
  const id = recipeIdFromUrl(url)
  if (!id) return undefined
  const region = researchPage(url) ? 'RU' : readQueryParams({ region: recipeRegionParam }, url).region
  const recipe = recipes?.get(recipeMetaKey(region, id))
  return recipe && { id, region, recipe }
}

export const raccoonRecipeMeta = defineMetaDefinition({
  id: 'services-raccoon-recipe',
  component: RaccoonRecipeMetaCard,
  priority: 11,
  match: url => isRecipesPage(url) && recipeIdFromUrl(url) !== undefined,
  contexts: { recipes: recipeMetaContext },
  name: 'Сервисы/Рецепт енота Матраса',
  summary: 'Комбинация ингредиентов и награда за поход или таблица наград с шансами.',
  examples: [
    { name: 'Одна награда · Контейнер «Арсенал»', url: 'https://wotstat.info/services/raccoon-recipes?recipe=e77a3f48fca73729' },
    { name: 'Таблица наград · Боны, свободный опыт и золото', url: 'https://wotstat.info/services/raccoon-recipes?recipe=91375127549f64b8' },
    { name: 'Таблица наград · Два исхода', url: 'https://wotstat.info/services/raccoon-recipes?recipe=2a2abb33c1924a91' },
    { name: 'Таблица наград · Три исхода', url: 'https://wotstat.info/services/raccoon-recipes?recipe=2ce57d1084b4df11' },
    { name: 'Таблица наград · Четыре исхода', url: 'https://wotstat.info/services/raccoon-recipes?recipe=d0d7a5559da0bef1' },
  ],
  meta: (url, { recipes }, request) => {
    const match = findRecipe(url, recipes)
    if (!match) return recipesPageMeta(url)

    const canonical = recipeCanonical(recipeUrl(match.id, match.region, request.url))
    return { ...recipeMetaTags(match.recipe), canonical }
  },
  props: (url, { recipes }) => {
    const recipe = findRecipe(url, recipes)?.recipe ?? null
    return { recipe, research: recipe ? null : researchPage(url) }
  },
  revisionKey: (url, { recipes }) => findRecipe(url, recipes) ? everyMinutes(1) : researchPage(url) ?? 'catalog',
  cache: { htmlSeconds: 10, imageSeconds: 60 },
})
