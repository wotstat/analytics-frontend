import { defineMetaDefinition } from '@/meta/utils'
import RaccoonRecipesMetaCard from './RaccoonRecipesMetaCard.vue'

export const isRecipesPage = (url: URL) => /^\/services\/raccoon-recipes\/?$/i.test(url.pathname)
export const catalogMeta = {
  title: 'Рецепты енота Матраса в «Мире танков»',
  description: 'Рецепты енота Матраса для новогодних походов в «Мире танков». Подбирайте комбинации ингредиентов и смотрите, какие награды можно получить.',
  imageAlt: 'Енот Матрас с рюкзаком и пример рецепта новогоднего похода.',
}

export default defineMetaDefinition({
  id: 'services-raccoon-recipes',
  component: RaccoonRecipesMetaCard,
  priority: 10,
  match: isRecipesPage,
  name: 'Сервисы/Рецепты енота Матраса',
  examples: [
    { name: 'Рецепты енота Матраса', url: 'https://wotstat.info/services/raccoon-recipes' },
  ],
  meta: catalogMeta,
})
