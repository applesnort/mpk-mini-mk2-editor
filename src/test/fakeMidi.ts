import { FACTORY_PROGRAMS } from '../device/factory'
import type { Slot } from '../device/program'

type Memory = Record<0 | Slot, Uint8Array>

export function fakeMidi({
  connected = true,
  silent = false,
  readOnly = false,
  inUse = 1,
  answerMs = () => 1,
}: {
  connected?: boolean
  silent?: boolean
  readOnly?: boolean
  inUse?: Slot
  answerMs?: (slot: 0 | Slot) => number
} = {}) {
  const memory: Memory = { 0: FACTORY_PROGRAMS[inUse].with(7, 0), ...FACTORY_PROGRAMS }
  const state = connected ? 'connected' : 'disconnected'
  const input = Object.assign(new EventTarget(), {
    id: 'mpk',
    name: 'MPK Mini Mk II',
    state,
    open: async () => {},
  })
  const output = {
    name: 'MPK Mini Mk II',
    state,
    send(message: Iterable<number>) {
      const bytes = Uint8Array.from(message)
      const slot = bytes[7] as 0 | Slot
      if (bytes[4] === 0x64 && !readOnly) memory[slot] = bytes
      if (bytes[4] !== 0x66 || silent) return
      const data = memory[slot].with(4, 0x67)
      setTimeout(
        () => input.dispatchEvent(Object.assign(new Event('midimessage'), { data })),
        answerMs(slot),
      )
    },
  }
  const other = { name: 'IAC Driver Bus 1', state: 'connected' }
  const access = Object.assign(new EventTarget(), {
    inputs: new Map<string, unknown>([
      ['a', other],
      ['b', input],
    ]),
    outputs: new Map<string, unknown>([
      ['a', other],
      ['b', output],
    ]),
  }) as unknown as MIDIAccess
  const reconnect = () => {
    for (const port of [input, output]) port.state = 'disconnected'
    access.dispatchEvent(new Event('statechange'))
    for (const port of [input, output]) port.state = 'connected'
    access.dispatchEvent(new Event('statechange'))
  }
  return { access, memory, reconnect }
}
