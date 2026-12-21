<template>
  <DefineBackground
    :component="RaccoonRecipesBackground"
    background-key="raccoon-recipes"
    placement="page" />
  <div class="raccoon-recipes-body research">
    <div class="intro">
      <div>
        <DiscoveryProgress v-if="showProgress" :index :total />
        <div class="description">
          <p v-if="series">
            Отправьте Матраса в поход по непроверенному рецепту.
            В каждой серии меняется только третий ингредиент.
          </p>
          <p v-else>
            Выберите награду и попробуйте один из рецептов.
            Шансы рассчитаны по похожим походам и могут отличаться в игре.
          </p>
          <RecipeInstallNotice />
        </div>
      </div>
      <div class="filters">
        <div class="controls">
          <button type="button" class="toggle" @click="ingredientsOpen = !ingredientsOpen">
            Ингредиенты
            <span v-if="filledSlots">{{ filledSlots }}/{{ slots.length }}</span>
            <DropdownArrow :expanded="ingredientsOpen" />
          </button>
          <div class="exclusions">
            <Checkbox v-model="noGold" accent-color="var(--raccoon-border)">Без золота</Checkbox>
            <Checkbox v-model="noBonds" accent-color="var(--raccoon-border)">Без бон</Checkbox>
            <Checkbox v-model="noFragment" accent-color="var(--raccoon-border)">
              Без фрагментов<span> контейнера</span>
            </Checkbox>
          </div>
        </div>
        <Transition name="expand">
          <div v-show="ingredientsOpen" class="slots">
            <div class="slots-content">
              <RecipeFilterSlots v-model:ingredients="slots" :ingredient-options />
            </div>
          </div>
        </Transition>
      </div>
      <RaccoonMascot class="raccoon" />
    </div>

    <div class="toolbar">
      <RecipeSegmentedControl v-if="series"
        v-model="mode"
        :options="seriesModes"
        class="modes"
        v-slot="{ option }">
        {{ modeLabels[option] }}
      </RecipeSegmentedControl>
      <RecipeSegmentedControl v-else
        v-model="goal"
        :options="goalOptions"
        class="goals"
        v-slot="{ option }">
        <img v-if="option === 'vehicle'"
          class="goal-icon"
          src="../resources/rewards/any-vehicle.png"
          alt="">
        <GameResource v-else-if="icons[option]" class="goal-icon" :tag="icons[option]!" />
        {{ goals[option] }}
      </RecipeSegmentedControl>
    </div>

    <div v-if="series && showProgress" class="heading">
      <h2>
        {{ mode === 'closed' ? 'Завершённые серии' : 'Осталось до трёх вариантов' }}
        <span class="count">{{ index.size ? groups.total.toLocaleString('ru-RU') : '…' }}</span>
      </h2>
      <ShuffleDice :disabled="!index.size" @click="shuffle()" />
    </div>

    <PageLoader v-if="data.status === loading" />
    <p v-else-if="isErrorStatus(data.status)" class="empty">
      Не удалось загрузить рецепты. <button class="plain" type="button" @click="refresh">Повторить</button>
    </p>
    <p v-else-if="!index.size" class="empty">Пока нет данных о походах.</p>
    <template v-else-if="series">
      <div class="grid series">
        <SeriesCard v-for="group in groups.list"
          :key="group.id"
          :group
          :seed
          :ordinary-duration />
      </div>
      <button v-if="groups.total > limit"
        class="more"
        type="button"
        @click="limit += 12">
        Ещё серии
      </button>
      <p v-if="!groups.total" class="empty">Подходящих серий нет. Попробуйте изменить фильтры.</p>
    </template>
    <template v-else>
      <section v-for="{ id, list, total } in categories" :key="id">
        <div class="heading">
          <div>
            <h2>{{ sections[id] }}&nbsp;<span class="count">{{ total.toLocaleString('ru-RU') }}</span></h2>
            <p class="hint">
              <strong v-if="id === 'hidden'">
                Походы по этим рецептам уже были. Повторные походы не увеличат счётчик открытых рецептов.
              </strong>
              {{ hints[id] }}
            </p>
          </div>
          <ShuffleDice @click="shuffle(id)" />
        </div>
        <div class="grid">
          <SearchCard v-for="item in list"
            :key="item.id"
            :item
            :ingredients-only="id === 'partial'" />
        </div>
        <button v-if="total > list.length"
          class="more"
          type="button"
          @click="counts[id] = (counts[id] ?? 6) + 12">
          Ещё рецепты
        </button>
      </section>
      <p v-if="!categories.length" class="empty">
        Нет подходящих комбинаций. Выберите другую награду или измените фильтры.
      </p>
    </template>

    <template v-if="data.status !== loading">
      <p class="recipe-invite">
        <a href="/install?preset=analytics" target="_blank" rel="noopener">Установите мод WotStat</a>,
        чтобы автоматически делиться результатами своих походов.
      </p>

      <footer class="data-source">
        <template v-if="series">
          <h5>Как отбираются серии</h5>
          <p>
            В открытых сериях проверена хотя бы половина вариантов. Для проверки достаточно одного
            зарегистрированного похода. Из закрытых серий показываются только те, где есть освоенные рецепты.
          </p>
        </template>
        <template v-else>
          <h5>Как оцениваются шансы</h5>
          <p>
            Для каждого ингредиента учитываются результаты походов с тремя его копиями начиная с 10 декабря.
            Данные по обычным инструкциям одного номинала объединяются. Затем шансы для трёх ингредиентов усредняются.
            Процент в карточке показывает шанс получить одну из указанных наград. Для особых рецептов шанс неизвестен.
          </p>
          <template v-if="goal === 'all'">
            <h6>Что входит в «Всё ценное»</h6>
            <p>
              В прогнозах учитываются золото, боны, компоненты, от 500 000 серебра или от 10 000 свободного опыта.
              Отдельно показываются комбинации, похожие на освоенные.
            </p>
          </template>
        </template>

        <h6>Случайная подборка</h6>
        <p>
          Для каждого игрока рецепты подбираются случайным образом. Так меньше вероятность, что несколько игроков
          одновременно проверят один и тот же рецепт.
        </p>
      </footer>
    </template>
  </div>
  <RecipeDetailsModal v-bind="recipeDetails" @close="closeRecipe" />
</template>

<script setup lang="ts">
import { computed, nextTick, onActivated, onDeactivated, ref, watch } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import { isErrorStatus, loading, LONG_CACHE, queryComputed, success } from '@/db'
import Checkbox from '@/shared/ui/checkbox/Checkbox.vue'
import PageLoader from '@/shared/ui/loaders/pageLoader/PageLoader.vue'
import DropdownArrow from '@/shared/uiKit/dropdown/DropdownArrow.vue'
import DefineBackground from '@/shared/uiKit/pageBackground/DefineBackground.vue'
import RecipeInstallNotice from '../utils/RecipeInstallNotice.vue'
import RecipeSegmentedControl from '../utils/RecipeSegmentedControl.vue'
import RaccoonRecipesBackground from '../background/RaccoonRecipesBackground.vue'
import RaccoonMascot from '../filters/mascot/RaccoonMascot.vue'
import RecipeFilterSlots from '../filters/RecipeFilterSlots.vue'
import { recipeFilterOptions } from '../filters/recipeFilterOptions'
import { useIngredientSlots } from '../utils/recipeParams'
import { provideRecipeFavorites } from '../recipes/favorites/useRecipeFavorites'
import RecipeDetailsModal from '../recipes/recipeDetails/RecipeDetailsModal.vue'
import { useRecipeDetails, useRecipeRoute } from '../recipes/recipeDetails/useRecipeDetails'
import GameResource from '../resources/GameResource.vue'
import { recipesQueryOptions } from '../utils/recipesQuery'
import { indexRecipes, ingredientFilter, parts, ordinaryRaidDuration, researchQuery, type Recipe } from './utils/catalog'
import { goalOptions, useResearchParams } from './params'
import { filterCandidates, goals, search, sections, shuffleCandidates, type Goal, type Section } from './search/search'
import { filterSeries, findSeries, seriesModes } from './series/series'
import DiscoveryProgress from './discovery/DiscoveryProgress.vue'
import SeriesCard from './series/SeriesCard.vue'
import ShuffleDice from './utils/ShuffleDice.vue'
import SearchCard from './search/SearchCard.vue'

const props = defineProps<{ series: boolean }>()
const { recipeId, closeRecipe } = useRecipeRoute()
const recipeDetails = useRecipeDetails(recipeId, 'RU')
provideRecipeFavorites('RU')

const enabled = ref(true)
const request = queryComputed<Recipe>(() => researchQuery, { ...recipesQueryOptions, cache: LONG_CACHE, enabled })
const data = computed<typeof request.value>(previous => {
  if (request.value.status !== success && previous?.data.length) return previous
  return request.value
})
const index = computed(() => indexRecipes(data.value.data))
const showProgress = computed(() => data.value.status === loading || index.value.size > 0)
const ordinaryDuration = computed(() => ordinaryRaidDuration(index.value))
const total = parts.length * (parts.length + 1) * (parts.length + 2) / 6

const modeLabels = { mastered: 'С освоенными', open: 'Все открытые', closed: 'Закрытые' }
const { mode, goal, noGold, noBonds, noFragment } = useResearchParams(props.series)
const slots = useIngredientSlots()
const ingredientsOpen = ref(false)
const filledSlots = computed(() => slots.value.filter(slot => slot.size).length)
const ingredientOptions = recipeFilterOptions([], 'ingredients')

const sectionIds = Object.keys(sections) as Section[]
const icons: Partial<Record<Goal, string>> = {
  gold: 'gold', crystal: 'crystal', credits: 'credits', freeXP: 'freeXP', equipCoin: 'equipCoin',
  lootbox: 'ny_2027_big',
}
const hints = {
  similar: 'Награду уже получили за похожую тройку. Откройте её, чтобы сравнить ингредиенты.',
  unknown: 'Этих троек ещё нет в базе. Оценка основана на результатах отдельных ингредиентов.',
  partial: 'Эти сочетания ещё не проверяли. По части ингредиентов не хватает данных, чтобы оценить шансы.',
  hidden: 'Однако крупная ожидаемая награда пока не выпадала.',
}

const matches = computed(() => {
  const match = ingredientFilter(slots.value)
  const banned = new Uint8Array(256)
  for (const { id, tag } of parts) {
    if (noGold.value && tag === 'gold') banned[id] = 1
    if (noBonds.value && tag === 'crystal') banned[id] = 1
    if (noFragment.value && tag === 'nyLootboxFragment') banned[id] = 1
  }

  return (a: number, b: number, c: number) => !banned[a] && !banned[b] && !banned[c] && match(a, b, c)
})

type Selection = { seed: number, time: number, sections?: Partial<Record<Section, number>> }
const newSelection = (): Selection => ({ seed: Math.floor(Math.random() * 2 ** 32), time: Date.now() })
const selectionKey = props.series ? 'raccoonRecipes.series' : 'raccoonRecipes.search'
const selection = useLocalStorage(selectionKey, newSelection())
const seed = computed(() => selection.value.seed)
const limit = ref(12)
const counts = ref<Partial<Record<Section, number>>>({})
const seriesGroups = computed(() => index.value.size ? findSeries(index.value, mode.value) : [])
const groups = computed(() => filterSeries(seriesGroups.value, matches.value, seed.value, limit.value))

const candidates = computed(() => search(index.value, goal.value))
const categoryLists = sectionIds.map(id => {
  const sectionSeed = computed(() => selection.value.sections?.[id] ?? seed.value)
  const ranked = computed(() => shuffleCandidates(candidates.value[id], sectionSeed.value))
  return computed(() => ({ id, ...filterCandidates(ranked.value, matches.value, counts.value[id] ?? 6) }))
})
const categories = computed(() => categoryLists.map(category => category.value).filter(({ total }) => total))

watch([seed, matches, props.series ? mode : goal], () => {
  limit.value = 12
  counts.value = {}
})

let lastLoad = Date.now()
watch(request, () => { lastLoad = Date.now() })

async function refresh() {
  enabled.value = false
  await nextTick()
  enabled.value = true
}

function shuffle(section?: Section) {
  const next = newSelection()
  if (section) {
    selection.value.sections ??= {}
    selection.value.sections[section] = next.seed
    selection.value.time = next.time
    delete counts.value[section]
  } else {
    selection.value = next
  }

  if (Date.now() - lastLoad >= LONG_CACHE.ttl * 1000) refresh()
}

onActivated(() => {
  if (Date.now() - selection.value.time > 4 * 60 * 60 * 1000) selection.value = newSelection()
  enabled.value = true
})
onDeactivated(() => {
  enabled.value = false
})
</script>

<style scoped lang="scss" src="./research.scss"></style>
