type ResourceTooltipOptions = {
  label: string
  description?: string
  disabled?: boolean
}

export function resourceTooltip({ label, description, disabled = !description }: ResourceTooltipOptions) {
  return {
    class: 'raccoon-recipes-tooltip',
    title: description ? label : undefined,
    text: description || label,
    disabled,
  }
}
