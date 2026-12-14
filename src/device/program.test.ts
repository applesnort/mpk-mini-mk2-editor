import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FACTORY_PROGRAMS } from './factory'
import { type Program, decodeProgram, encodeProgram } from './program'

const odd = new Uint8Array(readFileSync('test-programs/every-field-different.mk2'))

// Akai's MPKMini Mk2 Editor 1.0.5 shows these values for the same file.
const akaiShows: Program = {
  padChannel: 3,
  keyChannel: 5,
  octave: 2,
  transpose: 3,
  arpeggiator: {
    on: true,
    mode: 'Exclusive',
    division: '1/8T',
    clock: 'External',
    latch: true,
    swing: '57%',
    taps: 4,
    tempo: 150,
    octaves: 3,
  },
  joystick: {
    x: { mode: 'Two CCs', low: 21, high: 22 },
    y: { mode: 'Two CCs', low: 31, high: 32 },
  },
  pads: Array.from({ length: 16 }, (_, i) => ({
    note: 40 + i,
    programChange: 60 + i,
    cc: 80 + i,
    toggle: i % 2 === 1,
  })),
  knobs: Array.from({ length: 8 }, (_, i) => ({ cc: 100 + i, min: i, max: 120 - i })),
}

describe('program bytes', () => {
  it('reads every field as Akai’s editor does', () => {
    expect(decodeProgram(odd)).toEqual(akaiShows)
  })

  it('writes the same bytes back, for the slot it is given', () => {
    expect(encodeProgram(akaiShows, 1)).toEqual(odd)
    expect(encodeProgram(akaiShows, 4)[7]).toBe(4)
  })

  it.each([1, 2, 3, 4] as const)('keeps factory program %i unchanged', (slot) => {
    const bytes = FACTORY_PROGRAMS[slot]
    expect(encodeProgram(decodeProgram(bytes), slot)).toEqual(bytes)
  })

  it('accepts the reply of the keyboard, which has another command byte', () => {
    const reply = odd.slice()
    reply[4] = 0x67
    expect(decodeProgram(reply)).toEqual(akaiShows)
  })

  it.each([
    ['a short message', odd.slice(0, 116), /117 bytes.*116/],
    ['another device', odd.with(3, 0x7c), /not a program for the MPK mini Mk II/],
    ['an unknown option', odd.with(12, 6), /arpeggiator mode.*6/],
    ['a channel above 16', odd.with(8, 16), /pad channel.*17/],
  ])('refuses %s', (_, bytes, message) => {
    expect(() => decodeProgram(bytes)).toThrow(message)
  })

  it.each([
    ['knob CC', { ...akaiShows, knobs: akaiShows.knobs.map((k) => ({ ...k, cc: 128 })) }],
    ['tempo', { ...akaiShows, arpeggiator: { ...akaiShows.arpeggiator, tempo: 241 } }],
  ])('never writes a %s that the keyboard does not have', (_, program) => {
    expect(() => encodeProgram(program, 1)).toThrow(/128|241/)
  })
})
