import type { OffsetValue, PlacementParam, PlacementWithModifiers, PopoverPositioning } from '../popover/utils'


/**
 * Эти типы намеренно вынесены в модуль без зависимостей от Vue, потому что
 * global-directives.d.ts импортирует их для строгой проверки шаблонов. Импорт
 * tooltip.ts или textTooltip.ts оттуда протягивает дженерики ObjectDirective/VNode
 * во все SFC и ломает вывод типов для generic-компонентов UI-kit.
 */
export type DefineTooltipProps = {
  offset?: OffsetValue
  placement?: PlacementParam
  positioning?: PopoverPositioning
  arrowSize?: number,
  viewportOffset?: OffsetValue
  class?: string | Record<string, boolean> | (string | Record<string, boolean>)[]
}

export type TooltipBindingProps = DefineTooltipProps & {
  target?: HTMLElement | null
  disabled?: boolean
  delay?: number
}

export type TextTooltipProps = {
  title?: string
  text: string
}

export type TextTooltipValue = string | TooltipBindingProps & TextTooltipProps

export type TooltipModifier = 'instant' | 'interactive' | 'fixed' | 'absolute' | PlacementWithModifiers
