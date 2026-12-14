import { fakeMidi } from '../src/test/fakeMidi'

const { access, memory, reconnect } = fakeMidi({ answerMs: (slot) => (slot === 4 ? 800 : 20) })
Object.assign(window, { keyboardMemory: memory, reconnectKeyboard: reconnect })
Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access })
await import('../src/main')
