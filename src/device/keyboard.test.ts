import { describe, expect, it } from 'vitest'
import { fakeMidi } from '../test/fakeMidi'
import { FACTORY_PROGRAMS } from './factory'
import { findKeyboard } from './keyboard'
import { type Program, decodeProgram, encodeProgram } from './program'

const open = (options?: Parameters<typeof fakeMidi>[0]) => {
  const midi = fakeMidi(options)
  const keyboard = findKeyboard(midi.access)
  if (!keyboard) throw new Error('no keyboard')
  return { ...midi, keyboard }
}
const factory = decodeProgram(FACTORY_PROGRAMS[1])
const changed: Program = { ...factory, knobs: factory.knobs.with(0, { cc: 9, min: 0, max: 127 }) }

describe('the keyboard', () => {
  it('is found between other MIDI devices, and only when it is connected', () => {
    expect(open().keyboard.name).toBe('MPK Mini Mk II')
    expect(findKeyboard(fakeMidi({ connected: false }).access)).toBeUndefined()
  })

  it.each([1, 2, 3, 4] as const)('reads program %i', async (slot) => {
    expect(await open().keyboard.read(slot)).toEqual(decodeProgram(FACTORY_PROGRAMS[slot]))
  })

  it('answers two reads that start together with the right programs', async () => {
    const { keyboard } = open()
    const [two, three] = await Promise.all([keyboard.read(2), keyboard.read(3)])
    expect(two).toEqual(decodeProgram(FACTORY_PROGRAMS[2]))
    expect(three).toEqual(decodeProgram(FACTORY_PROGRAMS[3]))
  })

  it('reports a keyboard that does not answer', async () => {
    await expect(open({ silent: true }).keyboard.read(1)).rejects.toThrow(/did not answer/)
  })

  it('writes one program, leaves the others, and reads it back', async () => {
    const { keyboard, memory } = open()
    await keyboard.write(3, changed, { inUse: false })
    expect(memory[3]).toEqual(encodeProgram(changed, 3))
    expect(memory[1]).toEqual(FACTORY_PROGRAMS[1])
  })

  it('reports a program that is not stored', async () => {
    await expect(
      open({ readOnly: true }).keyboard.write(1, changed, { inUse: false }),
    ).rejects.toThrow(/did not store program 1/)
  })

  it('applies the change at once when the written program is the one in use', async () => {
    const { keyboard, memory } = open({ inUse: 1 })
    await keyboard.write(1, changed, { inUse: true })
    expect(decodeProgram(memory[1])).toEqual(changed)
    expect(decodeProgram(memory[0])).toEqual(changed)
  })

  it('leaves the program in use alone when another one is written', async () => {
    const { keyboard, memory } = open({ inUse: 2 })
    await keyboard.write(1, changed, { inUse: false })
    expect(decodeProgram(memory[0])).toEqual(decodeProgram(FACTORY_PROGRAMS[2]))
  })

  it('finds the program in use', async () => {
    expect(await open({ inUse: 3 }).keyboard.slotInUse()).toBe(3)
  })

  it('does not guess the program in use when two programs are the same', async () => {
    const { keyboard, memory } = open({ inUse: 1 })
    memory[2] = memory[1].with(7, 2)
    expect(await keyboard.slotInUse()).toBeUndefined()
  })
})
