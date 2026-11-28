import type { LegendItem, LegendModel } from '@/shared/ui/chart/legend/useLegend'
import type { ClickInteractionEvent } from '@/shared/uiKit/chart/universalChart/interaction/baseInteractionController/BaseInteractionController'

export function handleComparisonSeriesClick<Item extends LegendItem>(legend: LegendModel<Item>,
  { tag, event }: { tag: string, event: ClickInteractionEvent }) {
  if (event.isTouch) return
  const source = legend.items.value.find(item => item.tag === tag)
  if (!source || !legend.isEnabled(source)) return

  event.preventPanInertion()
  const targets = event.altKey ? legend.items.value.filter(item => item.tag !== tag) : [source]
  legend.setEnabled(targets, false)
}
