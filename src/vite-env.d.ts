/// <reference types="vite/client" />
/// <reference types="yandex-metrika-tag" />
/// <reference types="wicg-file-system-access" />


interface ImportMetaEnv {
  readonly VITE_META_RENDERER: boolean
  VITE_MODE_DEV_LOCAL?: string
  readonly VITE_ANALYTICS_ENABLED?: string
  readonly VITE_GA_ID?: string
  readonly VITE_YM_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'virtual:meta-definitions' {
  import type { MetaDefinition } from '@/meta/utils'
  const definitions: MetaDefinition[]
  export default definitions
}

declare module '*.svg?component' {
  import type { FunctionalComponent, SVGAttributes } from 'vue'
  const component: FunctionalComponent<SVGAttributes>
  export default component
}

declare module '*.md' {
  import type { Component } from 'vue'

  export const attributes: { title?: string }
  export const VueComponent: Component
  export const VueComponentWith: (components: Record<string, Component>) => Component
}
