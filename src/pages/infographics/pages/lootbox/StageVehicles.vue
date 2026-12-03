<template>
  <h3>Техника по этапам</h3>
  <ServerStatusWrapper :status="summaryStatus" v-slot="{ showError, status }">
    <p v-if="status === 'error'" class="pointer" @click="showError">Не удалось загрузить данные об этапах.</p>
    <p v-else-if="status === 'loading'">Загружаем данные об этапах…</p>
    <template v-else>
      <p>
        Из {{ format(coverage.data.total) }} открытий этап и состояние гаранта известны для
        {{ format(coverage.data.verified) }}.
        Старые записи, неразделимые пачки и открытия с неизвестными условиями в расчёт ниже не входят.
      </p>
      <template v-if="stageOptions.length">
        <OptionsSelect v-model="selectedStage" :options="stageOptions" />
        <p>
          Для основной группы исключены открытия на пороге гаранта — и из числа выпадений, и из числа розыгрышей.
          Независимая дополнительная техника учитывается и на таких открытиях.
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
                  <th>Выпадений</th>
                  <th>Розыгрышей</th>
                  <th>Частота</th>
                  <th>Исключено на пороге</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in vehicles.data" :key="row.title">
                  <td>{{ getTankName(row.title) }}</td>
                  <td>{{ format(row.count) }}</td>
                  <td>{{ format(row.observations) }}</td>
                  <td>{{ row.percent === null ? '—' : (row.percent * 100).toFixed(3) + '%' }}</td>
                  <td>{{ format(row.excludedThresholds) }}</td>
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
const coverage = queryComputedFirst(() => stageCoverageQuery(props.where), { total: 0, verified: 0 }, props.queryOptions)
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
  title: string, count: number, observations: number, percent: number | null, excludedThresholds: number
}>(() => selectedStage.value ? stageVehicleQuery(props.where, selectedStage.value) : null, props.queryOptions)

function format(value: number) {
  return value.toLocaleString('ru-RU')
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
}
</style>
