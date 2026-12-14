import { expect, it } from 'vitest'
import { FACTORY_PROGRAMS } from '../device/factory'
import { decodeProgram } from '../device/program'
import { keepVersion, listVersions } from './versions'

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const items = new Map<string, string>()
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => void items.set(k, v) }
}
const program = decodeProgram(FACTORY_PROGRAMS[3])

it('returns the versions of one program, newest first', () => {
  const storage = memoryStorage()
  const newer = { ...program, octave: 3 }
  keepVersion(storage, 3, program, new Date('2026-01-01T10:00:00Z'))
  keepVersion(storage, 3, newer, new Date('2026-01-01T11:00:00Z'))
  keepVersion(storage, 1, program, new Date('2026-01-01T12:00:00Z'))
  expect(listVersions(storage, 3)).toEqual([
    { slot: 3, program: newer, savedAt: new Date('2026-01-01T11:00:00Z') },
    { slot: 3, program, savedAt: new Date('2026-01-01T10:00:00Z') },
  ])
})

it('lets a full browser storage stop the write', () => {
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota')
    },
  }
  expect(() => keepVersion(full, 1, program, new Date())).toThrow('quota')
})
