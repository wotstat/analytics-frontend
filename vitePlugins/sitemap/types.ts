export type SitemapContext = { origin: string }
export type SitemapGenerator = (context: SitemapContext) => Promise<readonly string[]>

/** `children` и `generate` задают пути относительно маршрута, например `stats` или `?tank=is-7`. */
export type SitemapOptions = {
  /** Суффикс sitemap-<file>.xml для дополнительных ссылок. Базовый URL остаётся в main. */
  file?: string
  children?: readonly string[]
  generate?: SitemapGenerator
}
