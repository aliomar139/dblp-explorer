import { useId, useState } from 'react'
import { invalidYear } from '../lib/filterValues'

export function YearField({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (value: string) => void
}) {
  const id = useId()
  const [typing, setTyping] = useState(false)
  const invalid = invalidYear(value, typing)
  return (
    <div className="field year">
      <span><label htmlFor={id}>{label}</label></span>
      <input id={id} type="number" inputMode="numeric" min={1800} max={2100} placeholder={placeholder}
        value={value} onChange={e => { setTyping(true); onChange(e.target.value) }} onBlur={() => setTyping(false)}
        aria-invalid={invalid} aria-describedby={invalid ? `${id}-hint` : undefined} />
      <span id={`${id}-hint`} role="status" className={invalid ? undefined : 'sr-only'}>
        {invalid && 'Use a year from 1800 to 2100.'}
      </span>
    </div>
  )
}
