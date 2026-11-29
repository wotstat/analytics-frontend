import { invalid, type Reader, type Writer } from '@/shared/utils/encoding/compactBinary'
import { MAX_SOURCES } from './limits'

// Первые три выключенные серии записываются в биты 2, 3 и 0 заголовка.
const inlineDisabledFlags = [4, 8, 1] as const
const disabledMaskFlag = 16

export function writeSourceVisibility(output: Writer, sources: readonly { enabled: boolean }[]) {
  let flags = 0
  sources.slice(0, inlineDisabledFlags.length).forEach((source, index) => {
    if (!source.enabled) flags |= inlineDisabledFlags[index]
  })

  const disabled = sources.slice(inlineDisabledFlags.length).map(source => !source.enabled)
  if (!disabled.some(Boolean)) return flags
  output.bitset(disabled)
  return flags | disabledMaskFlag
}

export function readSourceVisibility(input: Reader, flags: number) {
  const disabled = flags & disabledMaskFlag ? input.bitset(MAX_SOURCES - inlineDisabledFlags.length) : []
  if ((flags & disabledMaskFlag) && !disabled.some(Boolean)) return invalid()

  return {
    isEnabled: (index: number) => {
      if (index < inlineDisabledFlags.length) return !(flags & inlineDisabledFlags[index])
      return !disabled[index - inlineDisabledFlags.length]
    },
    validateCount: (count: number) => {
      if (inlineDisabledFlags.slice(count).some(flag => flags & flag)) return invalid()
      const tail = Math.max(0, count - inlineDisabledFlags.length)
      if (disabled.slice(tail).some(Boolean)) return invalid()
    },
  }
}
