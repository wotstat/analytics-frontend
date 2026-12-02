import { popoverViewportOffset } from '@/pages/shared/header/useAdditionalHeaderHeight'
import { useTooltip } from '@/shared/uiKit/tooltip/useTooltip'
import RecipeDiscovererTooltip from './RecipeDiscovererTooltip.vue'

export const vDiscovererTooltip = useTooltip(RecipeDiscovererTooltip, {
  arrowSize: 7,
  offset: 7,
  viewportOffset: popoverViewportOffset,
  interactive: true,
  touchBehavior: 'disabled',
  valueAdapter: value => ({
    contentProps: value,
    tooltipProps: { disabled: !value.nickname },
  }),
})
