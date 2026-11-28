import { Reader, Writer, invalid } from '@/shared/utils/encoding/compactBinary'
import { decodeBase62, encodeBase62 } from '@/shared/utils/encoding/base62'
import { deflate, inflate } from '@/shared/utils/encoding/deflate'
import { binaryLimits } from './limits'

const versionShift = 6
const flagsMask = (1 << versionShift) - 1
const deflateFlag = 32
export const comparisonFiltersFlag = 2

// Заголовок вне DEFLATE: два бита версии и шесть бит флагов.
export function encodeComparisonPayload(version: number, flags: number, payload: Uint8Array): string {
  const compressed = deflate(payload)
  if (compressed.length < payload.length) {
    flags |= deflateFlag
    payload = compressed
  }

  const output = new Writer({ maxBytes: binaryLimits.maxBytes + 1 })
  output.byte(version << versionShift | flags)
  output.raw(payload)
  return encodeBase62(output.finish())
}

export function decodeComparisonPayload(raw: string, version: number) {
  const bytes = decodeBase62(raw, binaryLimits.maxBytes + 1)
  const header = bytes[0]
  if (header === undefined || header >> versionShift !== version) return invalid()

  const flags = header & flagsMask
  const payload = bytes.subarray(1)
  const body = flags & deflateFlag ? inflate(payload, binaryLimits.maxBytes) : payload
  return { input: new Reader(body, binaryLimits), flags }
}
