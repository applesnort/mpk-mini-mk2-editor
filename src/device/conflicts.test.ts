import { expect, it } from 'vitest'
import { findConflicts } from './conflicts'
import { FACTORY_PROGRAMS } from './factory'
import { decodeProgram } from './program'

const factory = decodeProgram(FACTORY_PROGRAMS[1])

it('finds that K1 and the joystick send the same message in factory program 1', () => {
  expect(findConflicts(factory)).toEqual([
    { channel: 1, cc: 1, controls: ['K1', 'Joystick up', 'Joystick down'] },
  ])
})

it('finds nothing once K1 has its own number', () => {
  const knobs = factory.knobs.with(0, { cc: 9, min: 0, max: 127 })
  expect(findConflicts({ ...factory, knobs })).toEqual([])
})

it('does not call the two directions of the joystick a conflict', () => {
  const joystick = { ...factory.joystick, y: { mode: 'Two CCs' as const, low: 50, high: 50 } }
  expect(findConflicts({ ...factory, joystick })).toEqual([])
})

it('compares pads with knobs only on the same channel', () => {
  const pads = factory.pads.with(0, { note: 44, programChange: 0, cc: 2, toggle: true })
  expect(findConflicts({ ...factory, pads })).toContainEqual({
    channel: 1,
    cc: 2,
    controls: ['K2', 'Pad A1'],
  })
  expect(findConflicts({ ...factory, pads, padChannel: 10 })).toHaveLength(1)
})
