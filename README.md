# MPK mini Mk II Editor

Edit the four programs of the Akai MPK mini Mk II in your browser. There is nothing to install.

**Open it: https://applesnort.github.io/mpk-mini-mk2-editor/**

Akai lists its own Mk II editor as unsupported since macOS 13. This page does the same work through Web MIDI.

![The editor with factory program 1](docs/editor.png)

## Use it

1. Connect the keyboard and open the page in Chrome or Edge on a computer. Safari has no Web MIDI.
2. Click **Connect keyboard** and allow access to MIDI devices.
3. Change the pads, knobs, joystick, keys, channels or arpeggiator.
4. Click **Write to keyboard**.

- **Shared numbers.** The page warns you when two controls send the same message. In factory program 1, K1 and the joystick both send CC 1.
- **Earlier versions.** Before each write, the page reads the program that is on the keyboard and keeps it in your browser. You can also load the factory program.
- **Files.** Open file and Save file use the `.mk2` format of Akai's editor.

The page has no server part. Your programs stay in your browser and on your keyboard.

## Status

Reading and writing are tested on one real MPK mini Mk II with macOS 26: a changed program was written, took effect at once, and the other programs stayed the same. Save the four programs to files before your first write. If something goes wrong, please [open an issue](https://github.com/applesnort/mpk-mini-mk2-editor/issues).

Other models (the first MPK mini, Mk 3, MPK mini Play) use other messages. The page does not connect to them.

## Develop

```bash
pnpm install
pnpm dev            # http://localhost:3847; /e2e/fake-keyboard.html has a simulated keyboard
pnpm test           # program format, conflicts, keyboard messages
pnpm exec playwright install chromium
pnpm test:browser   # the page with the simulated keyboard
pnpm lint
pnpm build
```

The program format is in [docs/protocol.md](docs/protocol.md).

## Credits

[BastiTee/akai-mpkmini-mkii-control](https://github.com/BastiTee/akai-mpkmini-mkii-control) and [mungewell/mpd-utils](https://github.com/mungewell/mpd-utils) documented these messages first. This project shares no code with them.

Not affiliated with Akai Professional or inMusic. Akai and MPK are their trademarks. [MIT licence](LICENSE).
