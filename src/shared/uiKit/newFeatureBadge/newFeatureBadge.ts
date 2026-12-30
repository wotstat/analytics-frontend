import { objectEntries, useLocalStorage } from '@vueuse/core'
import { computed, watchEffect, type Directive, type DirectiveBinding } from 'vue'

const featureVersions = {
  'map-mods': 1,
  'mt-36-1': 1,
  onslaught: 1,
  services: 1,
  marks: 1,
  mastery: 1,
}

export type Feature = keyof typeof featureVersions
export type BadgeFeatures = Feature | readonly Feature[]

// При первом визите текущие версии уже знакомы. В сохранённый список новые ключи не подмешиваются.
const visitedVersions = useLocalStorage('visited-features', new Map(objectEntries(featureVersions)))

function isNew(feature: Feature) {
  return Number(visitedVersions.value.get(feature) ?? 0) < featureVersions[feature]
}

function hasNewFeature(features: BadgeFeatures) {
  return typeof features === 'string' ? isNew(features) : features.some(isNew)
}

export function featureState(features: BadgeFeatures) {
  return computed(() => !hasNewFeature(features))
}

export function setFeatureVisit(feature: Feature, visited = true) {
  if (!visited) {
    visitedVersions.value.delete(feature)
    return
  }
  if (isNew(feature)) visitedVersions.value.set(feature, featureVersions[feature])
}

export function clearAllFeatureVisits() {
  visitedVersions.value.clear()
}

if (!window.wotstat) window.wotstat = {}
window.wotstat.resetFeatureVisits = clearAllFeatureVisits

const cleanups = new WeakMap<HTMLElement, () => void>()

function removeBadge(el: HTMLElement) {
  cleanups.get(el)?.()
  cleanups.delete(el)
  el.classList.remove('new-feature-badge')
}

function bindBadge(el: HTMLElement, { value, modifiers }: DirectiveBinding<BadgeFeatures | undefined>) {
  if (!value) return

  const stop = watchEffect(() => {
    el.classList.toggle('new-feature-badge', hasNewFeature(value))
  })

  const visit = () => {
    if (typeof value === 'string') setFeatureVisit(value)
  }

  if (modifiers.hover) el.addEventListener('mouseover', visit)
  if (modifiers.click) el.addEventListener('click', visit)

  cleanups.set(el, () => {
    stop()
    el.removeEventListener('mouseover', visit)
    el.removeEventListener('click', visit)
  })
}

export const vNewFeatureBadge: Directive<HTMLElement, BadgeFeatures | undefined> = {
  mounted: bindBadge,
  updated: (el, binding) => {
    if (binding.value !== binding.oldValue) {
      removeBadge(el)
      bindBadge(el, binding)
      return
    }

    // RouterLink может перезаписать класс при смене активного маршрута.
    if (binding.value) el.classList.toggle('new-feature-badge', hasNewFeature(binding.value))
  },
  unmounted: removeBadge,
}
