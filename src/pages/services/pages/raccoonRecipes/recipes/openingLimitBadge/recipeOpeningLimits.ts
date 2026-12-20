import type { RaidRecipe } from '../../utils/recipesQuery'
import { equipmentUpgradeTier } from '../modes/recommendedRecipes'

// Ключ — значение параметра recipe из ссылки на карточку.
// Скриншоты освоенных рецептов: https://forum.tanki.su/topic/2228974-/
const recipeOpeningLimits = new Map<string, number | 'unlimited'>([
  ['6acf59d83f49f406', 1], // ИС-3 с МЗ
  ['d8c7efe04bc1d659', 1], // ИСУ-152К
  ['9173d2cc6cd08cb0', 1], // E 75 TS
  ['d68993b1763fb31d', 1], // Senlac
  ['3c0133bfcc4af292', 1], // T25 Pilot 1

  ['cc90718aaa7979b5', 2],
  ['960a358e9650e107', 1],

  ['7abf91a934a8fad1', 3], // 75 бон
  ['18da969f6d4d0ec8', 3], // 100 бон
  ['09f5586bcce07c83', 2], // 200 бон
  ['831f29665e598ecf', 1], // 250 бон
  ['0fd0697c09d0a598', 1], // 500 бон

  ['e6fea2797568b0c5', 5], // 100 золота
  ['45351e5ca8a3d7db', 1], // 500 золота
  ['5845c9fc23922be3', 1], // 1 000 золота
  ['f48cf3bcd3b17682', 1], // 2 500 золота

  ['a53d160105751bad', 2], // 150 компонентов
  ['ff445e62427e8350', 1], // 250 компонентов

  ['5d85c4d7af1e00d4', 1], // Повышенная снарядостойкость
  ['c3e92679e6b2c51e', 1], // Комплекс стабилизационного оборудования
  ['37ac6818a2ee26d0', 1], // Система отвода пороховых газов
  ['777ac93207aa717d', 1], // Юстированная оптика
  ['738ce11ac5235e1e', 1], // Усовершенствованная компоновка, по аналогии
  ['e0b7af5a2394913b', 1], // Износостойкие приводы наводки, по аналогии

  ['12d0df10c67d092e', 5], // Комплекс улучшения выживаемости Т3
  ['b6aaf5a67f0e3b94', 5], // Система повышения мобильности Т3
  ['5d45c308327f280c', 5], // Многозубая каретка досылателя Т3
  ['2ccd7790ace59a4a', 5], // Расточка каморы Т3

  ['3a1b39cc19d8898a', 1],
  ['1fe22adc2e65b990', 1],

  ['b2cb350b77638c9c', 5],
  ['3df1dcafe0866268', 5],
  ['1d9e7bfda9890e17', 5],

  ['05a5b5646e32ddb3', 4],

  ['a1ca0380d2ea08b5', 'unlimited'],
  ['153771b84579240d', 'unlimited'],

  ['e77a3f48fca73729', 'unlimited'],
  ['55f2cc9ad7def694', 'unlimited'],
  ['bd72edac5b3f3a3a', 'unlimited'],
  ['0431a3976847cfcc', 'unlimited'],
  ['6149cd477d0ad2a4', 'unlimited'],

  ['c612011f10610999', 'unlimited'],
  ['d0df299b5f9eb6f7', 'unlimited'],
  ['3d517372a4dd2755', 'unlimited'],

  ['ed50ce73d7c818e8', 'unlimited'],
  ['fb9eb7cd919021f4', 'unlimited'],
  ['9b7a9fcccd0ac23f', 'unlimited'],
  ['95b40614066e36a8', 'unlimited'],

  ['0e11e2a85086fba5', 'unlimited'],
  ['e13ab0b4a1f0e45a', 'unlimited'], // 7 дней танкового премиума
  ['62ea85f588f5b25f', 'unlimited'],
  ['70fe63f6ab0b517c', 'unlimited'], // 50 000 свободного опыта

  ['d9c45d08733b9d61', 'unlimited'],
  ['a9c63d3f950e972b', 'unlimited'],
  ['ca1d5399dfaef789', 'unlimited'],
])

export function getRecipeOpeningLimit(recipe: RaidRecipe) {
  return recipeOpeningLimits.get(recipe.recipeId) ?? (equipmentUpgradeTier(recipe) === 2 ? 5 : undefined)
}
