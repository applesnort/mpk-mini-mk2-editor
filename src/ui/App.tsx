import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { Keyboard } from '../device/keyboard'
import { SLOTS, type Slot, decodeProgram, encodeProgram } from '../device/program'
import { ProgramEditor } from './ProgramEditor'
import { VersionsDialog } from './VersionsDialog'
import { type Editor, changedSlots, editorReducer, problemIn } from './editor'
import { type Connection, useKeyboard } from './useKeyboard'
import { keepVersion } from './versions'

const SOURCE = 'https://github.com/applesnort/mpk-mini-mk2-editor'
const listed = new Intl.ListFormat('en')

const readAll = async (keyboard: Keyboard) => ({
  1: await keyboard.read(1),
  2: await keyboard.read(2),
  3: await keyboard.read(3),
  4: await keyboard.read(4),
})

function ConnectScreen({
  connection,
  problem,
  onConnect,
}: { connection: Connection; problem?: string; onConnect: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-group px-6">
      <h1 className="text-xl font-semibold">MPK mini Mk II Editor</h1>
      {connection === 'unsupported' && (
        <p>This browser cannot reach MIDI devices. Open this page in Chrome or Edge.</p>
      )}
      {connection === 'missing' && <output>Plug in the MPK mini Mk II.</output>}
      {connection === 'connected' && !problem && <output>Reading the four programs…</output>}
      {problem && <p role="alert">{problem}</p>}
      {(connection === 'idle' || problem) && (
        <button type="button" className="button button-primary self-start" onClick={onConnect}>
          Connect keyboard
        </button>
      )}
      <a className="self-start text-muted underline hover:text-ink" href={SOURCE}>
        Source code
      </a>
    </main>
  )
}

export function App() {
  const { keyboard, connection, problem: accessProblem, connect } = useKeyboard()
  const [editor, dispatch] = useReducer(editorReducer, undefined)
  const [slot, setSlot] = useState<Slot>(1)
  const [problem, setProblem] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [writing, setWriting] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const file = useRef<HTMLInputElement>(null)
  const writeButton = useRef<HTMLButtonElement>(null)
  const lastTask = useRef<Promise<unknown>>(Promise.resolve())

  const inTurn = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const result = lastTask.current.then(task)
    lastTask.current = result.catch(() => undefined)
    return result
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt reads the keyboard again
  useEffect(() => {
    if (!keyboard) return
    let current = true
    setProblem(undefined)
    inTurn(() => readAll(keyboard)).then(
      (programs) => current && dispatch({ type: 'read', programs }),
      (error: Error) => current && setProblem(error.message),
    )
    return () => {
      current = false
    }
  }, [keyboard, attempt])

  const changed = changedSlots(editor)
  const isChanged = changed.length > 0
  const invalid = changed.find((each) => editor && problemIn(editor.drafts[each]))

  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (isChanged || document.querySelector('[data-typing="true"]')) event.preventDefault()
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [isChanged])

  useEffect(() => {
    const save = (event: KeyboardEvent) => {
      if (event.key !== 's' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      setTimeout(() => writeButton.current?.click())
    }
    window.addEventListener('keydown', save)
    return () => window.removeEventListener('keydown', save)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined), 8000)
    return () => clearTimeout(timer)
  }, [notice])

  if (!editor) {
    return (
      <ConnectScreen
        connection={connection}
        problem={accessProblem ?? problem}
        onConnect={() => {
          setAttempt(attempt + 1)
          connect()
        }}
      />
    )
  }

  const program = editor.drafts[slot]
  const programProblem = problemIn(program)

  const write = async (keyboard: Keyboard, editor: Editor) => {
    setWriting(true)
    setProblem(undefined)
    setNotice(undefined)
    try {
      const notInUse = await inTurn(async () => {
        const active = await keyboard.slotInUse()
        for (const each of changed) {
          keepVersion(localStorage, each, await keyboard.read(each), new Date())
          await keyboard.write(each, editor.drafts[each], { inUse: each === active })
          dispatch({ type: 'written', slot: each, program: editor.drafts[each] })
        }
        return changed.filter((each) => each !== active)
      })
      setNotice(
        notInUse.length === 0
          ? 'Stored on the keyboard.'
          : `Stored. To use it, hold PROG SELECT and press pad ${listed.format(notInUse.map(String))}.`,
      )
    } catch (error) {
      setProblem((error as Error).message)
    } finally {
      setWriting(false)
    }
  }

  const saveFile = () => {
    const url = URL.createObjectURL(new Blob([new Uint8Array(encodeProgram(program, slot))]))
    const link = document.createElement('a')
    link.href = url
    link.download = `mpk-mini-program-${slot}.mk2`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const openFile = async (chosen: File) => {
    setProblem(undefined)
    try {
      const opened = decodeProgram(new Uint8Array(await chosen.arrayBuffer()))
      dispatch({ type: 'edit', slot, program: opened })
    } catch (error) {
      setProblem(`${chosen.name}: ${(error as Error).message}`)
    }
  }

  const barText = writing
    ? 'Writing to the keyboard…'
    : (problem ??
      (invalid && `Program ${invalid}: ${problemIn(editor.drafts[invalid])}`) ??
      `${changed.length > 1 ? 'Programs' : 'Program'} ${listed.format(changed.map(String))} changed`)

  return (
    <>
      <main className="mx-auto flex max-w-[84rem] flex-col gap-title-content px-4 pt-8 pb-36 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-grid">
          <h1 className="text-xl font-semibold">MPK mini Mk II Editor</h1>
          <output className="flex items-center gap-2 text-muted">
            <span
              className={`size-2 rounded-full ${connection === 'connected' ? 'bg-good' : 'bg-danger'}`}
            />
            {connection === 'connected' ? 'Keyboard connected' : 'Keyboard not connected'}
          </output>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-grid">
          <nav
            aria-label="Programs"
            className="grid w-full grid-cols-4 rounded-md border border-line p-0.5 sm:w-auto"
          >
            {SLOTS.map((each) => (
              <button
                key={each}
                type="button"
                aria-current={slot === each ? 'page' : undefined}
                className="min-h-10 rounded px-2 text-muted hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-canvas sm:px-5"
                onClick={() => setSlot(each)}
              >
                <span className="max-sm:sr-only">Program </span>
                {each}
                {changed.includes(each) && <span className="sr-only"> changed</span>}
                {changed.includes(each) && <span aria-hidden="true"> •</span>}
              </button>
            ))}
          </nav>
          <div className="flex flex-wrap gap-field">
            <button type="button" className="button" onClick={() => setShowVersions(true)}>
              Earlier versions
            </button>
            <button type="button" className="button" onClick={() => file.current?.click()}>
              Open file
            </button>
            <button
              type="button"
              className="button"
              disabled={programProblem !== undefined}
              onClick={saveFile}
            >
              Save file
            </button>
            <input
              ref={file}
              type="file"
              accept=".mk2,.syx"
              aria-label="Program file"
              className="hidden"
              onChange={(event) => {
                const chosen = event.target.files?.[0]
                event.target.value = ''
                if (chosen) openFile(chosen)
              }}
            />
          </div>
        </div>
        <ProgramEditor
          key={slot}
          program={program}
          onChange={(next) => dispatch({ type: 'edit', slot, program: next })}
        />
        <footer className="text-muted">
          <a className="underline hover:text-ink" href={SOURCE}>
            Source code
          </a>
        </footer>
      </main>
      {(isChanged || problem || notice) && (
        <div className="fixed inset-x-4 bottom-4 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-field rounded-lg border border-line-strong bg-raised p-3 pl-4 shadow-xl">
          <p role={problem ? 'alert' : 'status'}>
            {isChanged || problem || writing ? barText : notice}
          </p>
          {isChanged ? (
            <div className="ml-auto flex gap-field">
              <button
                type="button"
                className="button"
                disabled={writing}
                onClick={() => {
                  setProblem(undefined)
                  dispatch({ type: 'discard' })
                }}
              >
                Discard
              </button>
              <button
                ref={writeButton}
                type="button"
                className="button button-primary"
                disabled={writing || !keyboard || invalid !== undefined}
                onClick={() => keyboard && write(keyboard, editor)}
              >
                Write to keyboard
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button ml-auto"
              onClick={() => {
                setProblem(undefined)
                setNotice(undefined)
              }}
            >
              Close
            </button>
          )}
        </div>
      )}
      {showVersions && (
        <VersionsDialog
          slot={slot}
          onLoad={(earlier) => dispatch({ type: 'edit', slot, program: earlier })}
          onClose={() => setShowVersions(false)}
        />
      )}
    </>
  )
}
