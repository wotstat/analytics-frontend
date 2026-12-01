# Рецепты енота

Сервис `/services/raccoon-recipes` показывает рецепты общего теста 1.47 по данным `WOT.Event_OnRaccoonRaidReward`. [Страница](Index.vue), [запрос](data/recipesQuery.ts).

Дата открытия соответствует времени приёма первой записи о рецепте в ClickHouse.

Каталог ингредиентов собран по записанным походам. Полный набор компонентов приходит в `ny_config.raid_config.components` при входе в ангар. [Локальный каталог](components/gameResource/ingredients/ingredients.json), [код клиента](https://github.com/wotstat/wot-src/blob/540179b2d39792d0cb1bda5d6d78cd3df18f54c5/sources/res/new_year/scripts/client/new_year/gui/impl/lobby/new_year/ny_tamagotchi_raid_view.py).

Графика и оформление карточек основаны на интерфейсе общего теста 1.47.0.8766, сборка #2330. [Ассеты](https://github.com/wotstat/wot-gui-assets/tree/08dd0abcb1076da2b260a7977635ded48c92e25b/new_year/gui/maps/icons/newYear), [вёрстка Gameface](https://github.com/wotstat/wot-gui-assets/blob/08dd0abcb1076da2b260a7977635ded48c92e25b/new_year/gui/gameface/_dist/production/lobby/new_year/NyTamagotchiRaidView/NyTamagotchiRaidView.css).
