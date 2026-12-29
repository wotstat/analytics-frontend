import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { clientRoutesSource, readRoutes, type SitemapRoute } from './readRoutes.ts'
import type { SitemapContext, SitemapOptions } from './types.ts'

export type { SitemapContext, SitemapGenerator, SitemapOptions } from './types.ts'

function sitemapFile(name = 'main') {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name === 'google')
    throw new Error(`Sitemap: invalid file name "${name}"`)
  return `sitemap-${name}.xml`
}

function routePath(parent: string, path: string) {
  if (path.startsWith('/')) return path
  return `${parent.replace(/\/$/, '')}/${path}`
}

function sitemapBase(path: string) {
  const base = path.replace(/\/:[a-zA-Z0-9_]+[?*](?=\/|$)/g, '')
  return base.replace(/\/+$/, '') || '/'
}

function addChildren(base: string, urls: Set<string>, children: readonly string[]) {
  for (const child of children) {
    if (!child || child.startsWith('/') || URL.canParse(child))
      throw new Error(`Sitemap: expected a relative path for ${base}, got "${child}"`)

    const path = child.startsWith('?') ? base + child : routePath(base, child)
    urls.add(path.includes('?') ? path : path.replace(/\/+$/, ''))
  }
}

async function collectPaths(routes: readonly SitemapRoute[], context: SitemapContext) {
  const main = new Set<string>()
  const files = new Map([[sitemapFile(), main]])
  const pending: Promise<{ base: string, urls: Set<string>, children: readonly string[] }>[] = []

  function addExtraPaths(base: string, sitemap: SitemapOptions) {
    const file = sitemapFile(sitemap.file)
    const urls = files.get(file) ?? new Set<string>()
    files.set(file, urls)

    if (sitemap.children) addChildren(base, urls, sitemap.children)
    if (!sitemap.generate) return
    pending.push(sitemap.generate(context).then(children => ({ base, urls, children })))
  }

  function visit(route: SitemapRoute, parent: string) {
    const sitemap = route.meta?.sitemap
    if (sitemap === false) return

    const path = routePath(parent, route.path)
    const base = sitemapBase(path)
    if (!route.redirect && !/[:*()]/.test(base)) main.add(base)
    if (sitemap) addExtraPaths(base, sitemap)

    for (const child of route.children ?? []) visit(child, path)
  }

  for (const route of routes) visit(route, '')

  for (const { base, urls, children } of await Promise.all(pending)) addChildren(base, urls, children)

  return files
}

const escapeXml = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;')

function sitemapXml(origin: string, paths: Iterable<string>, root: 'urlset' | 'sitemapindex') {
  const item = root === 'urlset' ? 'url' : 'sitemap'
  const entries = Array.from(paths, path => {
    const url = escapeXml(new URL(path, origin).href)
    return `  <${item}>\n    <loc>${url}</loc>\n  </${item}>`
  })

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + entries.join('\n') + `\n</${root}>\n`
}

export const sitemapPlugin = (projectRoot: string, origin: string): Plugin => {
  const routesFile = normalizePath(realpathSync(resolve(projectRoot, 'src/routes.ts')))

  return {
    name: 'sitemap',
    enforce: 'pre',
    applyToEnvironment: environment => environment.config.consumer === 'client',

    transform: (source, id) => {
      if (id !== routesFile) return
      return clientRoutesSource(routesFile, source)
    },

    async buildStart() {
      const { config } = this.environment
      if (config.command !== 'build') return

      const { routes, dependencies } = await readRoutes(routesFile, config)
      for (const file of dependencies) this.addWatchFile(file)

      const files = await collectPaths(routes, { origin })
      const names = [...files.keys()].sort()

      for (const fileName of names) {
        const urls = files.get(fileName)
        if (!urls?.size) throw new Error(`Sitemap: no URLs for ${fileName}`)
        this.emitFile({ type: 'asset', fileName, source: sitemapXml(origin, urls, 'urlset') })
      }

      const source = sitemapXml(origin, names, 'sitemapindex')
      for (const fileName of ['sitemap.xml', 'sitemap-google.xml'])
        this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
