import { INSTALL_URL } from '@/shared/external/externalUrl'
import { getModFile } from '../mods/latestMods'
import { ref } from 'vue'
import type { GameVendor } from '@/shared/game/domain/wot'

type ModDownload = {
  tag: string
  filename: string
  url: string
  hash: string
  version: string
}

export type DownloadedMod = ModDownload & { blob: Blob }

type DownloadState = { type: 'begin' } |
{ type: 'downloading', mod: string, index: number, total: number } |
{ type: 'error', error: string } |
{ type: 'aborted' } |
{ type: 'done', mods: DownloadedMod[] }

function getDownload(tag: string, vendor: GameVendor): ModDownload | undefined {
  const file = getModFile(tag, vendor)
  if (!file) return

  // Расширение в filename может отличаться от расширения в URL для выбранной игры.
  const filename = file.url.split('/').pop() || file.filename
  return { tag, filename, url: `${INSTALL_URL}/${file.url}`, hash: file.hash, version: file.version }
}

async function downloadFile(url: string, signal: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`)
      return await response.blob()
    } catch (error) {
      if (signal.aborted || attempt >= 6) throw error
    }
  }
}

export async function downloadMod(tag: string, vendor: GameVendor, signal: AbortSignal): Promise<DownloadedMod> {
  const file = getDownload(tag, vendor)
  if (!file) throw new Error('В каталоге нет файла для выбранной игры.')
  return { ...file, blob: await downloadFile(file.url, signal) }
}

export function download(
  tags: string[],
  vendor: GameVendor,
  onFailure?: (tag: string, file: ModDownload | undefined, error: unknown) => void
) {
  const status = ref<DownloadState>({ type: 'begin' })
  const controller = new AbortController()
  const files = tags.map(tag => {
    const file = getDownload(tag, vendor)
    if (!file) onFailure?.(tag, undefined, new Error('В каталоге нет файла для выбранной игры.'))
    return file
  }).filter(file => file !== undefined)

  controller.signal.addEventListener('abort', () => {
    status.value = { type: 'aborted' }
  })

  async function run() {
    const mods: DownloadedMod[] = []
    for (const [index, file] of files.entries()) {
      if (controller.signal.aborted) return

      try {
        status.value = { type: 'downloading', mod: file.filename, index, total: files.length }
        const blob = await downloadFile(file.url, controller.signal)
        mods.push({ ...file, blob })
      } catch (error) {
        if (controller.signal.aborted) return
        if (!onFailure) {
          status.value = { type: 'error', error: String(error) }
          return
        }

        onFailure(file.tag, file, error)
      }
    }

    if (!controller.signal.aborted) status.value = { type: 'done', mods }
  }

  run()
  return { status, abortController: controller }
}
