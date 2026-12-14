# MPK mini Mk II program format

All numbers are hexadecimal unless a range is given. The manufacturer byte is `47` (Akai) and the model byte is `26`.

## Messages

| Purpose | Bytes |
|---|---|
| Ask for a program | `F0 47 00 26 66 00 01 <program> F7` |
| Reply with a program | `F0 47 00 26 67 00 6D <program> <108 bytes> F7` |
| Write a program | `F0 47 00 26 64 00 6D <program> <108 bytes> F7` |

`<program>` is 1 to 4 for the stored programs and 0 for the program in use (RAM). A `.mk2` file of Akai's editor is exactly one write message: 117 bytes.

## The program

Offsets count from the `F0` byte and are decimal.

| Offset | Value |
|---|---|
| 7 | Program, 0 to 4 |
| 8 | Pads channel, 0 to 15 |
| 9 | Channel of the keys, knobs and joystick, 0 to 15 |
| 10 | Octave, 0 to 8 (4 is octave 0) |
| 11 | Arpeggiator, 0 off, 1 on |
| 12 | Mode: 0 up, 1 down, 2 exclusive, 3 inclusive, 4 order, 5 random |
| 13 | Time division: 1/4, 1/4T, 1/8, 1/8T, 1/16, 1/16T, 1/32, 1/32T |
| 14 | Clock, 0 internal, 1 external |
| 15 | Latch, 0 off, 1 on |
| 16 | Swing: 50, 55, 57, 59, 61, 64 % |
| 17 | Tempo taps, 2 to 4 |
| 18, 19 | Tempo, 30 to 240: `byte 18 × 128 + byte 19` |
| 20 | Arpeggiator octaves, 0 to 3 (1 to 4 octaves) |
| 21 | Joystick left and right: 0 pitch bend, 1 one CC, 2 two CCs |
| 22, 23 | CC for left (or for both directions), CC for right |
| 24 | Joystick up and down: 0 pitch bend, 1 one CC, 2 two CCs |
| 25, 26 | CC for **down** (or for both directions), CC for **up** |
| 27 to 90 | 16 pads, A1 to A8 then B1 to B8, 4 bytes each: note, program change, CC, 0 momentary or 1 toggle |
| 91 to 114 | 8 knobs, 3 bytes each: CC, lowest value, highest value |
| 115 | Transpose, 0 to 24 (12 is no transpose) |
| 116 | `F7` |

## How this was checked

- The replies for programs 0 to 4 come from one real keyboard. Decoding and encoding returns the same bytes.
- `test-programs/every-field-different.mk2` has another value in each field. Akai's MPKMini Mk2 Editor 1.0.5 opened it, and the test expects the values that Akai's editor showed. Every value of the option lists was checked in the same way.
- The write message has the same bytes as Akai's `.mk2` files. On one real keyboard, a write to program 1 and to program 0 changed the CC of knob 1, and all other bytes of programs 0 to 4 stayed the same.
