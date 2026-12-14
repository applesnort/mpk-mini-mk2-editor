import { useEffect, useRef } from 'react'
import { FACTORY_PROGRAMS } from '../device/factory'
import { type Program, type Slot, decodeProgram } from '../device/program'
import { listVersions } from './versions'

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function VersionsDialog({
  slot,
  onLoad,
  onClose,
}: { slot: Slot; onLoad: (program: Program) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const rows = [
    ...listVersions(localStorage, slot).map(({ savedAt, program }) => ({
      name: when.format(savedAt),
      key: savedAt.toISOString(),
      program,
    })),
    { name: 'Factory program', key: 'factory', program: decodeProgram(FACTORY_PROGRAMS[slot]) },
  ]
  return (
    <dialog
      ref={dialog}
      aria-labelledby="versions-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-inset text-ink backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-grid">
        <h2 id="versions-title" className="text-base font-semibold">
          Earlier versions of program {slot}
        </h2>
        <ul className="max-h-96 divide-y divide-line overflow-y-auto">
          {rows.map(({ name, key, program }) => (
            <li key={key} className="flex items-center justify-between gap-field py-item">
              {name}
              <button
                type="button"
                className="button"
                aria-label={`Load ${name}`}
                onClick={() => {
                  onLoad(program)
                  dialog.current?.close()
                }}
              >
                Load
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="button self-end" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  )
}
