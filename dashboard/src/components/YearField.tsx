import { useId } from 'react'
import { invalidYear } from '../lib/filterValues'

export function YearField({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (value: string) => void
}) {
  const id = useId()
  const invalid = invalidYear(value)
  return (
    <div className="field year">
      <span><label htmlFor={id}>{label}</label></span>
      <input id={id} type="number" inputMode="numeric" min={1800} max={2100} placeholder={placeholder}
        value={value} onChange={e => onChange(e.target.value)}
        aria-invalid={invalid} aria-describedby={invalid ? `${id}-hint` : undefined} />
      <span id={`${id}-hint`} role="status" className={invalid ? undefined : 'sr-only'}>
        {invalid && 'Use a year from 1800 to 2100.'}
      </span>
    </div>
  )
}
