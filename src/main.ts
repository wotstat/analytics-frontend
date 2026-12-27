import './styles/index.scss'
import './shared/i18n/i18n'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './routes'
import { setupAnalytics } from './shared/external/analytics'
import { vTextTooltip } from './shared/ui/tooltip/textTooltip'

console.log(`WotStat front start in **${import.meta.env.MODE}** mode`)

createApp(App)
  .use(router)
  .directive('tooltip', vTextTooltip)
  .mount('#app')

setupAnalytics()
