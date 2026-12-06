import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { useTooltip } from '@/shared/uiKit/tooltip/useTooltip'
import RecipeDiscovererTooltip from './RecipeDiscovererTooltip.vue'
import RecipeOutcomeTooltip from './RecipeOutcomeTooltip.vue'
import RecipeResultsTooltip from './RecipeResultsTooltip.vue'

const tooltipOptions = {
  class: 'raccoon-recipes-tooltip',
  arrowSize: 7,
  offset: 7,
  viewportOffset: popoverViewportOffset,
}

export const vDiscovererTooltip = useTooltip(RecipeDiscovererTooltip, {
  ...tooltipOptions,
  interactive: true,
  touchBehavior: 'disabled',
  valueAdapter: value => ({
    contentProps: value,
    tooltipProps: { disabled: !value.nickname },
  }),
})

export const vOutcomeTooltip = useTooltip(RecipeOutcomeTooltip, tooltipOptions)

export const vResultsTooltip = useTooltip(RecipeResultsTooltip, {
  ...tooltipOptions,
  placement: ['top-float', 'bottom-float', 'left-float', 'right-float'],
  interactive: true,
  valueAdapter: value => ({
    contentProps: { ...value, offset: tooltipOptions.offset },
    tooltipProps: { disabled: value.outcomes.length < 2 },
  }),
})
