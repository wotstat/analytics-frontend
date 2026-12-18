import { booleanParam, oneOfParam } from '@/shared/uiKit/queryStorage/params'
import { useQueryStorage } from '@/shared/uiKit/queryStorage/useQueryStorage'
import { goals, type Goal } from './search/search'
import { seriesModes } from './series/series'

export const goalOptions = Object.keys(goals) as Goal[]

const mode = oneOfParam(seriesModes, 'open', { label: 'series-mode', key: 'raccoonRecipes.seriesMode' })
const goal = oneOfParam(goalOptions, 'all', { key: 'raccoonRecipes.goal' })

export function useResearchParams(series: boolean) {
  return useQueryStorage({
    noGold: booleanParam(false, { label: 'no-gold', key: 'raccoonRecipes.noGold' }),
    noBonds: booleanParam(false, { label: 'no-bonds', key: 'raccoonRecipes.noBonds' }),
    noFragment: booleanParam(false, { label: 'no-fragment', key: 'raccoonRecipes.noFragment' }),
    mode: { ...mode, enabled: series },
    goal: { ...goal, enabled: !series },
  }, { history: 'push' }).params
}
