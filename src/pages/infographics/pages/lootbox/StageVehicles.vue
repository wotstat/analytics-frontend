<template>
  <h3>Техника по этапам</h3>
  <ServerStatusWrapper :status="summaryStatus" v-slot="{ showError, status }">
    <p v-if="status === 'error'" class="pointer" @click="showError">Не удалось загрузить данные об этапах.</p>
    <p v-else-if="status === 'loading'">Загружаем данные об этапах…</p>
    <template v-else>
      <p>
        Всего открытий: {{ format(coverage.data.total) }}. Этап известен для {{ format(coverage.data.stageKnown) }}.
        Среди них состояние гаранта известно для {{ format(coverage.data.guaranteeKnown) }},
        неизвестно для {{ format(coverage.data.guaranteeUnknown) }}.
        Ещё {{ format(coverage.data.stageUnknown) }} открытий без надёжно определённого этапа,
        включая старые записи и неразделимые пачки, в расчёт ниже не входят.
      </p>
      <template v-if="stageOptions.length">
        <OptionsSelect v-model="selectedStage" :options="stageOptions" />
        <p>
          «Все открытия этапа» включает открытия до порога, на пороге и с неизвестным состоянием гаранта.
          Рядом показаны эти непересекающиеся подвыборки. В каждой ячейке — частота и количество
          выпадений / открытий соответствующей подвыборки.
        </p>
        <p>
          Состояние гаранта относится к основной группе наград открытия.
          «На пороге» не означает, что именно эта техника получена по гаранту:
          независимая дополнительная техника также учитывается в этой подвыборке и в общем итоге.
        </p>
        <p>
          Это частота в наблюдаемой выборке этапа. Состав доступной техники зависит от владения,
          поэтому результат не равен персональному шансу. По одному счётчику нельзя отличить
          случайное выпадение на пороге от принудительной выдачи.
        </p>
        <ServerStatusWrapper :status="vehicles.status" v-slot="{ showError, status }">
          <p v-if="status === 'error'" class="pointer" @click="showError">Не удалось загрузить технику по этапу.</p>
          <div v-else-if="vehicles.data.length" class="card table-scroll">
            <table class="hover-highlight">
              <thead>
                <tr>
                  <th>Техника</th>
                  <th>Все открытия этапа</th>
                  <th>До порога / без гаранта</th>
                  <th>На пороге</th>
                  <th v-if="showUnknown">Неизвестно</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in vehicles.data" :key="row.title">
                  <td>{{ getTankName(row.title) }}</td>
                  <td class="total">
                    <span>{{ percent(row.percent) }}</span>
                    <small>{{ format(row.count) }} / {{ format(row.observations) }}</small>
                  </td>
                  <td>
                    <span>{{ percent(row.ordinaryPercent) }}</span>
                    <small>{{ format(row.ordinaryCount) }} / {{ format(row.ordinaryObservations) }}</small>
                  </td>
                  <td>
                    <span>{{ percent(row.thresholdPercent) }}</span>
                    <small>{{ format(row.thresholdCount) }} / {{ format(row.thresholdObservations) }}</small>
                  </td>
                  <td v-if="showUnknown">
                    <span>{{ percent(row.unknownPercent) }}</span>
                    <small>{{ format(row.unknownCount) }} / {{ format(row.unknownObservations) }}</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else-if="vehicles.status === success">В выбранном этапе нет наблюдений техники.</p>
        </ServerStatusWrapper>
      </template>
      <p v-else-if="coverage.status === success">Проверенных данных для расчёта по этапам пока нет.</p>
    </template>
  </ServerStatusWrapper>
  <p>
    Если один вид коробки выдаётся основной и дополнительной группой одновременно, общая сумма награды
    не позволяет отделить эти розыгрыши. Ниже для таких наград показана только общая частота, включая гаранты.
  </p>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { mergeStatuses, queryComputed, queryComputedFirst, success, type ReactiveQueryOptions } from '@/db'
import { getTankName } from '@/shared/i18n/i18n'
import OptionsSelect from '@/shared/ui/optionsSelect/OptionsSelect.vue'
import ServerStatusWrapper from '@/pages/infographics/shared/ServerStatusWrapper.vue'
import { availableStagesQuery, stageCoverageQuery, stageVehicleQuery } from './stageVehicleQuery'

const props = defineProps<{ where: string, queryOptions: ReactiveQueryOptions }>()
const selectedStage = ref(0)
const coverage = queryComputedFirst(() => stageCoverageQuery(props.where), {
  total: 0, stageKnown: 0, guaranteeKnown: 0, guaranteeUnknown: 0, stageUnknown: 0,
}, props.queryOptions)
const stages = queryComputed<{ stage: number, count: number }>(() => availableStagesQuery(props.where), props.queryOptions)
const summaryStatus = computed(() => mergeStatuses(coverage.value.status, stages.value.status))
const stageOptions = computed(() => stages.value.data.map(row => ({
  value: row.stage,
  label: `Этап ${row.stage} (${format(row.count)} открытий)`,
})))

watch(stageOptions, options => {
  if (!options.some(option => option.value === selectedStage.value)) selectedStage.value = options[0]?.value ?? 0
}, { immediate: true })

const vehicles = queryComputed<{
  title: string, count: number, observations: number, percent: number | null,
  ordinaryCount: number, ordinaryObservations: number, ordinaryPercent: number | null,
  thresholdCount: number, thresholdObservations: number, thresholdPercent: number | null,
  unknownCount: number, unknownObservations: number, unknownPercent: number | null,
}>(() => selectedStage.value ? stageVehicleQuery(props.where, selectedStage.value) : null, props.queryOptions)
const showUnknown = computed(() => vehicles.value.data.some(row => row.unknownObservations > 0))

function format(value: number) {
  return value.toLocaleString('ru-RU')
}

function percent(value: number | null) {
  return value === null ? '—' : (value * 100).toFixed(3) + '%'
}
</script>

<style scoped lang="scss">
@use '/src/styles/table.scss' as *;

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  font-variant-numeric: tabular-nums;

  th, td {
    padding: 0.4em;
    text-align: right;

    &:first-child {
      text-align: left;
    }
  }

  td {
    white-space: nowrap;
  }

  .total {
    font-weight: bold;
  }

  small {
    display: block;
    margin-top: 0.2em;
  }
}
</style>
