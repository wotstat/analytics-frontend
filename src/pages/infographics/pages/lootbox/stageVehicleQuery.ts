export const verifiedOpening = `openingContextVersion = 1
  and contextStatus = 'single' and recordBoxCount = 1
  and lootboxStage is not null
  and guaranteeState in ('not_reached', 'threshold', 'not_applicable')`

// Membership describes the complete configured primary pool, including owned
// vehicles. A separate vehicle reward remains eligible on a primary threshold.
export function stageVehicleQuery(where: string, stage: number) {
  if (!Number.isSafeInteger(stage) || stage < 1) throw new Error('Invalid lootbox stage')
  return `
    with observations as (
      select guaranteeVehicleTags, guaranteeState,
        arrayDistinct(arrayConcat(addedVehicles, compensatedVehicles.tag)) as vehicles
      from Event_OnLootboxOpen
      where isOpenSuccess and (${where}) and ${verifiedOpening} and lootboxStage = ${stage}
    ), vehicleTags as (
      select distinct arrayJoin(arrayConcat(guaranteeVehicleTags, vehicles)) as title
      from observations
    )
    select title,
      countIf(eligible and has(vehicles, title)) as count,
      countIf(eligible) as observations,
      count / nullIf(observations, 0) as percent,
      countIf(not eligible) as excludedThresholds
    from (
      select title, vehicles,
        (not has(guaranteeVehicleTags, title) or guaranteeState != 'threshold') as eligible
      from observations cross join vehicleTags
    )
    group by title
    order by title`
}

export function stageCoverageQuery(where: string) {
  return `select
    sum(recordBoxCount) as total,
    sumIf(recordBoxCount, ${verifiedOpening}) as verified
    from Event_OnLootboxOpen where isOpenSuccess and (${where})`
}

export function availableStagesQuery(where: string) {
  return `select lootboxStage as stage, count() as count
    from Event_OnLootboxOpen
    where isOpenSuccess and (${where}) and ${verifiedOpening}
    group by stage order by stage`
}
