import { expect, it } from 'vitest'
import { FACTORY_PROGRAMS } from '../device/factory'
import { decodeProgram } from '../device/program'
import { type Programs, changedSlots, editorReducer, problemIn } from './editor'

const programs: Programs = {
  1: decodeProgram(FACTORY_PROGRAMS[1]),
  2: decodeProgram(FACTORY_PROGRAMS[2]),
  3: decodeProgram(FACTORY_PROGRAMS[3]),
  4: decodeProgram(FACTORY_PROGRAMS[4]),
}
const start = editorReducer(undefined, { type: 'read', programs })
const edited = { ...programs[2], octave: -2 }

it('starts without changes', () => {
  expect(changedSlots(start)).toEqual([])
})

it('marks an edited program until it is written', () => {
  const dirty = editorReducer(start, { type: 'edit', slot: 2, program: edited })
  expect(changedSlots(dirty)).toEqual([2])
  const written = editorReducer(dirty, { type: 'written', slot: 2, program: edited })
  expect(changedSlots(written)).toEqual([])
  expect(written?.drafts[2]).toEqual(edited)
})

it('keeps an edit that was made during the write', () => {
  const dirty = editorReducer(start, { type: 'edit', slot: 2, program: edited })
  const newer = editorReducer(dirty, {
    type: 'edit',
    slot: 2,
    program: { ...edited, octave: 3 },
  })
  const written = editorReducer(newer, { type: 'written', slot: 2, program: edited })
  expect(written?.drafts[2].octave).toBe(3)
  expect(changedSlots(written)).toEqual([2])
})

it('discards every change', () => {
  const dirty = editorReducer(start, { type: 'edit', slot: 2, program: edited })
  expect(editorReducer(dirty, { type: 'discard' })).toEqual(start)
})

it('keeps unwritten changes when the keyboard is connected again', () => {
  const dirty = editorReducer(start, { type: 'edit', slot: 2, program: edited })
  const again = editorReducer(dirty, { type: 'read', programs })
  expect(again?.drafts[2]).toEqual(edited)
  expect(changedSlots(again)).toEqual([2])
})

it.each([
  [Number.NaN, 'The tempo is empty.'],
  [500, 'The tempo is 500, but the keyboard has 30 to 240.'],
])('names the problem in a program with tempo %s', (tempo, message) => {
  const { arpeggiator } = programs[1]
  expect(problemIn({ ...programs[1], arpeggiator: { ...arpeggiator, tempo } })).toBe(message)
  expect(problemIn(programs[1])).toBeUndefined()
})
