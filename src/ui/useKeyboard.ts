import { useCallback, useEffect, useRef, useState } from 'react'
import { type Keyboard, findKeyboard } from '../device/keyboard'

export type Connection = 'unsupported' | 'idle' | 'missing' | 'connected'

export function useKeyboard() {
  const access = useRef<MIDIAccess>(undefined)
  const [keyboard, setKeyboard] = useState<Keyboard>()
  const [connection, setConnection] = useState<Connection>(
    'requestMIDIAccess' in navigator ? 'idle' : 'unsupported',
  )
  const [problem, setProblem] = useState<string>()

  const refresh = useCallback(() => {
    if (!access.current) return
    const found = findKeyboard(access.current)
    setKeyboard((current) => (current && current.id === found?.id ? current : found))
    setConnection(found ? 'connected' : 'missing')
  }, [])

  const connect = useCallback(async () => {
    setProblem(undefined)
    try {
      access.current?.removeEventListener('statechange', refresh)
      access.current = await navigator.requestMIDIAccess({ sysex: true })
      access.current.addEventListener('statechange', refresh)
      refresh()
    } catch (error) {
      setProblem(`The browser refused access to MIDI devices: ${(error as Error).message}`)
    }
  }, [refresh])

  useEffect(() => {
    if (!('requestMIDIAccess' in navigator)) return
    const midi = { name: 'midi', sysex: true } as unknown as PermissionDescriptor
    navigator.permissions.query(midi).then(
      ({ state }) => {
        if (state === 'granted') connect()
      },
      (error) => console.info('The connect button stays: no MIDI permission state.', error),
    )
    return () => access.current?.removeEventListener('statechange', refresh)
  }, [connect, refresh])

  return { keyboard, connection, problem, connect }
}
