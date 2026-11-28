import { mock } from 'bun:test'
import { shallowRef } from 'vue'
import catalogs from './catalogs.json'

// Только граница с БД: каталоги готовы и не обращаются к сети.
// Кодек, компактеры, словари, палитра, Base62 и DEFLATE остаются настоящими.
mock.module('@/db', () => ({ loading: Symbol('loading'), isErrorStatus: () => false }))
mock.module('@/shared/game/domain/vehicles/catalog', () => ({
  vehicleCatalog: shallowRef({ status: Symbol('success'), data: catalogs.vehicles }),
}))
mock.module('@/shared/game/domain/arenas/catalog', () => ({
  arenaCatalog: shallowRef({ status: Symbol('success'), data: catalogs.arenas }),
}))
