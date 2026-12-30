export type SitemapContext = { origin: string }
export type SitemapGenerator = (context: SitemapContext) => Promise<readonly string[]>

export type SitemapOptions = {
  /** Суффикс sitemap-<file>.xml для дополнительных ссылок. Базовый URL остаётся в main. */
  file?: string
  /** Пути относительно маршрута, например `stats` или `?tank=R45_IS-7`. */
  children: readonly string[] | SitemapGenerator
}
