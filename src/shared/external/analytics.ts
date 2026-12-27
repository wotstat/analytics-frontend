declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

let initialized = false

export function setupAnalytics() {
  if (initialized || import.meta.env.VITE_ANALYTICS_ENABLED !== 'true') return
  if (location.hostname === 'localhost') return

  initialized = true
  setupGoogleAnalytics(import.meta.env.VITE_GA_ID)
  setupYandexMetrika(import.meta.env.VITE_YM_ID)
}

function setupGoogleAnalytics(id?: string) {
  if (!id) return

  const dataLayer = window.dataLayer ??= []
  window.gtag ??= function () { dataLayer.push(arguments) }
  window.gtag('js', new Date())
  window.gtag('config', id)
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`)
}

function setupYandexMetrika(id?: string) {
  const counterId = Number(id)
  if (!Number.isSafeInteger(counterId) || counterId <= 0) return

  const queue: IArguments[] = []
  window.ym ??= Object.assign(function () { queue.push(arguments) }, { a: queue, l: Date.now() })
  window.ym(counterId, 'init', {
    webvisor: false,
    clickmap: false,
    trackLinks: false,
    accurateTrackBounce: false
  })
  loadScript('https://mc.yandex.ru/metrika/tag.js')
}

function loadScript(src: string) {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.appendChild(script)
}
