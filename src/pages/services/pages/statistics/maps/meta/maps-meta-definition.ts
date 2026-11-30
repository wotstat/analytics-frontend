import { defineMetaDefinition, everyDays } from '@/meta/utils'
import { statisticsMetaCatalog } from '../../shared/meta/utils/catalog'
import MapsCompareMetaCard from './compare/MapsCompareMetaCard.vue'
import MapsTableMetaCard from './table/MapsTableMetaCard.vue'
import { hasMapComparison, mapsPage } from './utils/params'
import { mapsCompareMetaTags, mapsTableMetaTags } from './utils/tags'

const mapsMetaCache = { revisionKey: () => everyDays(1), cache: { htmlSeconds: 10, imageSeconds: 3600 } }

export default defineMetaDefinition({
  id: 'services-maps', component: MapsTableMetaCard, priority: 10,
  match: mapsPage,
  name: 'Статистика карт/Карты',
  summary: 'До пяти строк с миникартами и четырьмя показателями за выбранный период.',
  examples: [
    { name: 'Карты · RU', url: 'https://wotstat.info/services/maps' },
    { name: 'EU · за неделю', url: 'https://wotstat.info/services/maps?region=EU&period=week' },
    { name: 'Натиск · тяжёлые танки X уровня', url: 'https://wotstat.info/services/maps?mode=onslaught&type=HT&level=10' },
    { name: 'ИС-7 · по урону', url: 'https://wotstat.info/services/maps?tank=ussr:R45_IS-7&columns=battles,damage&sort=damage' },
    { name: 'Баланс респов · сортировка по разнице', url: 'https://wotstat.info/services/maps?columns=battles,spawn-balance,spawn-balance-delta,duration&sort=spawn-balance-delta' },
    { name: 'Медиана · составная сортировка', url: 'https://wotstat.info/services/maps?columns=battles,damage-q50,life-time,duration&sort=damage-q50,life-time-asc' },
    { name: 'Поиск по названию', url: 'https://wotstat.info/services/maps?search=Прохоровка' },
    { name: 'Пустая выборка', url: 'https://wotstat.info/services/maps?search=несуществующая-карта' },
  ],
  contexts: { statisticsMetaCatalog },
  meta: (url, { statisticsMetaCatalog }) => mapsTableMetaTags(url, statisticsMetaCatalog),
  ...mapsMetaCache,
})

export const compare = defineMetaDefinition({
  id: 'services-maps-compare', component: MapsCompareMetaCard, priority: 100,
  match: url => mapsPage(url) && hasMapComparison(url),
  name: 'Статистика карт/Сравнение',
  summary: 'Миникарты и последние значения для одной или двух карт, легенда для трёх и более.',
  examples: [
    { name: 'Прохоровка · баланс респов', url: 'https://wotstat.info/services/maps?region=RU&compare=8XE' },
    { name: 'Две карты · разница респов', url: 'https://wotstat.info/services/maps?region=RU&compare=ZFC8&metric=spawn-balance-delta' },
    { name: 'Три карты · длительность боя', url: 'https://wotstat.info/services/maps?region=RU&compare=2LWk5c&metric=duration' },
    { name: 'Прохоровка · RU и EU', url: 'https://wotstat.info/services/maps?region=RU&compare=2huuXVMP6C' },
    { name: 'Две карты · по неделям со сглаживанием', url: 'https://wotstat.info/services/maps?region=RU&compare=ZFC8&metric=damage&step=week&avg=3' },
    { name: 'Источник выключен', url: 'https://wotstat.info/services/maps?region=RU&compare=8nk' },
    { name: 'Некорректная ссылка', url: 'https://wotstat.info/services/maps?region=RU&compare=invalid' },
    { name: 'Прохоровка · Натиск · респы и точки интереса', url: 'https://wotstat.info/services/maps?region=RU&mode=onslaught&compare=8XE' },
  ],
  contexts: { statisticsMetaCatalog },
  meta: (url, { statisticsMetaCatalog }) => mapsCompareMetaTags(url, statisticsMetaCatalog),
  ...mapsMetaCache,
})
