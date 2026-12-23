import { INSTALL_URL } from '@/shared/external/externalUrl'
import type { GameVendor } from '@/shared/game/domain/wot'
import { useFetch } from '@vueuse/core'
import { ref, watch } from 'vue'
import { supportsGame } from './mods'

export type Mod = {
  id: string
  filename: string
  version: string
  hash: string
  url: string
  date: string
}

export const latestMods = useFetch(`${INSTALL_URL}/api/mods-latest`, {
  updateDataOnError: true
}).json<Record<string, { mtmod: Mod, wotmod: Mod }>>()

export const latestModsMap = ref(new Map<string, { mtmod?: Mod, wotmod?: Mod }>())
export const lestaLatestMods = ref(new Map<string, Mod>())
export const wotLatestMods = ref(new Map<string, Mod>())

export function getModFile(tag: string, vendor: GameVendor) {
  if (!supportsGame(tag, vendor)) return
  return latestModsMap.value.get(tag)?.[vendor === 'mt' ? 'mtmod' : 'wotmod']
}

watch(latestMods.data, data => {
  if (!data) {
    latestModsMap.value.clear()
    lestaLatestMods.value.clear()
    wotLatestMods.value.clear()
    return
  }

  latestModsMap.value = new Map(Object.entries(data))
  lestaLatestMods.value = new Map(Object.entries(data).map(([key, value]) => [key, value.mtmod]))
  wotLatestMods.value = new Map(Object.entries(data).map(([key, value]) => [key, value.wotmod]))
})
