import type { GameVendor } from '@/shared/game/domain/wot'

export type ModInfo = {
  tag: string
  source: { url: string, name: string }
  required?: string[]
}

export const analyticsMod: ModInfo = {
  tag: 'wotstat.analytics',
  source: { url: 'https://github.com/wotstat/wotstat-analytics', name: 'GitHub' }
}

export const positionsMod: ModInfo = {
  tag: 'wotstat.positions',
  source: { url: 'https://github.com/wotstat/wotstat-positions', name: 'GitHub' }
}

export const widgetsMod: ModInfo = {
  tag: 'wotstat.widgets',
  source: { url: 'https://github.com/wotstat/wotstat-widgets', name: 'GitHub' }
}

const sharedWotStatMods: ModInfo[] = [
  { tag: 'wotstat.data-provider', source: { url: 'https://github.com/wotstat/wotstat-data-provider', name: 'GitHub' } },
  { tag: 'wotstat.vegetation', source: { url: 'https://github.com/wotstat/wotstat-vegetation', name: 'GitHub' }, required: ['wotstat.map-viewer'] },
  { tag: 'wotstat.spotting-points', source: { url: 'https://github.com/wotstat/wotstat-spotting-points', name: 'GitHub' }, required: ['me.poliroid.modslistapi'] },
  { tag: 'wotstat.map-viewer', source: { url: 'https://github.com/wotstat/wotstat-map-viewer', name: 'GitHub' }, required: ['me.poliroid.modslistapi'] },
]

export const lestaMods: ModInfo[] = [
  { tag: 'wotstat.lootbox-open-multiplier', source: { url: 'https://github.com/wotstat/lootbox-open-multiplier', name: 'GitHub' }, required: ['net.openwg.gameface'] },
  ...sharedWotStatMods,
  { tag: 'izeberg.modssettingsapi', source: { url: 'https://github.com/IzeBerg/modssettingsapi', name: 'GitHub' }, required: ['me.poliroid.modslistapi'] },
  { tag: 'me.poliroid.modslistapi', source: { url: 'https://gitlab.com/wot-public-mods/mods-list', name: 'GitLab' } },
  { tag: 'net.openwg.gameface', source: { url: 'https://gitlab.com/openwg/wot.gameface', name: 'GitLab' } },
]
export const lestaModsMap = new Map<string, ModInfo>(lestaMods.map(mod => [mod.tag, mod]))

export const wgMods: ModInfo[] = [
  ...sharedWotStatMods,
  { tag: 'izeberg.modssettingsapi', source: { url: 'https://github.com/IzeBerg/modssettingsapi', name: 'GitHub' }, required: ['me.poliroid.modslistapi'] },
  { tag: 'me.poliroid.modslistapi', source: { url: 'https://gitlab.com/wot-public-mods/mods-list', name: 'GitLab' }, required: ['net.openwg.gameface'] },
  { tag: 'net.openwg.gameface', source: { url: 'https://gitlab.com/openwg/wot.gameface', name: 'GitLab' } },
]
export const wgModsMap = new Map<string, ModInfo>(wgMods.map(mod => [mod.tag, mod]))

export const otherModsUnion = (() => {
  const union = new Map<string, {
    source: ModInfo['source'],
    required: Set<string>,
    lestaRequired: Set<string>,
    wgRequired: Set<string>,
  }>()

  for (const mod of lestaMods) union.set(mod.tag, {
    source: mod.source,
    required: new Set(mod.required || []),
    lestaRequired: new Set(mod.required || []),
    wgRequired: new Set()
  })

  for (const mod of wgMods) {
    const existing = union.get(mod.tag)
    if (existing) {
      for (const req of mod.required || []) {
        existing.required.add(req)
        existing.wgRequired.add(req)
      }
    } else {
      union.set(mod.tag, {
        source: mod.source,
        required: new Set(mod.required || []),
        lestaRequired: new Set(),
        wgRequired: new Set(mod.required || [])
      })
    }
  }

  return [...union.entries()].map(([tag, mod]) => ({
    tag,
    source: mod.source,
    required: [...mod.required],
    lestaRequired: [...mod.lestaRequired],
    wgRequired: [...mod.wgRequired],
    support: lestaModsMap.has(tag) ? (wgModsMap.has(tag) ? undefined : 'mt-only') : 'wot-only' as 'mt-only' | 'wot-only' | undefined
  }))
})()

export const otherModsUnionMap = new Map<string, {
  source: ModInfo['source'],
  required: string[],
  lestaRequired: string[],
  wgRequired: string[],
  support: 'mt-only' | 'wot-only' | undefined
}>(otherModsUnion.map(mod => [mod.tag, mod]))

export const mainMods = [widgetsMod, analyticsMod, positionsMod]
export const modTags = [...mainMods, ...otherModsUnion].map(mod => mod.tag)

const settingsMods = ['izeberg.modssettingsapi', 'me.poliroid.modslistapi']
export const installPresets = new Map([
  ['analytics', [analyticsMod.tag]],
  ['widgets', [widgetsMod.tag]],
  ['widgets-analytics', [widgetsMod.tag, analyticsMod.tag]],
  ['positions', [positionsMod.tag, ...settingsMods]],
  ['settings', settingsMods],
])

export function modSlug(tag: string) {
  return tag.slice(tag.lastIndexOf('.') + 1)
}

export function modTagFromSlug(slug: string | string[] | undefined) {
  return modTags.find(tag => modSlug(tag) === slug)
}

export function supportsGame(tag: string, vendor: GameVendor) {
  const support = otherModsUnionMap.get(tag)?.support
  return !support || support === `${vendor}-only`
}
