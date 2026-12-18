import { defineMetaDefinition } from '@/meta/utils'
import RaccoonRecipesMetaCard from './RaccoonRecipesMetaCard.vue'

const recipesPath = /^\/services\/raccoon-recipes(?:\/(series|search))?\/?$/i
export const isRecipesPage = (url: URL) => recipesPath.test(url.pathname)

export function researchPage(url: URL) {
  const page = recipesPath.exec(url.pathname)?.[1]?.toLowerCase()
  return page === 'series' || page === 'search' ? page : null
}

const catalogMeta = {
  title: 'Рецепты енота Матраса в «Мире танков»',
  description: 'Рецепты енота Матраса для новогодних походов в «Мире танков». Подбирайте комбинации ингредиентов и смотрите, какие награды можно получить.',
  imageAlt: 'Енот Матрас с рюкзаком и пример рецепта новогоднего похода.',
}

export function recipesPageMeta(url: URL) {
  const page = researchPage(url)
  if (!page) return catalogMeta

  const series = page === 'series'
  return {
    title: 'Ищем рецепты вместе · Новогодние походы Матраса',
    description: series
      ? 'Помогите закрыть серии новогодних походов в «Мире танков». Выберите непроверенный третий ингредиент и отправьте Матраса в поход.'
      : 'Выберите награду и попробуйте новый рецепт для новогоднего похода Матраса в «Мире танков». Сравните шансы по результатам похожих походов.',
    imageAlt: series
      ? 'Енот Матрас с подарком и рецепт с неизвестным третьим ингредиентом.'
      : 'Енот Матрас с подарком и три ингредиента рецепта с неизвестной наградой.',
  }
}

export default defineMetaDefinition({
  id: 'services-raccoon-recipes',
  component: RaccoonRecipesMetaCard,
  priority: 10,
  match: isRecipesPage,
  name: 'Сервисы/Рецепты енота Матраса',
  examples: [
    { name: 'Рецепты енота Матраса', url: 'https://wotstat.info/services/raccoon-recipes' },
    { name: 'Закрываем серии', url: 'https://wotstat.info/services/raccoon-recipes/series' },
    { name: 'Ищем награды', url: 'https://wotstat.info/services/raccoon-recipes/search' },
  ],
  meta: recipesPageMeta,
  props: url => ({ research: researchPage(url) }),
})
