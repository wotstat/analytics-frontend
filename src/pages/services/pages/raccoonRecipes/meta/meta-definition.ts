import { defineMetaDefinition } from '@/meta/utils'
import RaccoonRecipesMetaCard from './RaccoonRecipesMetaCard.vue'

export default defineMetaDefinition({
  id: 'services-raccoon-recipes',
  component: RaccoonRecipesMetaCard,
  priority: 10,
  match: url => /^\/services\/raccoon-recipes\/?$/i.test(url.pathname),
  name: 'Сервисы/Рецепты енота Матраса',
  examples: [
    { name: 'Рецепты енота Матраса', url: 'https://wotstat.info/services/raccoon-recipes' },
  ],
  meta: {
    title: 'Рецепты енота Матраса в «Мире танков»',
    description: 'Рецепты енота Матраса для новогодних походов в «Мире танков». Подбирайте комбинации ингредиентов и смотрите, какие награды можно получить.',
    imageAlt: 'Енот Матрас с рюкзаком и пример рецепта новогоднего похода.',
  },
})
