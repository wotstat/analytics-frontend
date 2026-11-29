import { compactMask, expandMask, invalid, type Reader, type Writer } from '@/shared/utils/encoding/compactBinary'
import { uniqueSorted } from '@/shared/utils/collections'
import { battleModeCompactor } from '@/shared/game/encoding/battleModes/battleModes'
import type { BattleModeSelectionKey } from '@/shared/game/domain/battleModes/battleModeSelection'
import { MAX_ITEMS } from './limits'

// Биты 0..6 соответствуют постоянным коротким кодам режимов, а не порядку UI.
const maskedBattleModes = [0, 1, 2, 3, 4, 5, 6] as const

export function writeBattleModes(output: Writer, values: readonly BattleModeSelectionKey[]) {
  const modes = uniqueSorted(values).map(value => battleModeCompactor.compact(value))
  if (modes.every(mode => typeof mode === 'number' && mode >= 0 && mode < maskedBattleModes.length)) {
    output.byte(compactMask(modes, maskedBattleModes))
    return
  }
  if (modes.length > MAX_ITEMS) return invalid()

  // 128..254 — список из 1..127 атомов; 255 — далее полная длина списка (128+).
  output.byte(127 + Math.min(modes.length, 128))
  if (modes.length >= 128) output.uint(modes.length)
  for (const mode of modes) output.atom(mode)
}

export function readBattleModes(input: Reader): BattleModeSelectionKey[] {
  const descriptor = input.byte()
  let modes: (number | string)[]
  if (descriptor < 128) modes = expandMask(descriptor, maskedBattleModes)
  else {
    const length = descriptor === 255 ? input.uint(MAX_ITEMS) : descriptor - 127
    if (descriptor === 255 && length < 128) return invalid()
    modes = Array.from({ length }, () => input.atom())
  }

  return modes.map(mode => {
    const expanded = battleModeCompactor.expand(mode)
    if (expanded.status === 'ready') return expanded.value
    return invalid()
  })
}
