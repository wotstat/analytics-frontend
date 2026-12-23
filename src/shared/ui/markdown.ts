import MarkdownCarousel from './components/MarkdownCarousel.vue'

export type MarkdownModule = typeof import('*.md')

const markdownComponents = { MarkdownCarousel }

export function markdownComponent(markdown: MarkdownModule) {
  return markdown.VueComponentWith(markdownComponents)
}
