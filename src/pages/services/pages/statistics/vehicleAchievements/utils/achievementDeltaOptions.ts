import type { SelectOption } from '@/shared/ui/optionsSelect/types'
import type { AchievementDeltaSelection } from './achievements'

export const deltaOptions: SelectOption<AchievementDeltaSelection>[] = [
  { value: 'none', label: 'Не показывать', selectedLabel: 'Без прироста' },
  { value: 'day', label: 'За день', selectedLabel: 'Прирост за день' },
  { value: 'week', label: 'За неделю', selectedLabel: 'Прирост за неделю' },
  { value: 'month', label: 'За месяц', selectedLabel: 'Прирост за месяц' },
  { value: 'quarter', label: 'За три месяца', selectedLabel: 'Прирост за три месяца' },
  { value: 'half-year', label: 'За полгода', selectedLabel: 'Прирост за полгода' },
  { value: 'year', label: 'За год', selectedLabel: 'Прирост за год' },
]
