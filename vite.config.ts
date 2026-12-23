import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { plugin as mdPlugin, Mode } from 'vite-plugin-markdown'
import svgLoader from 'vite-svg-loader'
import { alert } from '@mdit/plugin-alert'
import { attrs } from '@mdit/plugin-attrs'
import { align } from '@mdit/plugin-align'
import { container } from '@mdit/plugin-container'
import MarkdownIt from 'markdown-it'
import vueDevTools from 'vite-plugin-vue-devtools'
import { visualizer } from 'rollup-plugin-visualizer'
import { metaDefinitionsPlugin } from './vitePlugins/metaDefinitions/metaDefinitions.ts'
import { sitemapPlugin } from './vitePlugins/sitemap/sitemap.ts'

const projectRoot = fileURLToPath(new URL('./', import.meta.url))
const common = {
  envDir: projectRoot,
  define: {
    'import.meta.env.VITE_META_RENDERER': false,
  },
  resolve: { alias: { '@': resolve(projectRoot, 'src') } }
}

const svgLoaderConfig: Parameters<typeof svgLoader>[0] = {
  svgoConfig: {
    plugins: ['removeDimensions']
  }
}

const markdownAlertTitles: Record<string, string> = {
  note: 'Примечание',
  tip: 'Совет',
  important: 'Важно',
  warning: 'Предупреждение',
  caution: 'Осторожно'
}

const mainConfig: UserConfig = {
  ...common,
  plugins: [
    metaDefinitionsPlugin(projectRoot),
    sitemapPlugin(projectRoot, 'https://wotstat.info'),
    vue(),
    vueDevTools(),
    svgLoader(svgLoaderConfig),
    mdPlugin({
      mode: [Mode.VUE],
      markdownIt: new MarkdownIt({ html: true })
        .use(alert, {
          alertNames: Object.keys(markdownAlertTitles),
          titleRenderer: (tokens, index) =>
            `<p class="markdown-alert-title">${markdownAlertTitles[tokens[index].markup]}</p>\n`
        })
        .use(attrs)
        .use(align)
        .use(container, {
          name: 'carousel',
          openRenderer: () => '<markdown-carousel>\n',
          closeRenderer: () => '</markdown-carousel>\n'
        })
    }),
    visualizer({
      filename: 'bundle-stats.html',
      gzipSize: true,
      brotliSize: true,
    })
  ]
}

const metaRendererConfig: UserConfig = {
  ...common,
  define: { ...common.define, 'import.meta.env.VITE_META_RENDERER': true },
  root: resolve(projectRoot, 'src/meta/renderer'),
  publicDir: false,
  plugins: [metaDefinitionsPlugin(projectRoot), vue(), svgLoader(svgLoaderConfig)],
  build: {
    chunkSizeWarningLimit: Infinity,
    outDir: resolve(projectRoot, 'dist-meta/client'),
    emptyOutDir: true
  }
}

const metaServerConfig: UserConfig = {
  ...common,
  root: projectRoot,
  publicDir: false,
  plugins: [metaDefinitionsPlugin(projectRoot), {
    name: 'meta-server-components',
    load: id => id.endsWith('.vue') ? 'export default {}' : undefined,
  }],
  ssr: { noExternal: true },
  build: {
    chunkSizeWarningLimit: Infinity,
    ssr: resolve(projectRoot, 'src/meta/resolver.ts'),
    outDir: resolve(projectRoot, 'dist-meta'),
    emptyOutDir: false,
    rolldownOptions: {
      output: {
        format: 'esm',
        entryFileNames: 'server.mjs',
        codeSplitting: false
      }
    }
  }
}

export default defineConfig(() => {
  const target = process.env.BUILD_TARGET ?? 'main'
  if (target === 'main') return mainConfig
  if (target === 'meta-renderer') return metaRendererConfig
  if (target === 'meta-server') return metaServerConfig
  throw new Error(`Unknown BUILD_TARGET: ${target}`)
})
