import { useState } from 'react'
import { findConflicts, padName } from '../device/conflicts'
import {
  ARPEGGIATOR_MODES,
  AXIS_MODES,
  type Axis,
  CLOCKS,
  DIVISIONS,
  LIMITS,
  type Program,
  SWINGS,
} from '../device/program'
import { NumberField, SelectField, SwitchField } from './fields'

type Props = { program: Program; onChange: (program: Program) => void }

const range = ([low, high]: readonly [number, number]) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i)

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const noteName = (note: number) =>
  Number.isInteger(note) && note >= 0 && note <= 127
    ? `${NOTES[note % 12]}${Math.floor(note / 12) - 1}`
    : ''

const BANKS = ['A', 'B'] as const
const PAD_ROWS = [4, 5, 6, 7, 0, 1, 2, 3]

const listed = new Intl.ListFormat('en')

function Section({
  title,
  action,
  children,
}: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-grid">
      <div className="flex min-h-12 items-center justify-between gap-field">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Cell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-item rounded-lg border border-line bg-surface p-3">
      <h3 className="font-medium">{title}</h3>
      {children}
    </div>
  )
}

function JoystickAxis({
  title,
  directions: [low, high],
  axis,
  warnings,
  onChange,
}: {
  title: string
  directions: [string, string]
  axis: Axis
  warnings: Set<string>
  onChange: (axis: Axis) => void
}) {
  const ccs =
    axis.mode === 'Two CCs'
      ? ([
          ['low', `${low} CC`],
          ['high', `${high} CC`],
        ] as const)
      : axis.mode === 'One CC'
        ? ([['low', 'CC']] as const)
        : []
  return (
    <div className="grid grid-cols-2 gap-grid sm:grid-cols-3">
      <div className="max-sm:col-span-2">
        <SelectField
          group="Joystick"
          label={title}
          value={axis.mode}
          options={AXIS_MODES}
          onChange={(mode) => onChange({ ...axis, mode })}
        />
      </div>
      {ccs.map(([side, label]) => (
        <NumberField
          key={side}
          group={`Joystick ${title}`}
          label={label}
          value={axis[side]}
          limits={LIMITS.data}
          warning={warnings.has(`Joystick ${(side === 'low' ? low : high).toLowerCase()}`)}
          onChange={(cc) => onChange({ ...axis, [side]: cc })}
        />
      ))}
    </div>
  )
}

export function ProgramEditor({ program, onChange }: Props) {
  const [bank, setBank] = useState<(typeof BANKS)[number]>('A')
  const conflicts = findConflicts(program)
  const warnings = new Set(conflicts.flatMap(({ controls }) => controls))
  const change = (part: Partial<Program>) => onChange({ ...program, ...part })
  const arp = program.arpeggiator
  const changeArp = (part: Partial<Program['arpeggiator']>) =>
    change({ arpeggiator: { ...arp, ...part } })

  return (
    <div className="flex flex-col gap-title-content">
      {conflicts.length > 0 && (
        <ul
          aria-label="Shared numbers"
          className="flex flex-col gap-item rounded-lg border border-warning bg-surface px-4 py-3"
        >
          {conflicts.map(({ channel, cc, controls }) => (
            <li key={`${channel}/${cc}`}>
              {listed.format(controls)} send the same message: CC {cc} on channel {channel}.
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-section xl:grid-cols-2">
        <Section
          title="Pads"
          action={
            <div className="flex rounded-md border border-line p-0.5">
              {BANKS.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={bank === name}
                  className="min-h-10 rounded px-4 text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
                  onClick={() => setBank(name)}
                >
                  Bank {name}
                </button>
              ))}
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-field sm:grid-cols-4">
            {PAD_ROWS.map((position) => {
              const index = position + BANKS.indexOf(bank) * 8
              const pad = program.pads[index]
              if (!pad) return null
              const name = padName(index)
              const changePad = (part: Partial<typeof pad>) =>
                change({ pads: program.pads.with(index, { ...pad, ...part }) })
              return (
                <Cell key={name} title={name}>
                  <NumberField
                    inline
                    group={name}
                    label={`Note ${noteName(pad.note)}`.trim()}
                    value={pad.note}
                    limits={LIMITS.data}
                    onChange={(note) => changePad({ note })}
                  />
                  <NumberField
                    inline
                    group={name}
                    label="CC"
                    value={pad.cc}
                    limits={LIMITS.data}
                    warning={warnings.has(name)}
                    onChange={(cc) => changePad({ cc })}
                  />
                  <NumberField
                    inline
                    group={name}
                    label="PC"
                    value={pad.programChange}
                    limits={LIMITS.data}
                    onChange={(programChange) => changePad({ programChange })}
                  />
                  <SelectField
                    group={name}
                    label="CC switch"
                    value={pad.toggle ? 'Toggle' : 'Momentary'}
                    options={['Momentary', 'Toggle']}
                    onChange={(next) => changePad({ toggle: next === 'Toggle' })}
                  />
                </Cell>
              )
            })}
          </div>
        </Section>
        <div className="flex min-w-0 flex-col gap-section">
          <Section title="Knobs">
            <div className="grid grid-cols-2 gap-field sm:grid-cols-4">
              {program.knobs.map((knob, index) => {
                const name = `K${index + 1}`
                const changeKnob = (part: Partial<typeof knob>) =>
                  change({ knobs: program.knobs.with(index, { ...knob, ...part }) })
                return (
                  <Cell key={name} title={name}>
                    <NumberField
                      inline
                      group={name}
                      label="CC"
                      value={knob.cc}
                      limits={LIMITS.data}
                      warning={warnings.has(name)}
                      onChange={(cc) => changeKnob({ cc })}
                    />
                    <NumberField
                      inline
                      group={name}
                      label="Lowest"
                      value={knob.min}
                      limits={LIMITS.data}
                      onChange={(min) => changeKnob({ min })}
                    />
                    <NumberField
                      inline
                      group={name}
                      label="Highest"
                      value={knob.max}
                      limits={LIMITS.data}
                      onChange={(max) => changeKnob({ max })}
                    />
                  </Cell>
                )
              })}
            </div>
          </Section>
          <Section title="Joystick">
            <div className="flex flex-col gap-group">
              <JoystickAxis
                title="Left and right"
                directions={['Left', 'Right']}
                axis={program.joystick.x}
                warnings={warnings}
                onChange={(x) => change({ joystick: { ...program.joystick, x } })}
              />
              <JoystickAxis
                title="Up and down"
                directions={['Down', 'Up']}
                axis={program.joystick.y}
                warnings={warnings}
                onChange={(y) => change({ joystick: { ...program.joystick, y } })}
              />
            </div>
          </Section>
        </div>
        <Section title="Arpeggiator">
          <div className="grid grid-cols-2 gap-x-grid gap-y-group sm:grid-cols-3">
            <SwitchField
              group="Arpeggiator"
              label="Arpeggiator"
              value={arp.on}
              onChange={(on) => changeArp({ on })}
            />
            <SwitchField
              group="Arpeggiator"
              label="Latch"
              value={arp.latch}
              onChange={(latch) => changeArp({ latch })}
            />
            <SelectField
              group="Arpeggiator"
              label="Mode"
              value={arp.mode}
              options={ARPEGGIATOR_MODES}
              onChange={(mode) => changeArp({ mode })}
            />
            <SelectField
              group="Arpeggiator"
              label="Octaves"
              value={arp.octaves}
              options={range(LIMITS.octaves)}
              onChange={(octaves) => changeArp({ octaves })}
            />
            <SelectField
              group="Arpeggiator"
              label="Time division"
              value={arp.division}
              options={DIVISIONS}
              onChange={(division) => changeArp({ division })}
            />
            <SelectField
              group="Arpeggiator"
              label="Swing"
              value={arp.swing}
              options={SWINGS}
              onChange={(swing) => changeArp({ swing })}
            />
            <SelectField
              group="Arpeggiator"
              label="Clock"
              value={arp.clock}
              options={CLOCKS}
              onChange={(clock) => changeArp({ clock })}
            />
            <NumberField
              group="Arpeggiator"
              label="Tempo"
              value={arp.tempo}
              limits={LIMITS.tempo}
              onChange={(tempo) => changeArp({ tempo })}
            />
            <SelectField
              group="Arpeggiator"
              label="Tempo taps"
              value={arp.taps}
              options={range(LIMITS.taps)}
              onChange={(taps) => changeArp({ taps })}
            />
          </div>
        </Section>
        <Section title="Keys and channels">
          <div className="grid grid-cols-2 gap-x-grid gap-y-group sm:grid-cols-3">
            <SelectField
              group="Keys"
              label="Octave"
              value={program.octave}
              options={range(LIMITS.octave)}
              onChange={(octave) => change({ octave })}
            />
            <SelectField
              group="Keys"
              label="Transpose"
              value={program.transpose}
              options={range(LIMITS.transpose)}
              onChange={(transpose) => change({ transpose })}
            />
            <SelectField
              group="Channel"
              label="Pads channel"
              value={program.padChannel}
              options={range(LIMITS.channel)}
              onChange={(padChannel) => change({ padChannel })}
            />
            <SelectField
              group="Channel"
              label="Keys and knobs channel"
              value={program.keyChannel}
              options={range(LIMITS.channel)}
              onChange={(keyChannel) => change({ keyChannel })}
            />
          </div>
        </Section>
      </div>
    </div>
  )
}
