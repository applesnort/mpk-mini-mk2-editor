export const SLOTS = [1, 2, 3, 4] as const
export type Slot = (typeof SLOTS)[number]

export const ARPEGGIATOR_MODES = [
  'Up',
  'Down',
  'Exclusive',
  'Inclusive',
  'Order',
  'Random',
] as const
export const DIVISIONS = ['1/4', '1/4T', '1/8', '1/8T', '1/16', '1/16T', '1/32', '1/32T'] as const
export const CLOCKS = ['Internal', 'External'] as const
export const SWINGS = ['50%', '55%', '57%', '59%', '61%', '64%'] as const
export const AXIS_MODES = ['Pitch bend', 'One CC', 'Two CCs'] as const

export type Axis = { mode: (typeof AXIS_MODES)[number]; low: number; high: number }
export type Pad = { note: number; programChange: number; cc: number; toggle: boolean }
export type KnobSettings = { cc: number; min: number; max: number }
export type Program = {
  padChannel: number
  keyChannel: number
  octave: number
  transpose: number
  arpeggiator: {
    on: boolean
    mode: (typeof ARPEGGIATOR_MODES)[number]
    division: (typeof DIVISIONS)[number]
    clock: (typeof CLOCKS)[number]
    latch: boolean
    swing: (typeof SWINGS)[number]
    taps: number
    tempo: number
    octaves: number
  }
  joystick: { x: Axis; y: Axis }
  pads: Pad[]
  knobs: KnobSettings[]
}

export const LIMITS = {
  data: [0, 127],
  channel: [1, 16],
  octave: [-4, 4],
  transpose: [-12, 12],
  taps: [2, 4],
  tempo: [30, 240],
  octaves: [1, 4],
} as const

const DEVICE = [0xf0, 0x47, 0x00, 0x26]
const PAYLOAD_LENGTH = [0x00, 0x6d]
const END = 0xf7
export const PROGRAM_BYTES = 117
export const WRITE = 0x64
export const REPLY = 0x67

const inLimits = (name: string, value: number, [low, high]: readonly [number, number]) => {
  if (Number.isNaN(value)) throw new Error(`The ${name} is empty.`)
  if (!Number.isInteger(value) || value < low || value > high) {
    throw new Error(`The ${name} is ${value}, but the keyboard has ${low} to ${high}.`)
  }
  return value
}

const optionAt = <T>(name: string, options: readonly T[], index: number): T => {
  const option = options[index]
  if (option === undefined) throw new Error(`The ${name} has an unknown value: ${index}.`)
  return option
}

export function isProgramMessage(bytes: Uint8Array): boolean {
  return DEVICE.every((byte, i) => bytes[i] === byte) && (bytes[4] === WRITE || bytes[4] === REPLY)
}

export function decodeProgram(bytes: Uint8Array): Program {
  if (!isProgramMessage(bytes)) throw new Error('This is not a program for the MPK mini Mk II.')
  if (bytes.length !== PROGRAM_BYTES || bytes[PROGRAM_BYTES - 1] !== END) {
    throw new Error(`A program has ${PROGRAM_BYTES} bytes, but this one has ${bytes.length}.`)
  }
  let at = 8
  const next = () => bytes[at++] as number
  const value = (name: string, limits: readonly [number, number], offset = 0) =>
    inLimits(name, next() + offset, limits)
  const data = (name: string) => value(name, LIMITS.data)
  const option = <T>(name: string, options: readonly T[]) => optionAt(name, options, next())
  const flag = (name: string) => option(name, [false, true])

  const padChannel = value('pad channel', LIMITS.channel, 1)
  const keyChannel = value('key channel', LIMITS.channel, 1)
  const octave = value('octave', LIMITS.octave, -4)
  const arpeggiator = {
    on: flag('arpeggiator switch'),
    mode: option('arpeggiator mode', ARPEGGIATOR_MODES),
    division: option('time division', DIVISIONS),
    clock: option('clock', CLOCKS),
    latch: flag('latch'),
    swing: option('swing', SWINGS),
    taps: value('tempo taps', LIMITS.taps),
    tempo: inLimits('tempo', next() * 128 + next(), LIMITS.tempo),
    octaves: value('arpeggiator octaves', LIMITS.octaves, 1),
  }
  const axis = (name: string): Axis => ({
    mode: option(`${name} mode`, AXIS_MODES),
    low: data(`${name} CC`),
    high: data(`${name} CC`),
  })
  const joystick = { x: axis('joystick left/right'), y: axis('joystick up/down') }
  const pads = Array.from({ length: 16 }, () => ({
    note: data('pad note'),
    programChange: data('pad program change'),
    cc: data('pad CC'),
    toggle: flag('pad switch'),
  }))
  const knobs = Array.from({ length: 8 }, () => ({
    cc: data('knob CC'),
    min: data('knob minimum'),
    max: data('knob maximum'),
  }))
  const transpose = value('transpose', LIMITS.transpose, -12)
  return { padChannel, keyChannel, octave, transpose, arpeggiator, joystick, pads, knobs }
}

export function encodeProgram(program: Program, slot: Slot | 0): Uint8Array {
  const { arpeggiator: arp, joystick, pads, knobs } = program
  const data = (name: string, value: number) => inLimits(name, value, LIMITS.data)
  const axis = ({ mode, low, high }: Axis) => [
    AXIS_MODES.indexOf(mode),
    data('joystick CC', low),
    data('joystick CC', high),
  ]
  const tempo = inLimits('tempo', arp.tempo, LIMITS.tempo)
  return Uint8Array.from([
    ...DEVICE,
    WRITE,
    ...PAYLOAD_LENGTH,
    slot,
    inLimits('pad channel', program.padChannel, LIMITS.channel) - 1,
    inLimits('key channel', program.keyChannel, LIMITS.channel) - 1,
    inLimits('octave', program.octave, LIMITS.octave) + 4,
    Number(arp.on),
    ARPEGGIATOR_MODES.indexOf(arp.mode),
    DIVISIONS.indexOf(arp.division),
    CLOCKS.indexOf(arp.clock),
    Number(arp.latch),
    SWINGS.indexOf(arp.swing),
    inLimits('tempo taps', arp.taps, LIMITS.taps),
    tempo >> 7,
    tempo & 0x7f,
    inLimits('arpeggiator octaves', arp.octaves, LIMITS.octaves) - 1,
    ...axis(joystick.x),
    ...axis(joystick.y),
    ...pads.flatMap((pad) => [
      data('pad note', pad.note),
      data('pad program change', pad.programChange),
      data('pad CC', pad.cc),
      Number(pad.toggle),
    ]),
    ...knobs.flatMap((knob) => [
      data('knob CC', knob.cc),
      data('knob minimum', knob.min),
      data('knob maximum', knob.max),
    ]),
    inLimits('transpose', program.transpose, LIMITS.transpose) + 12,
    END,
  ])
}

export const sameProgram = (a: Program, b: Program) =>
  encodeProgram(a, 0).every((byte, i) => byte === encodeProgram(b, 0)[i])
