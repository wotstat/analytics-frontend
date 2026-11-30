import type { Component } from 'vue'
import type { IconType } from '@/shared/game/components/efficiencyIcon/utils'

export type StatisticsMetaState = 'ready' | 'error' | 'loading'

export type CompareMetaSource = { tag: string, name: string, color: string, value: string, details: string }

export type MetaTableColumn<Row, Key extends string, Value = string> = {
  key: Key
  icon: IconType
  label?: string
  headingColor?: string
  indicator?: Component
  format: (row: Row) => Value
}
