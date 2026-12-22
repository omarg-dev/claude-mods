import type { ThemeSound } from 'claude-code'

import type { SoundPrefs, SoundStyle } from '../types'

import { chip, clickNotes, dungeon, placeOf, warm } from './moods'
import type { Gain, Place } from './moods'

// The twin's sound, in four styles to pick from; the last follows Delve. The desktop app plays it once
// its own speaker (session title bar) is on, and only while the app's window is
// in front; whether the twin's panel is open makes no difference.
//
// No style ticks on every tool call: Claude makes dozens a minute.

export const DEFAULT_PREFS: SoundPrefs = { volume: 0.3, isMuted: false, hasAmbience: true, style: 'felt' }

export const STYLES: readonly { id: SoundStyle; name: string; what: string; hasAmbience: boolean }[] = [
  { id: 'felt', name: 'Soft keys', what: 'A warm chord that never stops, with a slow felt piano over it.', hasAmbience: true },
  { id: 'rain', name: 'Rain', what: 'The same notes, over quiet rain.', hasAmbience: true },
  { id: 'arcade', name: '16-bit', what: 'A console left on its title screen: pulsing chords and arpeggios.', hasAmbience: true },
  { id: 'delve', name: 'Dungeon', what: 'Follows your hero: every area of Delve has its own sound, and it changes key each time you go round.', hasAmbience: true },
]

const round = (n: number) => Math.round(n * 1000) / 1000

type Cues = NonNullable<ThemeSound['cues']>

// A felt-damped key: a round tone with the edge filtered off, and a fainter,
// shorter octave above it for the touch of the hammer.
const key = (notes: string[], step: number, release: number, gain: number, g: Gain): NonNullable<Cues['send']>['layers'] => [
  { wave: 'triangle', notes, step, attack: 0.012, release, gain: g(gain), filter: { type: 'lowpass', hz: 900, to: 320 } },
  { wave: 'sine', notes, step, attack: 0.008, release: release * 0.6, gain: g(gain * 0.6) },
]

// A click has to be heard over the ambience at any volume, so it falls off
// more slowly than the rest as the volume goes down.
const press = (g: Gain, gain: number) => round(Math.min(1, gain * Math.sqrt(g(1))))

const felt = (g: Gain): Cues => ({
  send: { layers: key(['D4'], 0, 0.45, 0.26, g), reverb: 0.2 },
  done: { layers: key(['D4', 'A4'], 0.16, 1.1, 0.26, g), reverb: 0.3 },
  ask: { layers: key(['A4', 'B4'], 0.2, 0.9, 0.28, g), reverb: 0.3 },
  error: { layers: key(['F3', 'D3'], 0.2, 0.9, 0.28, g), reverb: 0.2 },
  click: { layers: [{ wave: 'sine', notes: ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'], attack: 0.01, release: 0.8, gain: press(g, 0.24) }], reverb: 0.35 },
})

const arcade = (g: Gain, notes: string[] = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5']): Cues => {
  const chip = (notes: string[], step: number, release: number, gain: number): NonNullable<Cues['send']>['layers'] => [
    { wave: 'square', notes, step, attack: 0.003, release, gain: g(gain), filter: { type: 'lowpass', hz: 1800 } },
    { wave: 'triangle', notes, step, attack: 0.003, release: release * 1.4, gain: g(gain) },
  ]
  return {
    send: { layers: chip(['A4', 'D5'], 0.06, 0.12, 0.2) },
    done: { layers: chip(['D4', 'F#4', 'A4', 'D5'], 0.09, 0.2, 0.2), reverb: 0.12 },
    ask: { layers: chip(['A4', 'E5'], 0.12, 0.2, 0.2) },
    error: { layers: chip(['D4', 'A3', 'F3'], 0.1, 0.18, 0.2) },
    click: { layers: [{ wave: 'triangle', notes, attack: 0.003, release: 0.35, gain: press(g, 0.26) }], reverb: 0.25 },
  }
}

export const styleOf = (prefs: SoundPrefs) => STYLES.find(s => s.id === prefs.style) ?? STYLES[0]!

export function buildSound(prefs: SoundPrefs, place: Place = placeOf(1, false)): ThemeSound | undefined {
  if (prefs.isMuted || prefs.volume <= 0) return undefined
  const v = Math.min(1, prefs.volume)
  const g: Gain = x => round(Math.max(0.001, x * v))
  const style = styleOf(prefs)
  const sound: ThemeSound = { cues: style.id === 'arcade' ? arcade(g) : style.id === 'delve' ? arcade(g, clickNotes(place)) : felt(g) }
  if (style.id === 'felt') sound.ambience = warm(g)
  if (style.id === 'arcade') sound.ambience = chip(g)
  if (style.id === 'delve') sound.ambience = dungeon(place, g)
  if (style.id === 'rain') {
    sound.ambience = {
      layers: [
        { wave: 'pink', drone: true, gain: g(0.045), filter: { type: 'lowpass', hz: 1500, to: 900 } },
        { wave: 'brown', drone: true, gain: g(0.03), filter: { type: 'lowpass', hz: 500 } },
        { wave: 'pink', scatter: 5, attack: 0.002, release: 0.03, gain: g(0.025), filter: { type: 'bandpass', hz: 2200 } },
      ],
      reverb: 0.25,
    }
  }
  return sound
}

export function describe(prefs: SoundPrefs): string {
  if (prefs.isMuted) return 'muted'
  return `${styleOf(prefs).name}, ${Math.round(prefs.volume * 100)}%`
}
