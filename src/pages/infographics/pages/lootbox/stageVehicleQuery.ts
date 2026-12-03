export const knownStageOpening = `openingContextVersion = 1
  and contextStatus = 'single' and recordBoxCount = 1
  and lootboxStage is not null and lootboxStage > 0`

// Every vehicle uses the same stage population. Guarantee strata describe the
// opening's primary group, not the cause of an individual vehicle reward.
export function stageVehicleQuery(where: string, stage: number) {
  if (!Number.isSafeInteger(stage) || stage < 1) throw new Error('Invalid lootbox stage')
  return `
    with observations as (
      select guaranteeVehicleTags,
        multiIf(guaranteeState in ('not_reached', 'not_applicable'), 'ordinary',
          guaranteeState = 'threshold', 'threshold', 'unknown') as guaranteeGroup,
        arrayDistinct(arrayConcat(addedVehicles, compensatedVehicles.tag)) as vehicles
      from Event_OnLootboxOpen
      where isOpenSuccess and (${where}) and ${knownStageOpening} and lootboxStage = ${stage}
    ), vehicleTags as (
      select distinct arrayJoin(arrayConcat(guaranteeVehicleTags, vehicles)) as title
      from observations
    )
    select title,
      countIf(has(vehicles, title)) as count,
      count() as observations,
      count / nullIf(observations, 0) as percent,
      countIf(guaranteeGroup = 'ordinary' and has(vehicles, title)) as ordinaryCount,
      countIf(guaranteeGroup = 'ordinary') as ordinaryObservations,
      ordinaryCount / nullIf(ordinaryObservations, 0) as ordinaryPercent,
      countIf(guaranteeGroup = 'threshold' and has(vehicles, title)) as thresholdCount,
      countIf(guaranteeGroup = 'threshold') as thresholdObservations,
      thresholdCount / nullIf(thresholdObservations, 0) as thresholdPercent,
      countIf(guaranteeGroup = 'unknown' and has(vehicles, title)) as unknownCount,
      countIf(guaranteeGroup = 'unknown') as unknownObservations,
      unknownCount / nullIf(unknownObservations, 0) as unknownPercent
    from observations cross join vehicleTags
    group by title
    order by title`
}

export function stageCoverageQuery(where: string) {
  return `select
    sum(recordBoxCount) as total,
    sumIf(recordBoxCount, ${knownStageOpening}) as stageKnown,
    sumIf(recordBoxCount, ${knownStageOpening}
      and guaranteeState in ('not_reached', 'threshold', 'not_applicable')) as guaranteeKnown,
    stageKnown - guaranteeKnown as guaranteeUnknown,
    total - stageKnown as stageUnknown
    from Event_OnLootboxOpen where isOpenSuccess and (${where})`
}

export function availableStagesQuery(where: string) {
  return `select lootboxStage as stage, count() as count
    from Event_OnLootboxOpen
    where isOpenSuccess and (${where}) and ${knownStageOpening}
    group by stage order by stage`
}
