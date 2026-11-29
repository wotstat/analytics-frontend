import type { Serializer } from '@/shared/uiKit/queryStorage/serializers/types'
import { mapMetricOrder, mapMetrics, type MapMetricSlot } from './catalog/mapMetrics'

function kebabCase(key: string) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function slotQueryKey({ metric, aggregation, delta }: MapMetricSlot) {
  const key = kebabCase(metric)
  const aggregate = aggregation === 'value' ? key : `${key}-${aggregation}`
  return delta ? `${aggregate}-delta` : aggregate
}

const slots: MapMetricSlot[] = mapMetricOrder.flatMap(metric =>
  (['value', ...(mapMetrics[metric].aggregations ?? [])] as const).flatMap(aggregation => {
    const slot = { metric, aggregation }
    return mapMetrics[metric].delta ? [slot, { ...slot, delta: true }] : [slot]
  }))
const slotsByKey = new Map(slots.map(slot => [slotQueryKey(slot), slot]))
if (slotsByKey.size !== slots.length) throw new Error('Ambiguous map metric query key')

export const mapSlotSerializer: Serializer<MapMetricSlot> = {
  serialize: slotQueryKey,
  deserialize: raw => {
    const slot = slotsByKey.get(raw)
    if (!slot) throw new Error('Unknown map metric query key')
    return { ...slot }
  },
}
