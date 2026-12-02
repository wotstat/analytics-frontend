import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { useTooltip } from '@/shared/uiKit/tooltip/useTooltip'
import RecipeOutcomeTooltip from './RecipeOutcomeTooltip.vue'

export const vOutcomeTooltip = useTooltip(RecipeOutcomeTooltip, {
  arrowSize: 7,
  offset: 7,
  viewportOffset: popoverViewportOffset,
})
