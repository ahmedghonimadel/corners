import { useId } from 'react'

type HoneypotProps = {
  value: string
  onChange: (value: string) => void
  /** Field name the API checks; must stay empty for humans. */
  name?: string
}

/**
 * Spam trap: a field people never see, reach with Tab, or hear in a screen reader,
 * that bots fill in. The API rejects submissions where it is not empty.
 * `inert` removes the subtree from focus and the accessibility tree.
 */
export function Honeypot({ value, onChange, name = 'website' }: HoneypotProps) {
  const id = useId()

  return (
    <div
      inert
      aria-hidden="true"
      className="pointer-events-none absolute -z-10 h-0 w-0 overflow-hidden opacity-0"
    >
      <label htmlFor={id}>Leave this field empty</label>
      <input
        id={id}
        type="text"
        name={name}
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
