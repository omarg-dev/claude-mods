import type { Pick, UpgradeId } from '../types'

// What Delve's scenes are made of: the people, the shots and the short way they
// are written down in acts.ts and finds.ts. SPOILERS in those two.

// ---------- the people ----------

// The same people in every run, each with one name, one look and one color.
export type Kind = 'guide' | 'rival' | 'lost' | 'keeper'
export type PersonId = 'wick' | 'marta' | 'fold' | 'gerd' | 'odile' | 'pip' | 'twin' | 'harrow' | 'saint' | 'dice' | 'ilse' | 'keeper'
export type Person = { name: string; kind: Kind; look: string; hue: number }
export const PEOPLE: Readonly<Record<PersonId, Person>> = {
  wick: { name: 'Wick', kind: 'guide', look: 'dry', hue: 42 },
  marta: { name: 'Marta', kind: 'guide', look: 'kind', hue: 14 },
  fold: { name: 'Fold', kind: 'guide', look: 'odd', hue: 200 },
  gerd: { name: 'Gerd', kind: 'guide', look: 'grim', hue: 95 },
  odile: { name: 'Odile', kind: 'guide', look: 'proud', hue: 318 },
  pip: { name: 'Pip', kind: 'guide', look: 'young', hue: 170 },
  twin: { name: 'The Other You', kind: 'rival', look: 'twin', hue: 0 },
  harrow: { name: 'Harrow', kind: 'rival', look: 'hunter', hue: 262 },
  saint: { name: 'Saint Orrin', kind: 'rival', look: 'saint', hue: 48 },
  dice: { name: 'Dice', kind: 'rival', look: 'debtor', hue: 350 },
  ilse: { name: 'Ilse', kind: 'lost', look: '2', hue: 212 },
  keeper: { name: 'The Keeper', kind: 'keeper', look: '', hue: 222 },
}

// ---------- a scene ----------

export type Who = 'hero' | 'foe' | 'voice' | 'none' | PersonId
export type Motion = 'left' | 'right' | 'rise' | 'fall' | 'float' | 'shake' | 'fade' | 'gone' | 'breathe'
export type Actor = { who: Who; x: number; flip?: boolean; up?: number; motion?: Motion; dark?: boolean; foe?: string }
export type Place =
  | 'room' | 'dark' | 'door' | 'throne' | 'campfire' | 'mirror' | 'stairs' | 'sky' | 'heart' | 'graves' | 'library' | 'bridge' | 'eye' | 'title' | 'crowd' | 'well' | 'home'
export type Effect = 'shake' | 'flash' | 'red' | 'embers' | 'snow' | 'static' | 'stars' | 'rays' | 'tears' | 'rewind'
export type Cue = 'page' | 'open' | 'doom' | 'warm' | 'strange' | 'choice' | 'end'
export type Line = { who: Who; name: string; text: string }
export type Shot = {
  place: Place
  floor: number
  actors: readonly Actor[]
  fx: readonly Effect[]
  lines: readonly Line[]
  cue?: Cue
  title?: string
  // Drawn at twice the size, for a face or a thing held.
  isClose?: boolean
}

// What the picks do to the fight, as shares: 0.1 is 10% more.
export type Boon = { dmg: number; gold: number; crit: number; guard: number; rest: number }
// `tag` lasts for the run; `mark` for good.
export type Option = { label: string; hint: string; boon: Partial<Boon>; tag: string; mark?: string }
export type Play = { title: string; shots: readonly Shot[]; ask?: string; options?: readonly Option[] }

// What a scene may look at: this run's picks, what earlier runs left behind, and
// the hero as they stand there.
export type Ctx = {
  floor: number
  run: number
  // Whether this was picked in this run, or marked for good in any.
  has: (tag: string) => boolean
  // How an earlier act ended, and whether a find was found.
  was: (act: number) => string
  found: (key: string) => boolean
  // How this act ends: what its last choice was.
  end: string
  up: Readonly<Record<UpgradeId, number>>
  tier: (id: UpgradeId) => number
  gifts: Readonly<Record<string, number>>
}

// ---------- writing one down ----------

// 'wick: Hello.' is said by Wick, 'IT: HELLO.' by the dungeon, 'Skeleton: Click.'
// by a monster, and a line with no name before it is told.
const FOE = /^(Skeleton|Slime|Crab|Rat|Onion|Grey|Climber|Imp|Pirate|Recruit|Watcher|Bot|Dancer): /
export function lineOf(text: string): Line {
  const at = text.indexOf(': ')
  const id = at > 0 ? text.slice(0, at) : ''
  const body = text.slice(at + 2)
  if (id in PEOPLE) return { who: id as PersonId, name: PEOPLE[id as PersonId].name, text: body }
  if (id === 'you') return { who: 'hero', name: 'You', text: body }
  if (id === 'IT') return { who: 'voice', name: '???', text: body }
  if (FOE.test(text)) return { who: 'foe', name: id, text: body }
  return { who: 'none', name: '', text }
}

const MOTIONS: ReadonlySet<string> = new Set(['left', 'right', 'rise', 'fall', 'float', 'shake', 'fade', 'gone', 'breathe'])
// 'hero .3, wick .64 < right, Skeleton .8 dark ^5': who, how far across, and then
// facing left, a motion, a shadow, how far off the ground.
export function castList(text: string): Actor[] {
  if (text === '') return []
  return text.split(', ').map(part => {
    const m = /^(.+?) (\d*\.\d+)(.*)$/.exec(part)
    if (m === null) throw new Error(`no such actor: ${part}`)
    const [, id = '', x = '0.5', rest = ''] = m
    const isKnown = id === 'hero' || id in PEOPLE
    const a: Actor = { who: isKnown ? (id as Who) : 'foe', x: Number(x), ...(isKnown ? {} : { foe: id }) }
    for (const w of rest.split(' ').filter(q => q !== '')) {
      if (w === '<') a.flip = true
      else if (w === '>') a.flip = false
      else if (w === 'dark') a.dark = true
      else if (w.startsWith('^')) a.up = Number(w.slice(1))
      else if (MOTIONS.has(w)) a.motion = w as Motion
      else throw new Error(`no such move: ${w}`)
    }
    return a
  })
}

type More = { cue?: Cue; fx?: readonly Effect[]; title?: string; isClose?: boolean }
// One shot. 'here' is the floor the hero stands on.
export const shot = (place: Place | 'here', who: string, lines: readonly (string | false)[], more: More = {}): Shot => ({
  place: place === 'here' ? 'room' : place,
  floor: 0,
  actors: castList(who),
  fx: more.fx ?? [],
  lines: lines.filter(l => l !== false).map(lineOf),
  ...(more.cue === undefined ? {} : { cue: more.cue }),
  ...(more.title === undefined ? {} : { title: more.title }),
  ...(more.isClose === undefined ? {} : { isClose: more.isClose }),
})
export const way = (label: string, hint: string, tag: string, boon: Partial<Boon>, mark?: string): Option => ({ label, hint, tag, boon, ...(mark === undefined ? {} : { mark }) })

// ---------- an act: the part of the whole story one run tells ----------

export type Beat = {
  key: string
  // How far into the run, and which area it happens in. Without one it can
  // happen anywhere.
  at: number
  area?: number | ((x: Ctx) => number)
  // The story up to here, in a line.
  sofar: (x: Ctx) => string
  play: (x: Ctx) => Play
}
export type Act = { name: string; boss: string; hue: number; beats: readonly Beat[]; ends: Readonly<Record<string, string>> }

// A scene of its own, found once, by being who it is about where it happens.
export type Find = {
  key: string
  // What people say about it before it is found.
  rumor: string
  areas?: readonly number[]
  // The first floor of the dungeon, and the first act, it can happen in.
  from?: number
  act?: number
  // A place scene is part of a run's pace; the others come when their time does.
  isPlace?: boolean
  when?: (x: Ctx, s: Facts) => boolean
  play: (x: Ctx) => Play
}
// What else a find may ask about the run.
export type Facts = { kills: number; falls: number; saved: boolean; awayHours: number; vow: string; gold: number; shards: number; picks: readonly Pick[] }
