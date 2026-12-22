import type { ThemeAmbience } from 'claude-code'

// What plays on behind the chat. Every mood is a bed that never stops (drones
// and noise) with a few notes falling over it, so it reads as a place and not
// as a string of beeps.

type Layer = ThemeAmbience['layers'][number]
export type Gain = (x: number) => number

// Where the hero is: one of Delve's ten areas, how many times the whole dungeon
// has been gone through before, and whether a boss stands there.
export type Place = { area: number; depth: number; isBoss: boolean }

export const AREAS = ['Castle dungeon', 'Sewers', 'Green Revolt', 'Al-Zahra temple', 'The Summit', 'Last Siege', 'Night shore', 'Alien planet', 'Crimson works', 'Asteroid field'] as const

export const placeOf = (floor: number, isBoss: boolean): Place => {
  const f = Math.max(1, Math.floor(floor)) - 1
  return { area: Math.floor((f % 100) / 10), depth: Math.floor(f / 100), isBoss }
}

// A deeper visit is played in another key.
const KEYS = [0, 3, -2, 5, -4, 2, -5, 4, -1, 6] as const
export const keyOf = (depth: number) => KEYS[depth % KEYS.length] ?? 0

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']
// A note by its number, 60 being middle C.
const n = (midi: number) => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`

// `level` evens out how loud the areas are beside each other.
type Room = { root: number; level: number; scale: readonly number[]; reverb: number; layers: (t: (...steps: number[]) => string[], g: Gain) => Layer[] }

// `t(0, 7, 12)` is the root, the fifth and the octave of the area's key.
const ROOMS: readonly Room[] = [
  // Castle dungeon: a cold hall, a fire somewhere, a far bell.
  { root: 50, level: 0.18, scale: [0, 3, 5, 7, 10], reverb: 0.5, layers: (t, g) => [
    { wave: 'triangle', drone: true, notes: t(0, 7, 15), gain: g(0.2), filter: { type: 'lowpass', hz: 420, to: 760 }, tremolo: { hz: 0.08, depth: 0.35 } },
    { wave: 'sine', drone: true, notes: t(-12, 0), gain: g(0.16) },
    { wave: 'crackle', drone: true, gain: g(0.1), filter: { type: 'bandpass', hz: 1500 } },
    { wave: 'brown', drone: true, gain: g(0.12), filter: { type: 'bandpass', hz: 320, to: 520 } },
    { wave: 'bell', scatter: 0.09, notes: t(12, 15, 19), attack: 0.01, release: 3, gain: g(0.09) },
  ] },
  // Sewers: running water, a humming pipe, drips.
  { root: 45, level: 0.9, scale: [0, 2, 3, 7, 8], reverb: 0.65, layers: (t, g) => [
    { wave: 'brown', drone: true, gain: g(0.22), filter: { type: 'lowpass', hz: 900, to: 520 } },
    { wave: 'pink', drone: true, gain: g(0.05), filter: { type: 'bandpass', hz: 1400, to: 900 }, tremolo: { hz: 0.4, depth: 0.4 } },
    { wave: 'saw', drone: true, notes: t(0, 7), gain: g(0.11), filter: { type: 'lowpass', hz: 340 }, tremolo: { hz: 0.15, depth: 0.4 } },
    { wave: 'sine', scatter: 1.1, notes: t(36, 39, 43, 48), attack: 0.002, release: 0.12, glide: -7, gain: g(0.13) },
    { wave: 'sine', scatter: 0.3, notes: t(24, 27, 31), attack: 0.002, release: 0.25, glide: -9, gain: g(0.14) },
  ] },
  // Green Revolt: an old organ under the crypt, torches, whispers.
  { root: 48, level: 0.56, scale: [0, 3, 6, 7, 11], reverb: 0.6, layers: (t, g) => [
    { wave: 'square', drone: true, notes: t(0, 7), gain: g(0.09), filter: { type: 'lowpass', hz: 380, to: 620 }, tremolo: { hz: 0.12, depth: 0.45 } },
    { wave: 'triangle', drone: true, notes: t(3, 12, 18), gain: g(0.1), tremolo: { hz: 0.07, depth: 0.7 } },
    { wave: 'crackle', drone: true, gain: g(0.12), filter: { type: 'bandpass', hz: 1700 } },
    { wave: 'pink', drone: true, gain: g(0.06), filter: { type: 'bandpass', hz: 800, to: 1700 }, tremolo: { hz: 0.22, depth: 0.8 } },
    { wave: 'triangle', scatter: 0.18, notes: t(12, 15, 18, 23), attack: 0.01, release: 0.9, glide: -1, gain: g(0.13) },
  ] },
  // Al-Zahra: desert wind over a low string, plucks in a hijaz scale.
  { root: 50, level: 0.45, scale: [0, 1, 4, 5, 7, 8], reverb: 0.35, layers: (t, g) => [
    { wave: 'pink', drone: true, gain: g(0.13), filter: { type: 'bandpass', hz: 480, to: 1100 }, tremolo: { hz: 0.09, depth: 0.6 } },
    { wave: 'saw', drone: true, notes: t(0, 7), gain: g(0.09), filter: { type: 'lowpass', hz: 420, to: 640 } },
    { wave: 'sine', drone: true, notes: t(-12, 0), gain: g(0.12) },
    { wave: 'triangle', scatter: 0.55, notes: t(12, 13, 16, 17, 19, 20, 24), attack: 0.003, release: 0.6, gain: g(0.15) },
    { wave: 'saw', scatter: 0.12, notes: t(0, 5, 7), attack: 0.003, release: 1.1, gain: g(0.1), filter: { type: 'lowpass', hz: 1500, to: 300 } },
  ] },
  // The Summit: wind through a cave mouth, open fifths, a flute far off.
  { root: 55, level: 0.45, scale: [0, 2, 4, 7, 9], reverb: 0.7, layers: (t, g) => [
    { wave: 'pink', drone: true, gain: g(0.14), filter: { type: 'bandpass', hz: 620, to: 1300 }, tremolo: { hz: 0.13, depth: 0.55 } },
    { wave: 'brown', drone: true, gain: g(0.12), filter: { type: 'lowpass', hz: 420 } },
    { wave: 'triangle', drone: true, notes: t(-12, -5, 2), gain: g(0.16), filter: { type: 'lowpass', hz: 620, to: 1000 }, tremolo: { hz: 0.06, depth: 0.5 } },
    { wave: 'sine', scatter: 0.16, notes: t(12, 14, 16, 19), attack: 0.35, release: 1.6, gain: g(0.12) },
  ] },
  // Last Siege: dusk, crickets, a war drum over the hill.
  { root: 45, level: 0.35, scale: [0, 3, 5, 7, 10], reverb: 0.45, layers: (t, g) => [
    { wave: 'triangle', drone: true, notes: t(0, 7, 12, 15), gain: g(0.17), filter: { type: 'lowpass', hz: 520, to: 820 }, tremolo: { hz: 0.07, depth: 0.4 } },
    { wave: 'sine', drone: true, notes: [3950, 4210], gain: g(0.012), tremolo: { hz: 13, depth: 1 } },
    { wave: 'brown', drone: true, gain: g(0.12), filter: { type: 'lowpass', hz: 480 } },
    { wave: 'sine', scatter: 0.4, notes: t(0, 0, -2), attack: 0.004, release: 0.5, glide: -10, gain: g(0.3) },
    { wave: 'saw', scatter: 0.06, notes: t(12, 15, 19), attack: 0.3, release: 1.6, gain: g(0.07), filter: { type: 'lowpass', hz: 900 } },
  ] },
  // Night shore: waves that come and go, warm chords, stars.
  { root: 52, level: 0.35, scale: [0, 2, 3, 7, 10], reverb: 0.55, layers: (t, g) => [
    { wave: 'pink', drone: true, gain: g(0.2), filter: { type: 'lowpass', hz: 420, to: 1500 }, tremolo: { hz: 0.11, depth: 0.85 } },
    { wave: 'brown', drone: true, gain: g(0.12), filter: { type: 'lowpass', hz: 380 } },
    { wave: 'triangle', drone: true, notes: t(0, 7, 10, 14), gain: g(0.15), filter: { type: 'lowpass', hz: 560, to: 900 }, tremolo: { hz: 0.05, depth: 0.4 } },
    { wave: 'bell', scatter: 0.2, notes: t(24, 26, 27, 31), attack: 0.004, release: 2.4, gain: g(0.06) },
  ] },
  // Alien planet: something large breathing, signals sliding past.
  { root: 47, level: 0.35, scale: [0, 2, 6, 7, 11], reverb: 0.6, layers: (t, g) => [
    { wave: 'saw', drone: true, notes: t(0, 6), gain: g(0.11), filter: { type: 'bandpass', hz: 280, to: 1200 }, tremolo: { hz: 0.1, depth: 0.5 } },
    { wave: 'sine', drone: true, notes: t(0, 12, 18), gain: g(0.12), tremolo: { hz: 3.1, depth: 0.35 } },
    { wave: 'white', drone: true, gain: g(0.02), filter: { type: 'bandpass', hz: 2600, to: 1200 } },
    { wave: 'sine', scatter: 0.3, notes: t(12, 18, 23), attack: 0.05, release: 0.9, glide: 11, gain: g(0.1) },
    { wave: 'triangle', scatter: 0.5, notes: t(24, 26, 30), attack: 0.002, release: 0.09, gain: g(0.09) },
  ] },
  // Crimson works: engines that chug, a furnace, metal.
  { root: 43, level: 0.7, scale: [0, 1, 5, 7, 10], reverb: 0.4, layers: (t, g) => [
    { wave: 'square', drone: true, notes: t(0, 7), gain: g(0.12), filter: { type: 'lowpass', hz: 420, to: 620 }, tremolo: { hz: 1.75, depth: 0.75 } },
    { wave: 'brown', drone: true, gain: g(0.2), filter: { type: 'lowpass', hz: 560, to: 320 } },
    { wave: 'crackle', drone: true, gain: g(0.13), filter: { type: 'bandpass', hz: 1900 } },
    { wave: 'pink', scatter: 0.35, attack: 0.02, release: 0.5, gain: g(0.09), filter: { type: 'bandpass', hz: 2400, to: 700 } },
    { wave: 'bell', scatter: 0.22, notes: t(12, 17, 19), attack: 0.002, release: 0.5, gain: g(0.12), filter: { type: 'lowpass', hz: 2200 } },
  ] },
  // Asteroid field: almost nothing, and very wide.
  { root: 45, level: 0.35, scale: [0, 2, 7, 9, 11], reverb: 0.85, layers: (t, g) => [
    { wave: 'sine', drone: true, notes: t(0, 7), gain: g(0.18), tremolo: { hz: 0.06, depth: 0.5 } },
    { wave: 'triangle', drone: true, notes: t(14, 19, 23), gain: g(0.08), filter: { type: 'lowpass', hz: 500, to: 1600 }, tremolo: { hz: 0.09, depth: 0.7 } },
    { wave: 'brown', drone: true, gain: g(0.1), filter: { type: 'lowpass', hz: 300 } },
    { wave: 'bell', scatter: 0.16, notes: t(24, 26, 31, 35), attack: 0.01, release: 3.4, gain: g(0.07) },
    { wave: 'sine', scatter: 0.07, notes: t(12, 19), attack: 1.2, release: 2.4, glide: -5, gain: g(0.12) },
  ] },
]

// What a return to an area adds to it, besides the new key: another voice for
// each time round, so the fifth visit doesn't sound like the first.
const RETURNS: readonly ((t: (...steps: number[]) => string[], g: Gain) => Layer)[] = [
  // A choir an octave up.
  (t, g) => ({ wave: 'triangle', drone: true, notes: t(12, 19, 24), gain: g(0.08), filter: { type: 'lowpass', hz: 700, to: 1500 }, tremolo: { hz: 0.11, depth: 0.8 } }),
  // A slow arpeggio.
  (t, g) => ({ wave: 'square', scatter: 0.2, notes: t(12, 19, 24, 31), step: 0.22, attack: 0.004, release: 0.4, gain: g(0.07), filter: { type: 'lowpass', hz: 1300 } }),
  // A storm.
  (_, g) => ({ wave: 'pink', drone: true, gain: g(0.1), filter: { type: 'bandpass', hz: 1800, to: 500 }, tremolo: { hz: 0.17, depth: 0.7 } }),
  // Glass.
  (t, g) => ({ wave: 'bell', scatter: 0.4, notes: t(31, 36, 38, 43), attack: 0.003, release: 1.4, gain: g(0.05) }),
]

// The bed set to a level, and the notes over it a little under what was written.
const balance = (layers: Layer[], level: number): Layer[] =>
  layers.map(l => ({ ...l, gain: Math.max(0.001, Math.round((l.gain ?? 0.5) * ('drone' in l ? level : Math.max(level, 0.6)) * 1000) / 1000) }))

export function dungeon(p: Place, g: Gain): ThemeAmbience {
  const room = ROOMS[p.area] ?? ROOMS[0]!
  const root = room.root + keyOf(p.depth)
  const t = (...steps: number[]) => steps.map(s => n(root + s))
  const layers = room.layers(t, g)
  if (p.depth > 0) layers.push(RETURNS[(p.depth - 1) % RETURNS.length]!(t, g))
  // A boss: a heartbeat.
  if (p.isBoss) layers.push({ wave: 'triangle', drone: true, notes: t(0, 1), gain: g(0.2), filter: { type: 'lowpass', hz: 300 }, tremolo: { hz: 1.25, depth: 1 } })
  return { layers: balance(layers, room.level), reverb: room.reverb }
}

// The notes a click on the background plays, left to right, in the place's key.
export function clickNotes(p: Place): string[] {
  const room = ROOMS[p.area] ?? ROOMS[0]!
  const root = room.root + keyOf(p.depth) + 12
  return [...room.scale, 12].map(s => n(root + s))
}

// Soft keys: a warm chord that slowly turns, and a felt piano over it.
export const warm = (g: Gain): ThemeAmbience => ({
  layers: balance([
    { wave: 'triangle', drone: true, notes: ['D3', 'A3', 'E4', 'F#4'], gain: g(0.2), filter: { type: 'lowpass', hz: 480, to: 900 }, tremolo: { hz: 0.06, depth: 0.35 } },
    { wave: 'sine', drone: true, notes: ['D3', 'D4'], gain: g(0.12), tremolo: { hz: 0.09, depth: 0.5 } },
    { wave: 'triangle', drone: true, notes: ['B3', 'D4'], gain: g(0.08), filter: { type: 'lowpass', hz: 700 }, tremolo: { hz: 0.05, depth: 1 } },
    { wave: 'brown', drone: true, gain: g(0.05), filter: { type: 'lowpass', hz: 600 } },
    { wave: 'triangle', scatter: 0.35, notes: ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'], attack: 0.012, release: 1.8, gain: g(0.16), filter: { type: 'lowpass', hz: 1100, to: 320 } },
  ], 0.2),
  reverb: 0.45,
})

// 16-bit: a console's title screen left running, chords pulsing under an arpeggio.
export const chip = (g: Gain): ThemeAmbience => ({
  layers: balance([
    { wave: 'square', drone: true, notes: ['D3', 'A3'], gain: g(0.1), filter: { type: 'lowpass', hz: 480, to: 1000 }, tremolo: { hz: 2, depth: 0.45 } },
    { wave: 'triangle', drone: true, notes: ['D3', 'F#4', 'A4'], gain: g(0.13), tremolo: { hz: 0.0625, depth: 0.6 } },
    { wave: 'triangle', drone: true, notes: ['B3', 'E4'], gain: g(0.09), tremolo: { hz: 0.09, depth: 1 } },
    { wave: 'square', scatter: 0.3, notes: ['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4'], step: 0.16, attack: 0.003, release: 0.18, gain: g(0.09), filter: { type: 'lowpass', hz: 1700 } },
    { wave: 'triangle', scatter: 0.35, notes: ['D5', 'E5', 'F#5', 'A5'], attack: 0.003, release: 0.22, gain: g(0.08) },
  ], 0.4),
  reverb: 0.2,
})
