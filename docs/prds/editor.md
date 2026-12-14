# PRD: MPK mini Mk II Editor

Status: In Progress

## Problem

Akai's editor for the MPK mini Mk II is from 2014. On macOS 26 it opens, but it shows `<error>` for every MIDI device, so it cannot reach the keyboard. Without an editor, K1 and the joystick both send CC 1 in factory program 1, and no program can tell them apart.

## Goal

Anyone with an MPK mini Mk II can read, change and write its four programs, with nothing to install, and can change the source code.

## Scope

- One static page that uses Web MIDI. No server, no account, no tracking.
- All settings of the program format, `.mk2` files, a warning for controls that share a number, and the earlier version of each program before each write.

## Not in scope

Other Akai models, program names, MIDI monitoring, and drafts that survive a page reload.

## Done when

A program is read, changed, written and read back on a real keyboard from the public page.
