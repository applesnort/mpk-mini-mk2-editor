# mpk-mini-mk2-editor

A static page that edits the programs of the Akai MPK mini Mk II through Web MIDI. React 19, TypeScript strict, Tailwind v4, Vite. Deployed to GitHub Pages from `main` by `.github/workflows/ci.yml`.

- `src/device/`: no React. `program.ts` decodes and encodes the 117 bytes (`docs/protocol.md`), `keyboard.ts` reads and writes over MIDI and reads each write back, `conflicts.ts` finds controls with the same CC and channel.
- `src/ui/`: the page. `editor.ts` holds the stored programs and the drafts. A draft can hold an invalid number; `problemIn` names it and blocks the write.
- `src/test/fakeMidi.ts`: the simulated keyboard for the unit tests and for `e2e/fake-keyboard.html`.

## Rules

- Never write to a real keyboard in a test or without the owner's yes. Reading is safe.
- A write to program 1–4 also goes to program 0 (the one in use) only when `slotInUse` finds exactly one stored program equal to it. Find it once, before the first write. The keyboard does not tell which program is selected.
- Reads and writes run one after the other (`inTurn` in `App.tsx`); two requests at once can take each other's reply.
- Do not copy code from the other editors: one is GPL, one has no licence.
- Spacing between components uses the named roles in `src/styles.css`.
- Port 3847 for `pnpm dev`, 3852 for the browser tests.
- Markdown: one line per paragraph, no hard wraps.
