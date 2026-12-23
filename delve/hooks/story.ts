import type { Legacy, Save, Story } from '../types'

import { ACTS, EPILOGUE } from './acts'
import { FINDS } from './finds'
import { rand } from './ink'
import type { Act, Beat, Boon, Ctx, Facts, Find, Option, Shot } from './tale'

// Delve's story: when its scenes come, and what is left of them after. What
// they say is in acts.ts and finds.ts: SPOILERS in both.
//
// One story runs through all the runs, an act to a run. An act's own scenes come
// in order, each in the area it belongs to. Between them come finds: scenes that
// need a place, a hero, a thing owned or a thing done, and are seen once ever.
// A scene that is due stops the game until it has been watched, so there is
// never more than one, and the next is always a good way further down.
//
// Pure functions only. The save holds keys and picks, never words.

export type { Boon, Option, Shot }

// ---------- the pace ----------

// The fewest floors, and the shortest time, between two scenes.
export const GAP = 8
export const QUIET_MS = 10 * 60_000
// Past its floor by this much, an act's scene no longer waits for the quiet.
const PATIENCE = 5
// How many finds fit a run of so many floors. The ones that hang on something
// other than a place may go a little over, since their moment passes.
export const findsFor = (floors: number) => Math.max(1, Math.round(floors / 100))
const MORE = 2

const ACT_NONE = -1
// The shortest way down that an act fits in, for a save from before there were any.
const LEAST = 60

export const freshLegacy = (): Legacy => ({ ends: [], plots: [], runs: 0, spared: 0, struck: 0, lastGuide: '', marks: [], found: [], acts: 0 })
export const freshStory = (seed: number, legacy: Legacy = freshLegacy()): Story => ({
  v: 2, seed, act: legacy.acts, from: 1, step: 0, at: 1, lastAt: 0, finds: 0, due: null, last: null, picks: [], peak: 1, falls: 0, saved: false, awayHours: 0, seen: 99, legacy,
})

// A story from before the acts begins again where its hero stands. What was
// picked keeps counting in the fight.
export function renew(old: Partial<Story> | undefined, seed: number, floor: number, last: number, isCleared: boolean): Story {
  const was = old?.legacy as Partial<Legacy> | undefined
  const legacy: Legacy = Array.isArray(was?.found) ? (was as Legacy) : freshLegacy()
  const s = freshStory(old?.seed ?? seed, legacy)
  const isRoomy = !isCleared && last - floor >= LEAST
  return { ...s, act: isRoomy ? s.act : ACT_NONE, from: floor, at: floor, peak: Math.max(floor, old?.peak ?? 1), picks: (old?.picks ?? []).map(p => ({ tag: 'before', boon: p.boon })) }
}

const depthsOf = (run: number) => 100 * (run + 1)
const storyOf = (s: Pick<Save, 'story'>): Story => s.story ?? freshStory(1)
const actOf = (story: Story): Act | null => (story.act === ACT_NONE ? null : (ACTS[story.act] ?? EPILOGUE))
const areaOf = (floor: number) => Math.floor(((floor - 1) % 100) / 10)
const TIERS = [1, 4, 8, 13, 20]

type Teller = Pick<Save, 'ascensions' | 'up'> & { story?: Story; soul?: Save['soul'] }
function ctxOf(s: Teller, floor: number, picks = storyOf(s).picks): Ctx {
  const { legacy } = storyOf(s)
  const tags = new Set([...picks.map(p => p.tag), ...legacy.marks])
  return {
    floor, run: s.ascensions, up: s.up, gifts: s.soul?.gifts ?? {},
    has: tag => tags.has(tag) || (tag.startsWith('found:') && legacy.found.includes(tag.slice(6))),
    was: act => legacy.ends.findLast(e => e.startsWith(`${act}:`))?.split(':')[1] ?? '',
    found: key => legacy.found.includes(key),
    end: picks.findLast(p => p.tag.startsWith('end-'))?.tag.slice(4) ?? '',
    tier: id => TIERS.filter(t => s.up[id] >= t).length,
  }
}
const factsOf = (s: Save): Facts => {
  const st = storyOf(s)
  return { kills: s.kills, falls: st.falls, saved: st.saved, awayHours: st.awayHours, vow: s.soul?.vow ?? 'none', gold: s.gold, shards: s.shards, picks: st.picks }
}

// ---------- when a scene comes ----------

// The floor an act's next scene comes on: in its own area, as near as can be to
// how far into the run it belongs.
export function floorOf(beat: Beat, s: Save): number {
  const st = storyOf(s)
  const last = depthsOf(s.ascensions)
  if (beat.at <= 0) return st.from
  if (beat.at >= 1) return last
  const lo = st.at + GAP
  const aim = Math.max(lo, Math.round(st.from + beat.at * (last - st.from)))
  const area = typeof beat.area === 'function' ? beat.area(ctxOf(s, s.floor)) : beat.area
  if (area === undefined) return Math.min(aim, last - 1)
  let best = -1
  for (let top = area * 10; top < last; top += 100) {
    // A few floors in, and never the boss's own.
    const at = Math.max(lo, top + 3 + Math.floor(rand(st.seed % 9973, st.step + 40) * 4))
    if (at > top + 9) continue
    if (best < 0 || Math.abs(at - aim) < Math.abs(best - aim)) best = at
  }
  return best < 0 ? Math.min(aim, last - 1) : best
}
const nextBeat = (s: Save): Beat | null => actOf(storyOf(s))?.beats[storyOf(s).step] ?? null

export const isFitting = (f: Find, s: Save): boolean => {
  const st = storyOf(s)
  const x = ctxOf(s, s.floor)
  return !x.found(f.key) && (f.areas === undefined || f.areas.includes(areaOf(s.floor))) && s.floor >= (f.from ?? 1) && st.legacy.acts + 1 >= (f.act ?? 1) && (f.when?.(x, factsOf(s)) ?? true)
}

// The scene that is due on this floor, now, or null.
export function dueOn(s: Save, now: number): string | null {
  const st = storyOf(s)
  const last = depthsOf(s.ascensions)
  const beat = nextBeat(s)
  const isQuiet = now - st.lastAt >= QUIET_MS
  let plan = last + GAP
  if (beat !== null) {
    if (beat.key === 'end') return s.isCleared === true ? 'end' : null
    plan = floorOf(beat, s)
    const reached = Math.max(s.floor, st.peak)
    if (reached >= plan && (isQuiet || beat.at <= 0 || beat.at >= 1 || reached >= plan + PATIENCE)) return beat.key
  }
  const floors = last - st.from + 1
  const gap = Math.max(GAP, Math.round(floors / 25))
  if (s.isCleared === true || !isQuiet || s.floor < st.at + gap || s.floor > plan - GAP || s.floor > last - GAP) return null
  const room = findsFor(floors)
  // All of them are spread over the run; one may come ahead of its turn.
  if (st.finds >= room + MORE || s.floor < st.from + ((st.finds - 1) / (room + MORE)) * floors) return null
  const fit = FINDS.filter(f => isFitting(f, s))
  const pick = (from: readonly Find[]) => from[Math.floor(rand(st.seed % 9973, st.finds + 70) * from.length)]
  // What hangs on a moment goes first: the place will still be there.
  const rare = pick(fit.filter(f => f.isPlace !== true))
  if (rare !== undefined) return `find-${rare.key}`
  const slot = st.from + ((st.finds + 0.4) / room) * (last - st.from)
  if (st.finds >= room || s.floor < slot) return null
  const place = pick(fit.filter(f => f.isPlace === true))
  return place === undefined ? null : `find-${place.key}`
}

// Puts the scene that is due in the save, which stops the game.
export function cue(s: Save, now: number): Save {
  if (s.story === undefined || s.story.due !== null) return s
  const key = dueOn(s, now)
  return key === null ? s : { ...s, story: { ...s.story, due: { key, floor: s.floor, since: now } } }
}
export const isPaused = (s: Pick<Save, 'story'>): boolean => s.story !== undefined && s.story.due !== null && s.story.due !== undefined
export const waiting = (s: Pick<Save, 'story'>): number => (isPaused(s) ? 1 : 0)

// ---------- what it says ----------

export type SceneOf = { key: string; title: string; floor: number; shots: readonly Shot[]; ask?: string; options?: readonly Option[]; sofar: string; isFind: boolean }
// The same scene, word for word, however often it is asked for. `picks` is how
// many had been made when it began.
export function sceneAt(s: Teller, key: string, floor: number, picks = storyOf(s).picks.length): SceneOf | null {
  const st = storyOf(s)
  const x = ctxOf(s, floor, st.picks.slice(0, picks))
  const find = key.startsWith('find-') ? FINDS.find(f => `find-${f.key}` === key) : undefined
  const beat = find === undefined ? actOf(st)?.beats.find(b => b.key === key) : undefined
  const play = (find ?? beat)?.play(x)
  if (play === undefined) return null
  return { ...play, key, floor, sofar: beat?.sofar(x) ?? '', isFind: find !== undefined, shots: play.shots.map(q => ({ ...q, floor })) }
}
export const sceneOf = (s: Save): SceneOf | null => (s.story?.due ? sceneAt(s, s.story.due.key, s.story.due.floor) : null)

// A scene watched to its end, with what was picked in it, or skipped (null: the
// first way, so that the story still holds together). The game goes on.
export function finish(s: Save, key: string, option: number | null, now: number): Save {
  const scene = sceneOf(s)
  const st = s.story
  if (scene === null || scene.key !== key || st === undefined || st.due === null) return s
  const got = scene.options?.[option ?? 0]
  const picks = got === undefined ? st.picks : [...st.picks, { tag: got.tag, boon: got.boon }]
  const { legacy } = st
  const marks = got?.mark === undefined || legacy.marks.includes(got.mark) ? legacy.marks : [...legacy.marks, got.mark]
  const next: Story = {
    ...st, picks, due: null, last: { key, floor: st.due.floor, picks: st.picks.length }, at: s.floor, lastAt: now,
    step: st.step + (scene.isFind ? 0 : 1), finds: st.finds + (scene.isFind ? 1 : 0),
    legacy: {
      ...legacy, marks,
      ...(scene.isFind ? { found: [...legacy.found, key.slice(5)] } : {}),
      ...(key === 'end' ? { ends: [...legacy.ends, `${Math.min(st.act, ACTS.length) + 1}:${ctxOf(s, s.floor).end}`].slice(-40), runs: legacy.runs + 1, acts: legacy.acts + 1 } : {}),
    },
  }
  // A chest waited as well.
  const chest = s.chest === null ? null : { ...s.chest, expiresAt: s.chest.expiresAt + Math.max(0, now - st.due.since) }
  return { ...s, chest, story: next }
}

// ---------- what you picked ----------

const NOTHING: Boon = { dmg: 0, gold: 0, crit: 0, guard: 0, rest: 0 }
export function boonOf(story: Story | undefined): Boon {
  const sum = { ...NOTHING }
  for (const p of story?.picks ?? []) for (const k of Object.keys(sum) as (keyof Boon)[]) sum[k] += p.boon[k] ?? 0
  // Never so far down that a run could not be finished, nor so far up that
  // nothing in it could hurt.
  const held = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  return { dmg: held(sum.dmg, -0.3, 1.2), gold: held(sum.gold, -0.4, 1), crit: held(sum.crit, -0.05, 0.3), guard: held(sum.guard, -0.4, 0.5), rest: held(sum.rest, -0.5, 1) }
}
const WORDS: Record<keyof Boon, string> = { dmg: 'damage', gold: 'gold', crit: 'critical chance', guard: 'protection', rest: 'healing' }
export const boonText = (b: Partial<Boon>): string =>
  (Object.keys(WORDS) as (keyof Boon)[]).filter(k => Math.abs(b[k] ?? 0) > 0.001).map(k => `${(b[k] ?? 0) > 0 ? '+' : '-'}${Math.round(Math.abs(b[k] ?? 0) * 100)}% ${WORDS[k]}`).join(', ')

// ---------- for the panel ----------

// Who waits at the bottom, by this run's name for it, and its color.
export const finalOf = (story: Story): { name: string; hue: number } | null => {
  const act = actOf(story)
  return act === null ? null : { name: act.boss, hue: act.hue }
}
export const actName = (s: Save) => actOf(storyOf(s))?.name ?? ''
// The story up to now, in a line, once this act has begun.
export function sofarOf(s: Save): string {
  const st = storyOf(s)
  const act = actOf(st)
  if (act === null || st.step === 0) return ''
  return act.beats[Math.min(st.step, act.beats.length - 1)]!.sofar(ctxOf(s, s.floor))
}
export const progress = (s: Save) => {
  const st = storyOf(s)
  return { part: st.step, parts: actOf(st)?.beats.length ?? 0, found: st.legacy.found.length, all: FINDS.length }
}
// Two things people say about scenes not found yet that this run could hold.
export function rumors(s: Save): string[] {
  const st = storyOf(s)
  const last = depthsOf(s.ascensions)
  const left = FINDS.filter(f => {
    if (st.legacy.found.includes(f.key) || (f.from ?? 1) > last || st.legacy.acts + 1 < (f.act ?? 1)) return false
    return f.areas === undefined || Array.from({ length: Math.max(0, last - s.floor) }, (_, i) => areaOf(s.floor + i)).some(a => f.areas!.includes(a))
  })
  const i = Math.floor(rand(st.seed % 9973, 90 + st.legacy.found.length) * left.length)
  return [left[i], left[(i + Math.ceil(left.length / 2)) % Math.max(1, left.length)]].filter((f, k, a) => f !== undefined && a.indexOf(f) === k).map(f => f!.rumor)
}
