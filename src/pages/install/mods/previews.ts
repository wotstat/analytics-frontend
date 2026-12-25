import widgetsMainScreen from '../assets/mods/widgets-layer-main.webp'
import widgetsBackScreen from '../assets/mods/widgets-layer-back.webp'
import eyeMarkerMain from '../assets/mods/eye-marker-install-main.webp'
import eyeMarkerBack from '../assets/mods/eye-marker-install-back.webp'
import analyticsMain from '../assets/mods/analytics-main.webp'
import analyticsBack1 from '../assets/mods/analytics-back-1.webp'
import analyticsBack2 from '../assets/mods/analytics-back-2.webp'
import widgetsBackground from '../assets/mods/widgets-background.webp'
import analyticsBackground from '../assets/mods/analytics-background.webp'
import analyticsBarrel from '../assets/mods/analytics-barrel.webp'
import analyticsReticle from '../assets/mods/analytics-reticle.webp'

import kamchatka from './details/ru/assets/positions/kamchatka.webp'
import lootbox from './details/ru/assets/lootbox-open-multiplier/lootbox-ui.png'
import dataProvider from './details/ru/assets/data-provider/data-provider.png'
import vegetation from './details/ru/assets/vegetation/collisions.webp'
import spottingPoints from './details/ru/assets/spotting-points/maus.webp'
import mapViewer from './details/ru/assets/map-viewer/map-viewer.jpg'
import himmelsdorf from './details/ru/assets/map-viewer/himmelsdorf.webp'
import settings from './details/ru/assets/modssettingsapi/preview_window.jpg'
import modsList from './details/ru/assets/modslistapi/ui_preview_lobby.png'
import gameface from './details/ru/assets/gameface/gameface.jpg'

type ModBackground = {
  backdrop: string
  overlays?: string[]
}

export const modBackgrounds: Partial<Record<string, ModBackground>> = {
  'wotstat.widgets': { backdrop: widgetsBackground },
  'wotstat.analytics': { backdrop: analyticsBackground, overlays: [analyticsBarrel, analyticsReticle] },
  'wotstat.positions': { backdrop: kamchatka },
  'wotstat.map-viewer': { backdrop: himmelsdorf },
}

export const modPreviews: Record<string, string[]> = {
  'wotstat.widgets': [widgetsMainScreen, widgetsBackScreen],
  'wotstat.analytics': [analyticsMain, analyticsBack1, analyticsBack2],
  'wotstat.positions': [eyeMarkerMain, eyeMarkerBack],
  'wotstat.lootbox-open-multiplier': [lootbox],
  'wotstat.data-provider': [dataProvider],
  'wotstat.vegetation': [vegetation],
  'wotstat.spotting-points': [spottingPoints],
  'wotstat.map-viewer': [mapViewer],
  'izeberg.modssettingsapi': [settings],
  'me.poliroid.modslistapi': [modsList],
  'net.openwg.gameface': [gameface],
}
