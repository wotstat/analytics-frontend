import { Overflow, Size } from '../../UniversalChart'
import { ChartSpace } from '../../utils/ChartSpace'
import { BasePlotRenderer } from '../BasePlotRenderer'


export interface Marker<T> {
  render(data: T, space: ChartSpace): void
  dispose(): void
}

export abstract class BaseMarkers<T> extends BasePlotRenderer {

  protected markers: T[] = []
  protected markerInstances: Marker<T>[] = []

  setMarkers(markers: T[]) {
    this.markers = markers
    this.requestRender()
    return this
  }

  protected onDetach() {
    for (const marker of this.markerInstances) marker.dispose()
    this.markerInstances = []
  }

  renderImpl(space: ChartSpace, overflow: Overflow, full: Size): void {

    while (this.markerInstances.length > this.markers.length) {
      this.markerInstances.pop()?.dispose()
    }

    for (let i = this.markerInstances.length; i < this.markers.length; i++) {
      this.markerInstances.push(this.createMarker(this.markers[i]))
    }

    for (let i = 0; i < this.markers.length; i++) {
      const marker = this.markerInstances[i]
      marker.render(this.markers[i], space)
    }
  }

  abstract createMarker(data: T): Marker<T>
}
