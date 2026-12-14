import type { Program, Slot } from '../device/program'

const KEY = 'mpk-mini-mk2-editor.versions'
const LIMIT = 100

export type Version = { slot: Slot; program: Program; savedAt: Date }
type Store = Pick<Storage, 'getItem' | 'setItem'>

const all = (storage: Store): Version[] =>
  JSON.parse(storage.getItem(KEY) ?? '[]').map((version: Version) => ({
    ...version,
    savedAt: new Date(version.savedAt),
  }))

export const listVersions = (storage: Store, slot: Slot) =>
  all(storage).filter((version) => version.slot === slot)

export function keepVersion(storage: Store, slot: Slot, program: Program, savedAt: Date) {
  const versions = [{ slot, program, savedAt }, ...all(storage)].slice(0, LIMIT)
  storage.setItem(KEY, JSON.stringify(versions))
}
