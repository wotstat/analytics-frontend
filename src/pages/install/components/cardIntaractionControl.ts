import { closeContextMenu, isContextMenuOpen } from '@/shared/uiKit/contextMenu/createContextMenu'
import { checkboxItem, simpleContextMenu } from '@/shared/uiKit/contextMenu/simpleContextMenu'
import { ref } from 'vue'

export const show3dEffect = ref(false)
export const showGlowEffect = ref(true)

let contextMenuId = -1
export function showContextMenu(element: HTMLElement) {

  if (isContextMenuOpen(contextMenuId)) {
    closeContextMenu(contextMenuId)
    return
  }

  const { id } = simpleContextMenu({
    position: element.getBoundingClientRect(),
    closeOnAction: false,
    alignY: 'bottom'
  },
    [
      checkboxItem('3D эффект', show3dEffect),
      checkboxItem('Эффект блика', showGlowEffect),
    ]
  )

  contextMenuId = id
}
