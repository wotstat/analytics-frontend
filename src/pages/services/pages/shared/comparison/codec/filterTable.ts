import { invalid, type Reader, type Writer } from '@/shared/utils/encoding/compactBinary'
import { MAX_SOURCES } from './limits'

const descriptorOffset = 64

export function writeFilterTable<Filters>(output: Writer, filters: readonly Filters[],
  encode: (filters: Filters) => Uint8Array | undefined) {
  const entries: Uint8Array[] = []
  const keys = new Map<string, number>()
  const references = filters.map(value => {
    const bytes = encode(value)
    if (!bytes) return 0

    const key = bytes.join(',')
    const cached = keys.get(key)
    if (cached !== undefined) return cached

    entries.push(bytes)
    keys.set(key, entries.length)
    return entries.length
  })

  const present = entries.length > 0
  const common = present && references.every(ref => ref === references[0])
  // 1..63 — маска общего набора; 65+ — число наборов, на которые ссылаются источники.
  if (present && !common) output.uint(descriptorOffset + entries.length)
  for (const bytes of entries) output.raw(bytes)
  return { present, references: common ? references.map(() => 0) : references }
}

export function readFilterTable<Filters, Base extends Filters>(input: Reader, base: Base,
  read: (input: Reader, base: Base, flags?: number) => Filters): Filters[] {
  const descriptor = input.uint(descriptorOffset + MAX_SOURCES)
  if (!descriptor || descriptor === descriptorOffset) return invalid()
  if (descriptor < descriptorOffset) return [read(input, base, descriptor)]

  const values: Filters[] = [base]
  for (let i = 0; i < descriptor - descriptorOffset; i++) values.push(read(input, base))
  return values
}
