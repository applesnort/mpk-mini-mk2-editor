import type { Axis, Program } from './program'

export type Conflict = { channel: number; cc: number; controls: string[] }

type Sender = { control: string; part: string; channel: number; cc: number }

export const padName = (index: number) => `Pad ${index < 8 ? 'A' : 'B'}${(index % 8) + 1}`

function axisSenders(axis: Axis, low: string, high: string, channel: number): Sender[] {
  if (axis.mode === 'Pitch bend') return []
  return [low, high].map((direction, i) => ({
    control: 'joystick',
    part: `Joystick ${direction}`,
    channel,
    cc: axis.mode === 'One CC' || i === 0 ? axis.low : axis.high,
  }))
}

export function findConflicts(program: Program): Conflict[] {
  const { keyChannel, padChannel, joystick, knobs, pads } = program
  const senders: Sender[] = [
    ...knobs.map(({ cc }, i) => ({
      control: `K${i + 1}`,
      part: `K${i + 1}`,
      channel: keyChannel,
      cc,
    })),
    ...axisSenders(joystick.x, 'left', 'right', keyChannel),
    ...axisSenders(joystick.y, 'down', 'up', keyChannel).reverse(),
    ...pads.map(({ cc }, i) => ({
      control: padName(i),
      part: padName(i),
      channel: padChannel,
      cc,
    })),
  ]
  return Object.values(Object.groupBy(senders, ({ channel, cc }) => `${channel}/${cc}`))
    .filter((group) => group && new Set(group.map(({ control }) => control)).size > 1)
    .map((group = []) => ({
      channel: group[0]?.channel ?? 0,
      cc: group[0]?.cc ?? 0,
      controls: group.map(({ part }) => part),
    }))
}
