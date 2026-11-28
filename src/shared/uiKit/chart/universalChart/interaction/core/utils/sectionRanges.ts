import { axisCoordinate, type Axis } from '../../../utils/Axis'
import type { ChartSpace } from '../../../utils/ChartSpace'
import type { SectionRange } from '../../../utils/axisSections'
import { createInteractionBinding, type InteractionBinding, type PresentedHit } from '../InteractionBinding'
import type { InteractionHit } from '../InteractionHit'

type SectionSource = {
  readonly id: symbol
  sectionsAt: (axis: Axis, coordinate: number, space: ChartSpace) => readonly SectionRange[]
}

export type PresentedSection<THit extends InteractionHit> = {
  readonly hit: THit
  readonly coordinate: number
  readonly range: SectionRange
}

export function sectionRanges<THit extends InteractionHit>(
  binding: InteractionBinding<readonly PresentedHit<THit>[]>, sources: readonly SectionSource[], axis: Axis,
): InteractionBinding<readonly PresentedSection<THit>[]> {
  const sourceById = new Map(sources.map(source => [source.id, source]))
  const key = axisCoordinate(axis)

  return createInteractionBinding(frame => {
    const sections: PresentedSection<THit>[] = []
    for (const { hit, anchor } of binding.read(frame)) {
      if (!anchor) continue
      const source = sourceById.get(hit.sourceId)
      if (!source) continue

      const coordinate = anchor[key]
      for (const range of source.sectionsAt(axis, coordinate, frame.space)) {
        sections.push({ hit, coordinate, range })
      }
    }

    return sections
  })
}
