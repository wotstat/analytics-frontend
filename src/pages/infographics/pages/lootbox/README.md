# Мандарины из коробок

`mandarinQuery.ts` учитывает токены `nyXX_mandarin` разных сезонов и вычитает
компенсации игрушек соответствующей валютой из общей суммы награды. Запрос
использует существующие поля событий и не требует миграции БД.

`bun run build` запускает локальные тесты и сборку. Для SQL-регрессии с
обезличенными inline CTE можно явно указать read-only ClickHouse endpoint:

```sh
CLICKHOUSE_TEST_URL=http://localhost:8123 bun test src/pages/infographics/pages/lootbox/mandarinQuery.test.js
```

Тест не создаёт таблицы и не читает сохранённые события.
