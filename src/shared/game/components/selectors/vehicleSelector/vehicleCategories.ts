const raceTags = new Set([
  'uk:GB00_AEC_Armoured_Car_02',
  'uk:GB00_AEC_Armoured_Car_03',
  'france:F00_AMD_Panhard_178B_02',
  'france:F00_AMD_Panhard_178B_03',
])

const lastWTTags = new Set([
  'czech:Cz04_T50_51_Waf_Hound_3DSt',
  'czech:Cz04_T50_51_Waf_Hound_3DSt_clone',
  'germany:G89_Leopard1_WT24_Mini_Boss_3Dst',
  'ussr:R232_IS-7W',
  'ussr:R232_IS-7G',
])

const razlomTags = new Set([
  'ussr:R46_KV-13_H',
  'france:F43_AMC_35_H',
  'uk:GB107_Cavalier_H',
  'poland:Pl17_DS_PZlnz_H',
  'germany:G00_PzVI_Tiger_P',
  'germany:G00_Typ_205',
  'germany:G00_Mausekonig_V01',
  'germany:G00_Ratte_V1',
])

const frontlineSupportTags = new Set([
  'ussr:R00_Baloon',
  'germany:G00_Startgestell',
  'germany:G00_Artilleriebunker',
  'germany:G00_Feuerbunker',
])

const heroesTags = new Set([
  'ussr:R133_KV_122_hb2',
  'ussr:R242_BM_13_Katyusha',
])

const halloweenBotTag = /(?:_HW_BOT|_HW_21_AI|_HW2[3-6](?:_bot)?|_HELL(?:_HALL)?|_Hell_Boss|_Bomber_Hell|_Hall_minion)$/i

export const vehicleCategories: readonly { header: string, matches: (tag: string) => boolean }[] = [
  { header: 'Стальной Охотник', matches: tag => tag.endsWith('_SH') },
  { header: 'Последний WT', matches: tag => tag.includes('_TLXXL') || tag.endsWith('_WT_bot') || lastWTTags.has(tag) },
  { header: 'Разлом', matches: tag => razlomTags.has(tag) },
  { header: 'Гонки', matches: tag => raceTags.has(tag) },
  { header: 'На марс', matches: tag => tag.includes('_COSM_') },
  { header: 'Битва блогеров', matches: tag => tag.endsWith('_bob') },
  { header: '7x7', matches: tag => tag.endsWith('_7x7') },
  { header: 'Линия фронта', matches: tag => tag.endsWith('_FL') || frontlineSupportTags.has(tag) },
  { header: 'Полевые испытания', matches: tag => tag.endsWith('_ISP') },
  { header: 'Время героев', matches: tag => /_hb2[56]$/.test(tag) || heroesTags.has(tag) },
  { header: 'Гринч', matches: tag => tag.endsWith('_grinch') },
  { header: 'FEP23', matches: tag => tag.endsWith('_FEP23') },
  {
    header: 'Хэллоуин',
    matches: tag => tag.endsWith('_Halloween_event') || halloweenBotTag.test(tag) || tag === 'ussr:R77_KV2_turret_2',
  },
  { header: 'Последний рубеж', matches: tag => /_LS(?:\d+)?_(?:PLAYER|BOT)$/i.test(tag) },
  { header: 'Есть сигнал', matches: tag => tag.endsWith('_FR') },
  { header: 'Клановая техника', matches: tag => tag.endsWith('_cl') },
  { header: 'Топография', matches: tag => tag.includes('_MapsTraining_') },
  {
    header: 'Сценарии и обучение',
    matches: tag => tag.includes('_StoryMode') || tag.includes('_NewOnBoarding') || /_(?:SM_SCC|SM24|bootcamp)$/i.test(tag),
  },
  { header: 'Май 2024', matches: tag => tag.endsWith('_may24_hb') },
  { header: 'HW21', matches: tag => tag.endsWith('_hw21') || tag.endsWith('_HW') },
  { header: 'Тестовые', matches: tag => tag.endsWith('_T') && tag !== 'ussr:R164_U_18_T' },
  { header: 'Служебные', matches: tag => tag === 'ussr:Observer' },
]
