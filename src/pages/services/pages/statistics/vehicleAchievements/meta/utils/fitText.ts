// Размер карточки фиксирован. Измеряем длинные названия в её координатах, без масштаба студии.
export async function vFitText(element: HTMLElement) {
  await document.fonts.ready
  if (!element.isConnected) return

  element.style.fontSize = ''
  const { clientWidth, scrollWidth } = element
  if (!clientWidth || scrollWidth <= clientWidth) return
  const size = parseFloat(getComputedStyle(element).fontSize)
  element.style.fontSize = `${Math.floor(size * clientWidth / scrollWidth)}px`
}
