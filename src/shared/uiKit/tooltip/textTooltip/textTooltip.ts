import { useTooltip } from '../useTooltip.ts'
import type { TextTooltipValue } from '../types.ts'
import TextTooltip from './TextTooltip.vue'

export const vTooltip = useTooltip(TextTooltip, {
  arrowSize: 7,
  offset: 7,
  valueAdapter: (value: TextTooltipValue) => {
    if (typeof value === 'string') return { contentProps: { text: value } }
    const { title, text, ...tooltipProps } = value
    return { contentProps: { title, text }, tooltipProps }
  }
})
