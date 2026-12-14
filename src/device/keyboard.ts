import {
  type Program,
  REPLY,
  SLOTS,
  type Slot,
  decodeProgram,
  encodeProgram,
  isProgramMessage,
  sameProgram,
} from './program'

const NAME = /mpk ?mini ?(mk ?(ii|2)|2)\b/i
const IN_USE = 0
const ANSWER_MS = 1500

export type Keyboard = {
  id: string
  name: string
  read: (slot: Slot) => Promise<Program>
  slotInUse: () => Promise<Slot | undefined>
  write: (slot: Slot, program: Program, options: { inUse: boolean }) => Promise<void>
}

export function findKeyboard(access: MIDIAccess): Keyboard | undefined {
  const isKeyboard = (port: MIDIPort) => port.state === 'connected' && NAME.test(port.name ?? '')
  const input = [...access.inputs.values()].find(isKeyboard)
  const output = [...access.outputs.values()].find(isKeyboard)
  if (!input || !output) return undefined

  const read = async (slot: Slot | typeof IN_USE) => {
    await input.open()
    return new Promise<Program>((resolve, reject) => {
      const finish = (settle: () => void) => {
        clearTimeout(timer)
        input.removeEventListener('midimessage', receive)
        settle()
      }
      const receive = ({ data }: MIDIMessageEvent) => {
        if (!data || !isProgramMessage(data) || data[4] !== REPLY || data[7] !== slot) return
        finish(() => {
          try {
            resolve(decodeProgram(data))
          } catch (problem) {
            reject(problem)
          }
        })
      }
      const timer = setTimeout(
        () => finish(() => reject(new Error('The keyboard did not answer.'))),
        ANSWER_MS,
      )
      input.addEventListener('midimessage', receive)
      output.send([0xf0, 0x47, 0x00, 0x26, 0x66, 0x00, 0x01, slot, 0xf7])
    })
  }

  const store = async (slot: Slot | typeof IN_USE, program: Program) => {
    output.send(encodeProgram(program, slot))
    if (!sameProgram(await read(slot), program)) {
      throw new Error(
        slot === IN_USE
          ? 'The program is stored, but the keyboard did not start to use it.'
          : `The keyboard did not store program ${slot}.`,
      )
    }
  }

  return {
    id: input.id,
    name: input.name ?? 'MPK mini Mk II',
    read,
    async slotInUse() {
      const running = await read(IN_USE)
      const same: Slot[] = []
      for (const slot of SLOTS) if (sameProgram(await read(slot), running)) same.push(slot)
      return same.length === 1 ? same[0] : undefined
    },
    async write(slot, program, { inUse }) {
      await store(slot, program)
      if (inUse) await store(IN_USE, program)
    },
  }
}
