import { type Program, SLOTS, type Slot, encodeProgram } from '../device/program'

export type Programs = Record<Slot, Program>
export type Editor = { stored: Programs; drafts: Programs }
export type EditorAction =
  | { type: 'read'; programs: Programs }
  | { type: 'edit' | 'written'; slot: Slot; program: Program }
  | { type: 'discard' }

const isChanged = (editor: Editor, slot: Slot) =>
  JSON.stringify(editor.stored[slot]) !== JSON.stringify(editor.drafts[slot])

export const changedSlots = (editor: Editor | undefined): Slot[] =>
  editor ? SLOTS.filter((slot) => isChanged(editor, slot)) : []

export function problemIn(program: Program): string | undefined {
  try {
    encodeProgram(program, 1)
  } catch (problem) {
    return (problem as Error).message
  }
}

export function editorReducer(
  editor: Editor | undefined,
  action: EditorAction,
): Editor | undefined {
  if (action.type === 'read') {
    const drafts = { ...action.programs }
    for (const slot of changedSlots(editor)) if (editor) drafts[slot] = editor.drafts[slot]
    return { stored: action.programs, drafts }
  }
  if (!editor) return editor
  if (action.type === 'discard') return { ...editor, drafts: editor.stored }
  const part = action.type === 'edit' ? 'drafts' : 'stored'
  return { ...editor, [part]: { ...editor[part], [action.slot]: action.program } }
}
