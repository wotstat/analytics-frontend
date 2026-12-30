import type { TextTooltipValue } from '@/shared/uiKit/tooltip/types'

export type ToolbarOption<TValue extends string | number = string | number> = {
  value: TValue
  label: string
  tooltip?: TextTooltipValue
  disabled?: boolean
}
