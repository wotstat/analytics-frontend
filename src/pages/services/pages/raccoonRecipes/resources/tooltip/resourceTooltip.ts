import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { useTooltip } from '@/shared/uiKit/tooltip/useTooltip'
import ResourceTooltip from './ResourceTooltip.vue'

type ResourceTooltipValue = {
  label: string
  description?: string
  disabled?: boolean
}

export const vResourceTooltip = useTooltip(ResourceTooltip, {
  class: 'raccoon-recipes-tooltip',
  arrowSize: 7,
  offset: 7,
  viewportOffset: popoverViewportOffset,
  valueAdapter: ({ label, description, disabled }: ResourceTooltipValue) => ({
    contentProps: { label, description },
    tooltipProps: { disabled: disabled ?? !description },
  }),
})
