import { computed, type Ref } from 'vue'
import { getOnslaughtSeasonInterval, type OnslaughtSeason } from './utils/seasons'

export function useSeasonInterval(
  seasons: Ref<OnslaughtSeason[]>,
  selectedSeason: Ref<string | null>,
  selectedRegion: Ref<string | null>,
) {
  return computed(() => {
    const season = seasons.value.find(s => s.season === selectedSeason.value && s.region === selectedRegion.value)
    return getOnslaughtSeasonInterval(season)
  })
}
