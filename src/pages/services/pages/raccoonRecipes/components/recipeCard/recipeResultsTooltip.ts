import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { useTooltip } from '@/shared/uiKit/tooltip/useTooltip'
import RecipeResultsTooltip from './RecipeResultsTooltip.vue'

const offset = 7

export const vResultsTooltip = useTooltip(RecipeResultsTooltip, {
  arrowSize: 7,
  offset,
  placement: ['top-float', 'bottom-float', 'left-float', 'right-float'],
  viewportOffset: popoverViewportOffset,
  interactive: true,
  valueAdapter: value => ({
    contentProps: { ...value, offset },
    tooltipProps: { disabled: value.outcomes.length === 0 },
  }),
})
