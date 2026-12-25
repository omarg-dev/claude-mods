import { expect, mock, test } from 'claude-code/testing'

import type { Save } from '../types'
import { ascend, camp, hurt, lastFloor, maxHp, migrate, monsterFor, newSave, strike, unleash } from './game'
import { SCENE_CSS, foe, scene } from './pixels'
import { VOWS, giveGift, soulOf, toSpend, vowsFor } from './soul'
import { FINDS } from './finds'
import { cue, dueOn, finish, isFitting, isPaused, sceneOf } from './story'

const PANE = {
  plugin: 'delve',
  component: 'Pane',
  requestId: 'delve',
  props: { title: 'Delve', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

// A save whose first scene has been watched.
const begun = (s: Save): Save => ({ ...s, story: { ...s.story!, step: 1, at: s.floor } })

test('tool calls fight, and gold buys upgrades', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const first = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const key of ['scene', 'skip', 'pick-0']) await first.press({ key })
  await first.unmount()
  for (let i = 0; i < 40; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const best = await ui.find({ type: 'Text', text: /^Best floor \d+/ })
    expect(best?.text).toMatch(/^Best floor (?!1 )\d+/)
    await ui.unmount()
  }

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'blade' })
  expect(await ui.find({ type: 'Text', text: /Blade upgraded to level 1/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '4 damage → 6 damage' })).toBeDefined()
  // Every picture states its size: one that does not throws a focused pane's
  // scroll back to the top on each redraw.
  for (const pic of await ui.findAll({ type: 'Svg' })) {
    expect(pic.props.width).toBeGreaterThan(0)
    expect(pic.props.height).toBeGreaterThan(0)
  }
  // One tip at a time: the button turns to the next, so does the clock, and
  // the card folds away.
  expect(await ui.find({ type: 'Text', text: 'Claude fights, you shop' })).toBeDefined()
  await ui.press({ key: 'tip-next' })
  expect(await ui.find({ type: 'Text', text: 'Claude fights, you shop' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'Some hits are bigger' })).toBeDefined()
  await clock.advance(22_000)
  expect(await ui.find({ type: 'Text', text: 'Failures hurt' })).toBeDefined()
  await ui.press({ key: 'help' })
  expect(await ui.find({ type: 'Text', text: 'Failures hurt' })).toBeUndefined()
  await ui.unmount()
})

test('two chats share one dungeon: neither loses what the other earned', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  // The store as every chat on the machine sees it, with another chat able to
  // write between this one's read and its write.
  const save = {
    story: { ...begun(newSave(0)).story, at: 15, step: 4 },
    rules: 3, gold: 100, floor: 15, best: 15, kills: 14, hp: 20, shards: 0, ascensions: 0, lastSeen: 1_000_000, log: [], chest: null, lastHit: null,
    monster: { name: 'Golem', sprite: 4, hp: 9_000, max: 9_000, isBoss: false },
    up: { blade: 0, coin: 0, eye: 0, armor: 0, familiar: 0, mine: 0 },
  }
  const disk = { value: save, version: 1 }
  let sneakIn = 0
  on('store.get', () => ({ value: disk.value, version: disk.version }) as never)
  on('store.set', (_, e) => {
    if (sneakIn > 0) {
      disk.value = { ...disk.value, gold: disk.value.gold + sneakIn }
      disk.version++
      sneakIn = 0
    }
    const isSet = e.ifVersion === undefined || e.ifVersion === disk.version
    if (isSet) {
      disk.value = e.value as typeof save
      disk.version++
    }
    return { value: { isSet, version: disk.version } } as never
  })
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', () => ({}) as never)
  on('tool.call', () => ({ result: {} }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // The other chat earned 500g while this one sat idle.
  disk.value = { ...disk.value, gold: 600 }
  disk.version++
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(disk.value.gold).toBe(600)
  expect(disk.value.monster.hp).toBeLessThan(9_000)

  // It earns 50g more in the middle of this one's blow: both count.
  const hp = disk.value.monster.hp
  sneakIn = 50
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(disk.value.gold).toBe(650)
  expect(disk.value.monster.hp).toBeLessThan(hp)
})

// Stands in for the twin's HUD: its command does what a press on a card does.
const hud = {
  name: 'session-twin',
  register: ((on: any) => {
    on('command.run', { command: 'press-card' }, async ($: any, e: { args?: string }) => {
      await $.state.set({ plugin: 'session-twin', key: 'ask' }, { kind: e.args, n: 1 })
      return { text: '' }
    })
  }) as never,
}

// A card's press waits on the clock for the panels it closed: moves it on until
// the press is through.
async function through(clock: { advance: (ms: number) => Promise<unknown> }, press: Promise<unknown>): Promise<void> {
  let isDone = false
  void press.then(() => (isDone = true))
  for (let i = 0; i < 60 && !isDone; i++) await clock.advance(20)
  await press
}

test('a press on this card in the HUD opens the panel, a press on another does not', { plugins: [hud] }, async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('agent.list', () => ({ value: [] }))
  on('ui.close', (_, e) => {
    opened.push(`-${e.id}`)
    return { value: undefined }
  })
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  opened.length = 0
  // Another card: this panel only makes way for that one.
  await through(clock, $.command.run({ command: 'press-card', args: 'twin' } as never))
  expect(opened).toEqual(['-delve'])
  opened.length = 0
  await through(clock, $.command.run({ command: 'press-card', args: 'delve' } as never))
  expect(opened).toEqual(['-delve', 'delve'])
})

const levels = (n: number) => ({ blade: n, coin: n, eye: n, armor: n, familiar: n, mine: n })
const HIT = { name: 'Hit', mult: 1e9, bonusGold: 0 }

test('a run is 100 floors, and each fresh start adds 100 more', async () => {
  let s: Save = newSave(0)
  expect(lastFloor(s)).toBe(100)
  expect(typeof ascend(s, 0)).toBe('string')
  for (let i = 0; i < 99; i++) s = strike(s, HIT, 0.9, i)
  expect(s.floor).toBe(100)
  expect(s.isCleared).not.toBe(true)
  expect(typeof ascend(s, 0)).toBe('string')
  // The last boss falls: the hero stays, and a new run may start.
  s = strike(s, HIT, 0.9, 100)
  expect(s.floor).toBe(100)
  expect(s.isCleared).toBe(true)
  const again = ascend(s, 0) as Save
  expect(again.floor).toBe(1)
  // Nine bosses dropped two shards each, the last one three; the clear adds 20.
  expect(s.shards).toBe(21)
  expect(again.shards).toBe(41)
  expect(again.isCleared).not.toBe(true)
  expect(lastFloor(again)).toBe(200)
})

test('a save from the 20-floor game keeps what it earned', async () => {
  const { rules: _, ...rest } = newSave(0)
  const old: Save = { ...rest, gold: 321, floor: 17, best: 19, shards: 4, ascensions: 1, up: levels(5), monster: { name: 'Imp', sprite: 7, hp: 105, max: 210, isBoss: false } }
  const s = migrate(old)
  expect({ gold: s.gold, floor: s.floor, best: s.best, shards: s.shards, up: s.up }).toEqual({ gold: 321, floor: 17, best: 19, shards: 4, up: levels(5) })
  expect(s.monster.max).toBe(monsterFor(17).max)
  expect(s.monster.hp).toBe(Math.round(s.monster.max / 2))
  expect(migrate(s)).toBe(s)
})

test('every floor is the same each time, no monster follows itself, and depths recolor them', async () => {
  for (let f = 1; f <= 400; f++) {
    expect(foe(f)).toEqual(foe(f))
    expect(foe(f).isBoss).toBe(f % 10 === 0)
    if (f > 1 && f % 10 !== 0 && f % 10 !== 1) expect(foe(f).sprite).not.toBe(foe(f - 1).sprite)
  }
  expect(foe(1).name).toBe('Skeleton')
  expect(foe(1).turn).not.toBe(foe(101).turn)
})

test('each new look of an upgrade changes the picture, and no level between does', async () => {
  const draw = (up: ReturnType<typeof levels>) => scene({ floor: 5, isBusy: true, up, hasChest: false, hit: null, killAge: null, bought: null }, 120, 50, 41).svg
  for (const id of ['blade', 'coin', 'eye', 'armor', 'familiar', 'mine'] as const) {
    const seen = [0, 1, 4, 8, 13, 20].map(n => draw({ ...levels(0), [id]: n }))
    expect(new Set(seen).size).toBe(6)
    expect(draw({ ...levels(0), [id]: 5 })).toBe(seen[2])
  }
})

test('the game is heard: hits, buys, and nothing once it is turned off', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  const heard: string[] = []
  on('audio.play', (_, e) => {
    heard.push(`${(e.clip as { asset: string }).asset} ${e.gain}`)
    return { value: undefined }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const first = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const key of ['scene', 'skip', 'pick-0']) await first.press({ key })
  await first.unmount()
  for (let i = 0; i < 40; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(300)
  }
  expect(heard.some(h => h.startsWith('sfx/hit-'))).toBe(true)
  expect(heard.some(h => h.startsWith('sfx/kill.wav'))).toBe(true)
  // Two hits at once are heard as one.
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'blade' })
  expect(heard.at(-1)).toMatch(/^sfx\/buy\.wav 0\.\d+$/)
  await ui.press({ key: 'sfx' })
  const before = heard.length
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(heard.length).toBe(before)
  await ui.unmount()
})

test('every endless loop of a scene changes on one shared beat', () => {
  // One loop off the beat, or a smooth one, has the app redraw the whole scene
  // on every frame of the screen.
  const films = new Map([...SCENE_CSS.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => [m[1]!, m[2]!]))
  const loops = [...SCENE_CSS.matchAll(/animation:([\w-]+) ([\d.]+)s (\S+) [^;}]*infinite/g)]
  expect(loops.length).toBeGreaterThan(30)
  const isOnBeat = (s: number) => Math.abs(s * 5 - Math.round(s * 5)) < 0.001
  for (const [, name, seconds, timing] of loops) {
    const steps = Number(/^steps\((\d+)\)$/.exec(timing!)?.[1] ?? 0)
    expect(steps).toBeGreaterThan(0)
    expect(films.has(name!)).toBe(true)
    if (steps > 1) expect(isOnBeat(Number(seconds) / steps)).toBe(true)
    else for (const [, at] of films.get(name!)!.matchAll(/([\d.]+)%\{/g)) expect(isOnBeat((Number(at) / 100) * Number(seconds))).toBe(true)
  }
})

// ---------- the story ----------

const HOUR = 3_600_000
// Plays whole runs, each scene watched as it comes up, a minute a floor.
function playOn(from: Save, runs: number, choose: (n: number, i: number) => number, each: (s: Save, scene: NonNullable<ReturnType<typeof sceneOf>>) => void = () => undefined) {
  let s = from
  let now = 50 * HOUR
  let turn = 0
  const told: { floors: number; at: number[]; keys: string[] }[] = []
  for (let run = 0; run < runs; run++) {
    const [at, keys]: [number[], string[]] = [[], []]
    for (let guard = 0; guard < 4000; guard++) {
      s = cue(s, now)
      const scene = sceneOf(s)
      if (scene !== null) {
        each(s, scene)
        at.push(s.floor)
        keys.push(scene.key)
        s = finish(s, scene.key, scene.options === undefined ? null : choose(scene.options.length, turn++), now)
      } else if (s.isCleared === true) break
      else s = strike(s, HIT, 0.9, (now += 60_000))
    }
    told.push({ floors: lastFloor(s), at, keys })
    s = ascend(s, now) as Save
  }
  return { s, told }
}

test('a scene stops the game until it is watched, plays from the panel, and its choice counts', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const heard: string[] = []
  const said: string[] = []
  on('audio.play', (_, e) => {
    heard.push(JSON.stringify(e))
    return { value: undefined } as never
  })
  on('ui.toast', (_, e) => {
    said.push(JSON.stringify(e))
    return { value: undefined } as never
  })
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // A new game waits at its door: nothing moves, however hard Claude works.
  for (let i = 0; i < 20; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^Best floor 1 / })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /The game is paused/ })).toBeDefined()
  // Nothing plays by itself: the scene waits behind a button.
  expect(await ui.find({ key: 'page' })).toBeUndefined()
  await ui.press({ key: 'scene' })
  expect(await ui.find({ type: 'Text', text: /^So far: / })).toBeDefined()
  let shots = 0
  while ((await ui.find({ key: 'page' })) !== undefined && shots < 20) {
    for (const pic of await ui.findAll({ type: 'Svg' })) expect(String(pic.props.source).length).toBeLessThan(131_072)
    // The shop stays off the stage.
    expect(await ui.find({ key: 'blade' })).toBeUndefined()
    await ui.press({ key: 'page' })
    shots++
  }
  expect(shots).toBeGreaterThan(2)
  expect(heard.some(h => h.includes('story-'))).toBe(true)
  await ui.press({ key: 'pick-0' })
  expect(await ui.find({ key: 'blade' })).toBeDefined()
  expect(await ui.find({ key: 'scene' })).toBeUndefined()
  expect(said.some(t => t.includes('For the rest of this run'))).toBe(true)

  // The game goes on, and no other scene comes hard on its heels.
  for (let i = 0; i < 20; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(1000)
  }
  expect(await ui.find({ type: 'Text', text: /^Best floor (?!1 )/ })).toBeDefined()
  expect(await ui.find({ key: 'scene' })).toBeUndefined()

  // Seen again, it neither asks nor counts twice.
  const count = said.length
  await ui.press({ key: 'replay' })
  await ui.press({ key: 'skip' })
  expect(await ui.find({ key: 'pick-0' })).toBeUndefined()
  expect(said.length).toBe(count)
  await ui.unmount()
})

test('while a scene waits nothing in the dungeon changes, and a chest waits too', async () => {
  const s = cue({ ...newSave(0), chest: { gold: 5, expiresAt: 5000 }, soul: { ...soulOf({}), charge: 2, gifts: { ...soulOf({}).gifts, fire: 1 } } }, 1000)
  expect(isPaused(s)).toBe(true)
  expect(strike(s, HIT, 0.9, 2000)).toBe(s)
  expect(hurt(s, 2000)).toBe(s)
  expect(camp(s, 0.1, 2000)).toBe(s)
  expect(typeof unleash(s, 2000)).toBe('string')
  const on = finish(s, 'start', 0, 9000)
  expect(isPaused(on)).toBe(false)
  expect(on.chest?.expiresAt).toBe(13_000)
  expect(strike(on, HIT, 0.9, 9001).floor).toBe(2)
})

test('the longer a run, the more scenes, never close together, each where it belongs', async () => {
  const areas = new Map(FINDS.map(f => [`find-${f.key}`, f.areas]))
  const { s, told } = playOn(newSave(0), 7, (n, i) => i % n, (save, scene) => {
    for (const line of scene.shots.flatMap(q => q.lines)) {
      expect(line.text).not.toMatch(/[{}]|undefined|NaN/)
      expect(line.text.length).toBeGreaterThan(0)
    }
    const area = areas.get(scene.key)
    if (area !== undefined) expect(area).toContain(Math.floor(((save.floor - 1) % 100) / 10))
  })
  expect(told[0]!.keys.length).toBeLessThan(9)
  expect(told[5]!.keys.length).toBeGreaterThan(told[0]!.keys.length)
  for (const run of told) {
    expect(run.keys.length).toBeLessThan(17)
    expect(run.keys.at(-1)).toBe('end')
    // The last two stand on either side of the last boss.
    for (let i = 1; i < run.at.length - 1; i++) expect(run.at[i]! - run.at[i - 1]!).toBeGreaterThan(7)
  }
  // One act a run, and no find twice.
  const { ends, found, acts } = s.story!.legacy
  expect(acts).toBe(7)
  expect(ends.map(e => e.split(':')[0])).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  expect(new Set(found).size).toBe(found.length)
  expect(found.length).toBeGreaterThan(10)
})

test('what is picked decides where an act goes', async () => {
  const walk = (first: number) => playOn(newSave(0), 6, (n, i) => (i + first) % n).s.story!.legacy
  const [a, b] = [walk(0), walk(1)]
  expect(a.ends).not.toEqual(b.ends)
  expect(a.marks).not.toEqual(b.marks)
})

test('every find can be found', async () => {
  const levelsFor: Record<string, Partial<Save['up']>> = { wanderer: { armor: 0 }, athlete: { armor: 1 }, trooper: { armor: 4 }, plumed: { armor: 8 }, royal: { armor: 13 }, void: { armor: 20 } }
  const marks = ['bird', 'kind', 'wrote-kind']
  for (const f of FINDS) {
    const base = newSave(0)
    const legacy = { ...base.story!.legacy, acts: 5, marks, found: FINDS.filter(g => g !== f).map(g => g.key) }
    const vow = f.key === 'giant-vow' ? 'giants' : 'glass'
    const s: Save = {
      ...base, floor: 700 + (f.areas?.[0] ?? 0) * 10 + 4, ascensions: 8, kills: 9999, up: { ...levels(20), ...levelsFor[f.key.split('-')[0]!] },
      soul: { ...soulOf(base), vow, gifts: { fire: 8, past: 8, life: 3, memory: 5, harvest: 3 } },
      story: { ...base.story!, act: 6, step: 1, at: 1, falls: 9, saved: true, awayHours: 99, legacy },
    }
    expect(`${f.key} ${isFitting(f, s)} ${dueOn(s, 9e9)}`).toBe(`${f.key} true find-${f.key}`)
  }
})

test('a save from before the acts starts the story where its hero stands, and keeps what it earned', async () => {
  const base = newSave(0)
  const old = {
    ...base, floor: 120, best: 120, ascensions: 1, gold: 777, monster: monsterFor(120), up: levels(10),
    story: { seed: 5, picks: [{ tag: 'spare', boon: { guard: 0.12 } }], seen: 11, peak: 120, legacy: { ends: ['x:break'], plots: ['x'], runs: 1, spared: 0, struck: 0, lastGuide: 'x' } },
  } as unknown as Save
  const s = migrate(old)
  expect({ floor: s.floor, gold: s.gold, up: s.up, hp: s.monster.hp }).toEqual({ floor: 120, gold: 777, up: levels(10), hp: old.monster.hp })
  expect(migrate(s)).toBe(s)
  const { told } = playOn(s, 2, () => 0)
  expect(told[0]!.at[0]).toBe(120)
  expect(told[0]!.keys).toContain('start')
  expect(told[0]!.keys.at(-1)).toBe('end')
  expect(told[1]!.keys).toContain('start')
  // Too near the bottom for an act: that run ends without one, the next has it.
  const late = playOn(migrate({ ...old, floor: 190, monster: monsterFor(190) }), 2, () => 0)
  expect(late.told[0]!.keys).not.toContain('start')
  expect(late.told[1]!.keys).toContain('start')
})

// ---------- souls ----------

const POKE = { name: 'Poke', mult: 1, bonusGold: 0 }

test('soul gifts: bought with shards, kept through a fresh start, each doing its part', async () => {
  let s: Save = { ...begun(newSave(0)), shards: 500 }
  expect(typeof giveGift({ ...s, shards: 0 }, 'fire', 1)).toBe('string')
  for (const id of ['fire', 'past', 'life', 'memory'] as const) s = giveGift(s, id, 1) as Save
  expect(toSpend(s)).toBe(500 - 2 - 3 - 4 - 5)

  // The fire fills with hits, and burns on past the monster it kills.
  expect(typeof unleash(s, 2)).toBe('string')
  s = { ...s, monster: { ...s.monster, hp: 1e9, max: 1e9 } }
  for (let i = 0; i < 90; i++) s = strike(s, POKE, 0.9, 10 + i)
  expect(soulOf(s).charge).toBe(2)
  expect(soulOf(s).echoAt).toBe(99)
  const lit = unleash({ ...s, monster: monsterFor(1), up: levels(9) }, 200) as Save
  expect(lit.floor).toBe(6)
  expect(soulOf(lit).charge).toBe(0)

  // A deadly blow spends the second life, the next one costs floors.
  let low: Save = { ...s, floor: 30, monster: monsterFor(30), hp: 1 }
  low = hurt(low, 300)
  expect(low.floor).toBe(30)
  expect(low.hp).toBe(Math.ceil(maxHp(low) / 2))
  expect(hurt({ ...low, hp: 1 }, 301).floor).toBe(27)

  // Each boss pays once a run, however often it is beaten.
  const boss: Save = { ...s, floor: 10, monster: monsterFor(10) }
  const paid = strike(boss, HIT, 0.9, 400)
  expect(paid.shards).toBe(502)
  expect(strike({ ...paid, floor: 10, monster: monsterFor(10) }, HIT, 0.9, 401).shards).toBe(502)

  // A new run: gifts and some of the gear stay, and the vow takes its price.
  const ready: Save = { ...s, floor: 100, isCleared: true, up: levels(20) }
  const plain = ascend(ready, 500) as Save
  expect(soulOf(plain).gifts).toEqual(soulOf(ready).gifts)
  expect(plain.up).toEqual(levels(2))
  expect(soulOf(plain).past).toEqual({ armor: 20, blade: 20 })
  const hard = ascend(ready, 500, 'giants') as Save
  expect(hard.monster.max).toBe(monsterFor(1).max * 2)
  expect(maxHp(ascend(ready, 500, 'glass') as Save)).toBe(maxHp(plain) / 2)
  const offer = vowsFor(ready)
  expect(offer.length).toBe(4)
  expect(offer.at(-1)).toBe(VOWS.none)
  expect(new Set(offer).size).toBe(4)
})

test('the reset asks first, can be refused, and then leaves nothing behind', async ($, on) => {
  mock.clock(on, { now: 2_000_000 })
  const old: Save = { ...newSave(5), story: { ...newSave(5).story!, step: 4, at: 42 }, floor: 42, best: 42, gold: 900, shards: 30, kills: 60, lastSeen: 2_000_000 }
  let disk: unknown = { ...old, soul: { ...soulOf(old), charge: 1.5, gifts: { ...soulOf(old).gifts, fire: 1 } } }
  let version = 1
  on('store.get', (_, e) => ({ value: e.key === 'save-1' ? disk : undefined, version }) as never)
  on('store.set', (_, e) => {
    if (e.key === 'save-1') disk = e.value
    version++
    return { value: { isSet: true, version } } as never
  })
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('ui.toast', () => ({ value: undefined }) as never)
  on('audio.play', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'fire' })
  expect((disk as Save).soul?.charge).toBe(0)
  await ui.press({ key: 'gift-past' })
  expect((disk as Save).soul?.gifts.past).toBe(1)
  expect(await ui.find({ key: 'reset-yes' })).toBeUndefined()
  await ui.press({ key: 'reset' })
  await ui.press({ key: 'reset-no' })
  expect(await ui.find({ key: 'reset-yes' })).toBeUndefined()
  expect((disk as Save).floor).toBeGreaterThan(40)
  await ui.press({ key: 'reset' })
  await ui.press({ key: 'reset-yes' })
  const now = disk as Save
  expect({ floor: now.floor, best: now.best, gold: now.gold, shards: now.shards, kills: now.kills, fire: now.soul?.gifts.fire, runs: now.story?.legacy.runs }).toEqual({ floor: 1, best: 1, gold: 0, shards: 0, kills: 0, fire: 0, runs: 0 })
  // It opens on the new story's first scene.
  expect(await ui.find({ key: 'page' })).toBeDefined()
  await ui.unmount()
})

// The app moves a picture that stayed the same out of a panel before it swaps the
// panel: with the focus in it, the scroll then fell to the top.
test('no picture in the panel is the same twice, so a focused panel keeps its scroll', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const pics = async () => {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const all = (await ui.findAll({ type: 'Svg' })).map(p => p.props)
    await ui.unmount()
    return all
  }
  const [first, second] = [await pics(), await pics()]
  expect(first.length).toBeGreaterThan(0)
  for (const p of [...first, ...second]) {
    expect(p.height).toBeGreaterThan(0)
    expect(String(p.source).endsWith('</svg>')).toBe(true)
  }
  expect(second.filter(p => first.some(q => q.source === p.source))).toEqual([])
})

// Every redraw swaps the panel's buttons for new ones, and a press on its way to an
// old one is lost.
test('a busy fight redraws the open panel seldom, never right after a press, and an idle one stops moving', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.state', (_, e) => e as never)
  on('tool.call', () => ({ result: {} }))
  let beats = 0
  on('state.set', (_, e, next) => {
    if (String(e.key) === 'beat') beats += 1
    return next(e)
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const key of ['scene', 'skip', 'pick-0']) await ui.press({ key })
  await ui.press({ key: 'help' })
  await clock.advance(10_000)
  const kills = async () => (await ui.find({ type: 'Text', text: /^Best floor/ }))?.text
  const before = await kills()

  // Forty blows in ten seconds.
  beats = 0
  for (let i = 0; i < 40; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(250)
  }
  expect(beats).toBeGreaterThan(0)
  expect(beats).toBeLessThan(4)
  await clock.advance(6000)
  expect(await kills()).not.toBe(before)

  // A press shows at once; the blows after it wait.
  beats = 0
  await ui.press({ key: 'blade' })
  expect(await ui.find({ type: 'Text', text: '4 damage → 6 damage' })).toBeDefined()
  expect(beats).toBe(1)
  for (let i = 0; i < 8; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(400)
  }
  expect(beats).toBe(1)

  const isStill = async () => (await ui.findAll({ type: 'Svg' })).some(p => /play-state:paused/.test(String(p.props.source)))
  await clock.advance(10_000)
  expect(await isStill()).toBe(false)
  await clock.advance(70_000)
  expect(await isStill()).toBe(true)
  beats = 0
  await clock.advance(120_000)
  expect(beats).toBe(0)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(6000)
  expect(await isStill()).toBe(false)
  await ui.unmount()
})

// The app keeps every new picture it is handed in memory: a panel that made new ones
// on each redraw took the window to gigabytes.
test('redraws go round the same few pictures, and a blow never plays twice', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const key of ['scene', 'skip', 'pick-0']) await ui.press({ key })
  const pics = async () => (await ui.findAll({ type: 'Svg' })).map(p => String(p.props.source))
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(5000)

  const all = new Set<string>()
  let was = await pics()
  const count = was.length
  for (let i = 0; i < 24; i++) {
    await ui.press({ key: 'sfx' })
    await clock.advance(300)
    const is = await pics()
    // Never one from the drawing before: the panel would lose its scroll.
    expect(is.filter(p => was.includes(p))).toEqual([])
    for (const p of is) all.add(p)
    was = is
  }
  expect(all.size).toBeLessThan(count * 4 + 5)

  // Two drawings of one blow, a second apart: the later one is further along.
  const ages = async () => (await pics()).map(p => /--a:(\d+)ms/.exec(p)?.[1]).find(a => a !== undefined)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(5000)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await ui.press({ key: 'sfx' })
  const early = Number(await ages())
  await clock.advance(1000)
  await ui.press({ key: 'sfx' })
  expect(Number(await ages())).toBeGreaterThan(early)
  await ui.unmount()
})

test('a press shows before the shared save has answered, and lands on it after', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const story = begun(newSave(0)).story
  const disk = { value: { ...newSave(0), story: { ...story, at: 15, step: 4 }, gold: 5000 }, version: 1 }
  let slow: Promise<void> | null = null
  on('store.get', async (_, e) => {
    if (slow !== null) await slow
    return (e.key === 'save-1' ? { value: disk.value, version: disk.version } : { value: undefined, version: 0 }) as never
  })
  on('store.set', (_, e) => {
    if (e.key === 'save-1') {
      disk.value = e.value as typeof disk.value
      disk.version++
    }
    return { value: { isSet: true, version: disk.version } } as never
  })
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  let release = () => undefined as void
  slow = new Promise<void>(done => (release = done))
  const press = ui.press({ key: 'blade' })
  await clock.advance(50)
  expect(await ui.find({ type: 'Text', text: '4 damage → 6 damage' })).toBeDefined()
  expect(disk.value.up.blade).toBe(0)
  slow = null
  release()
  await press
  expect(disk.value.up.blade).toBe(1)
  await ui.unmount()
})

// Where a chat can run: Cowork on Claude's servers, Cowork on this computer, and
// Claude Code in the cloud, which keeps the mod.
const PLACES = [
  { name: 'a Cowork chat', env: { CLAUDE_CODE_REMOTE: 'true', CLAUDE_CODE_ENTRYPOINT: 'remote_cowork' }, isHidden: true },
  { name: 'a Cowork chat on this computer', env: { CLAUDE_CODE_IS_COWORK: '1' }, isHidden: true },
  { name: 'Claude Code in the cloud', env: { CLAUDE_CODE_REMOTE: 'true', CLAUDE_CODE_ENTRYPOINT: 'remote_desktop' }, isHidden: false },
] as const
for (const place of PLACES)
  test(`${place.name} ${place.isHidden ? 'is left alone' : 'has the mod'}`, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    mock.env(on, place.env)
    const did: string[] = []
    on('command.register', (_, e) => {
      did.push(`command ${e.name}`)
      return { value: { command: e.name } }
    })
    on('ui.open', (_, e) => {
      did.push(`open ${e.id}`)
      return { value: { isPlaced: true } }
    })
    const held = new Map<string, unknown>()
    on('store.get', (_, e) => ({ value: held.get(e.key), version: 1 }) as never)
    on('store.set', (_, e) => {
      did.push(`store ${e.key}`)
      held.set(e.key, e.value)
      return { value: { isSet: true, version: 1 } } as never
    })
    on('ui.status', () => ({ value: undefined }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('tool.call', () => ({ result: {} }))

    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(70_000)
    if (place.isHidden) expect(did).toEqual([])
    else {
      expect(did).toContain('command delve')
      expect(did.some(d => d.startsWith('store '))).toBe(true)
    }
  })
