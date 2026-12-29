export type SitemapContext = { origin: string }
export type SitemapGenerator = (context: SitemapContext, path: string) => Promise<string[]>

export type SitemapOptions = {
  /** Суффикс sitemap-<file>.xml для дополнительных ссылок. Базовый URL остаётся в main. */
  file?: string
  /** Дочерние пути относительно маршрута. */
  children?: readonly string[]
  /** Возвращает пути от корня сайта с нужными параметрами. */
  generate?: SitemapGenerator
}
