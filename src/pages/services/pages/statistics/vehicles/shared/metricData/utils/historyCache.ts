import type { CachePolicy } from '@/db/cache'

// Витрины пересчитываются после полуночи UTC.
export const DAILY_VIEW_HISTORY_CACHE = { until: 'day', firstHourTtl: 60 * 60 } as const satisfies CachePolicy
