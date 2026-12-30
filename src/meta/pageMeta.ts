import { inject, onActivated, onDeactivated, onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import { matchedRouteKey, useRouter, type RouteLocationNormalizedLoaded, type RouteRecordNormalized, type Router } from 'vue-router'
import { matchMetaDefinition } from './definitions'
import type { MetaTags } from './utils'

export type PageMetaOverride = Partial<MetaTags>

type Source = {
  record?: RouteRecordNormalized
  active: boolean
  read: () => PageMetaOverride | null
}

type PageMetaManager = {
  sources: Set<Source>
  schedule: () => void
}

// При HMR модуль может обновиться, пока приложение продолжает использовать тот же роутер.
const managers: WeakMap<Router, PageMetaManager> = import.meta.hot?.data.managers ?? new WeakMap()
if (import.meta.hot) import.meta.hot.data.managers = managers

function readBaseMeta(url: URL) {
  const definition = matchMetaDefinition(url)
  if (typeof definition.meta !== 'function') return definition.meta
  const context = Object.fromEntries(Object.keys(definition.contexts ?? {}).map(key => [key, undefined]))
  return definition.meta(url, context, { url: url.href })
}

function updateCanonical(href?: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) return link?.remove()

  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }

  if (link.href !== href) link.href = href
}

function updateNamedMeta(name: 'description' | 'keywords', content?: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (content === undefined) return tag?.remove()

  if (!tag) {
    tag = document.createElement('meta')
    tag.name = name
    document.head.appendChild(tag)
  }

  if (tag.content !== content) tag.content = content
}

function updatePreviewTags(meta: MetaTags, url: URL) {
  const set = (selector: string, value = '') => {
    for (const tag of document.head.querySelectorAll<HTMLMetaElement>(selector)) {
      if (tag.content !== value) tag.content = value
    }
  }

  const page = url.pathname + url.search
  set('meta[property="og:title"], meta[name="twitter:title"]', meta.title)
  set('meta[property="og:description"], meta[name="twitter:description"]', meta.description)
  set('meta[property="og:url"]', new URL(page, meta.canonical).href)
  set('meta[property="og:image:alt"], meta[name="twitter:image:alt"]', meta.imageAlt)

  const images = document.head.querySelectorAll<HTMLMetaElement>('meta[property="og:image"], meta[name="twitter:image"]')
  for (const tag of images) {
    const image = new URL(tag.content, url)
    if (!image.searchParams.has('url')) continue

    image.searchParams.set('url', page)
    if (tag.content !== image.href) tag.content = image.href
  }
}

export function setupPageMeta(router: Router, readyRoute: Readonly<Ref<RouteLocationNormalizedLoaded | null>>) {
  const revision = ref(0)
  const sources = new Set<Source>()

  const update = () => {
    const route = readyRoute.value
    if (!route || route !== router.currentRoute.value) return

    const url = new URL(route.fullPath, window.location.origin)
    const meta: MetaTags = { ...readBaseMeta(url) }

    const active = [...sources].flatMap(source => {
      if (!source.active) return []
      if (!source.record) return [{ source, depth: -1 }]
      const record = source.record.aliasOf ?? source.record
      const depth = route.matched.findIndex(item => (item.aliasOf ?? item) === record)
      return depth < 0 ? [] : [{ source, depth }]
    }).sort((a, b) => a.depth - b.depth)

    for (const { source } of active) {
      const override = source.read()
      if (override === null) return

      for (const name of ['title', 'description', 'keywords', 'canonical', 'imageAlt'] as const) {
        const value = override[name]
        if (value !== undefined) meta[name] = value
      }
    }

    if (document.title !== meta.title) document.title = meta.title
    updateNamedMeta('description', meta.description)
    updateNamedMeta('keywords', meta.keywords)
    updateCanonical(meta.canonical)
    if (meta.canonical) updatePreviewTags(meta, url)
  }

  const schedule = () => {
    revision.value++
  }

  managers.set(router, { sources, schedule })
  watch([readyRoute, revision], update, { immediate: true, flush: 'post' })
}

export function usePageMeta(meta: MaybeRefOrGetter<PageMetaOverride | null>) {
  const router = useRouter()
  const manager = managers.get(router)
  if (!manager) throw new Error('setupPageMeta must be called before usePageMeta')

  const source: Source = {
    record: inject(matchedRouteKey, undefined)?.value,
    active: true,
    read: () => toValue(meta),
  }

  manager.sources.add(source)
  watch(source.read, manager.schedule, { deep: true, immediate: true })

  onActivated(() => {
    source.active = true
    manager.schedule()
  })
  onDeactivated(() => {
    source.active = false
    manager.schedule()
  })
  onScopeDispose(() => {
    manager.sources.delete(source)
    manager.schedule()
  })
}
