import type { IconType } from '@/shared/game/components/efficiencyIcon/utils'
import type { MetricOptionSection } from './aggregations'
import type { MetricFormat } from './formatMetricValue'

export type MetricPresentation = {
  icon: IconType
  label: string
  subtitle?: string
  color?: string
  headingLabel?: string
  headingColor?: string
  variantLabel?: string
  format?: MetricFormat
}

export type MetricTileDefinition<Key extends string = string> = Pick<MetricPresentation, 'icon' | 'label' | 'subtitle' | 'color'> & {
  id: string
  defaultValue: Key
  values: readonly Key[]
  idleLabel?: string
  badgeTextColor?: string
  sections?: readonly MetricOptionSection<Key>[]
}

export type MetricGroupPresentation = {
  title: string
  color?: string
  note?: string
  helpText?: string
}
