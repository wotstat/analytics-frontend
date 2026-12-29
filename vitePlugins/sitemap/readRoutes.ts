import ts from 'typescript'
import { runnerImport, type ResolvedConfig } from 'vite'
import type { SitemapOptions } from './types.ts'

export type SitemapRoute = {
  path: string
  redirect?: unknown
  meta?: { sitemap?: false | SitemapOptions }
  children?: SitemapRoute[]
}

function propertyName({ name }: ts.ObjectLiteralElementLike) {
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) return name.text
}

function routeMetaProperties(node: ts.Node) {
  if (!ts.isPropertyAssignment(node) || propertyName(node) !== 'meta') return
  if (ts.isObjectLiteralExpression(node.initializer)) return node.initializer.properties
}

// Замена meta.sitemap пробелами до компиляции TS исключает генераторы из SPA и сохраняет позиции для карт исходников.
export function clientRoutesSource(file: string, source: string) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest)
  let code = source

  function visit(node: ts.Node): void {
    const properties = routeMetaProperties(node)
    if (!properties) return ts.forEachChild(node, visit)

    for (const [index, property] of properties.entries()) {
      if (propertyName(property) !== 'sitemap') continue

      const start = property.getStart(ast)
      const end = properties[index + 1]?.pos ?? properties.end
      const blank = source.slice(start, end).replace(/[^\r\n]/g, ' ')
      code = code.slice(0, start) + blank + code.slice(end)
    }
  }

  visit(ast)
  return code
}

// Для сборки sitemap нужны маршруты без запуска роутера и загрузки Vue-компонентов.
function sitemapSource(file: string, source: string) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest)
  const index = ast.statements.findIndex(statement => {
    if (!ts.isVariableStatement(statement)) return false
    return statement.declarationList.declarations.some(({ name }) => ts.isIdentifier(name) && name.text === 'routes')
  })
  if (index === -1) throw new Error(`Sitemap: routes not found in ${file}`)

  const declarations = ts.factory.updateSourceFile(ast, ast.statements.slice(0, index + 1))
  const printer = ts.createPrinter({}, {
    substituteNode: (_, node) => {
      if (!ts.isPropertyAssignment(node) || propertyName(node) !== 'component') return node
      return ts.factory.createPropertyAssignment(node.name, ts.factory.createNull())
    },
  })

  return printer.printFile(declarations)
}

export async function readRoutes(file: string, config: ResolvedConfig) {
  const { module, dependencies } = await runnerImport<{ routes: SitemapRoute[] }>(file, {
    root: config.root,
    resolve: { alias: config.resolve.alias },
    plugins: [{
      name: 'sitemap-routes',
      enforce: 'pre',
      transform: (source, id) => {
        if (id !== file) return
        return sitemapSource(file, source)
      },
    }],
  })

  return { routes: module.routes, dependencies: [file, ...dependencies] }
}
