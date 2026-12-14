import { useEffect, useState } from 'react'

type FieldProps = { group: string; label: string; inline?: boolean; warning?: boolean }

function Field({
  label,
  inline,
  children,
}: Pick<FieldProps, 'label' | 'inline'> & { children: React.ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is in children
    <label
      className={
        inline
          ? 'grid grid-cols-[1fr_3rem] items-center gap-1.5 whitespace-nowrap'
          : 'flex w-full max-w-40 flex-col gap-2'
      }
    >
      <span className="text-meta text-muted">{label}</span>
      {children}
    </label>
  )
}

export function NumberField({
  group,
  label,
  inline,
  warning,
  value,
  limits: [low, high],
  onChange,
}: FieldProps & {
  value: number
  limits: readonly [number, number]
  onChange: (value: number) => void
}) {
  const shown = Number.isNaN(value) ? '' : String(value)
  const [text, setText] = useState(shown)
  useEffect(() => setText(shown), [shown])
  const invalid = !(Number.isInteger(value) && value >= low && value <= high)
  return (
    <Field label={label} inline={inline}>
      <input
        className="control"
        inputMode="numeric"
        aria-label={`${group} ${label}`}
        aria-invalid={invalid}
        data-warning={warning}
        data-typing={text !== shown}
        value={text}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          const next = text.trim() === '' ? Number.NaN : Number(text)
          if (!Object.is(next, value)) onChange(next)
          setText(Number.isNaN(next) ? '' : String(next))
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
      {invalid && (
        <span className="col-span-2 text-meta text-danger">
          {low} to {high}
        </span>
      )}
    </Field>
  )
}

export function SelectField<T extends string | number>({
  group,
  label,
  inline,
  value,
  options,
  onChange,
}: FieldProps & { value: T; options: readonly T[]; onChange: (value: T) => void }) {
  return (
    <Field label={label} inline={inline}>
      <select
        className="control"
        aria-label={`${group} ${label}`}
        value={options.indexOf(value)}
        onChange={(event) => onChange(options[Number(event.target.value)] as T)}
      >
        {options.map((option, i) => (
          <option key={option} value={i}>
            {option}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function SwitchField({
  group,
  label,
  value,
  onChange,
}: FieldProps & { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <SelectField
      group={group}
      label={label}
      value={value ? 'On' : 'Off'}
      options={['Off', 'On']}
      onChange={(next) => onChange(next === 'On')}
    />
  )
}
