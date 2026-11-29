import { BaseChartRenderer } from '../BaseChartRenderer'
import type { DefsRenderer } from '../UniversalChart'


export class BaseDefs<T extends Element = Element> extends BaseChartRenderer<T> implements DefsRenderer {

  protected id: string
  constructor(root: T, prefix = 'def') {
    super(root)
    this.id = `${prefix}-${Math.random().toString(16).slice(2)}`
  }

  protected onEnable() {
    this.root.setAttribute('id', this.id)
  }

  protected onDisable() {
    // A hidden SVG definition can still be used through a URL reference.
    this.root.removeAttribute('id')
  }

  protected onDetach() {
    this.root.remove()
  }

  getUrl() {
    return `url(#${this.id})`
  }
}
