import { expect, mock, test } from 'claude-code/testing'

import type { Save } from '../types'
import { ascend, hurt, lastFloor, maxHp, migrate, monsterFor, newSave, strike, unleash } from './game'
import { SCENE_CSS, foe, scene } from './pixels'
import { VOWS, giveGift, soulOf, toSpend, vowsFor } from './soul'
import { finish, plotName, sceneOf, waiting } from './story'

const PANE = {
  plugin: 'delve',
  component: 'Pane',
  requestId: 'delve',
  props: { title: 'Delve', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('tool calls fight, and gold buys upgrades', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'delve' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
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
  await clock.advance(11_000)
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

test('a scene plays from the panel, its choice counts, and the next one waits for its floor', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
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

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // Nothing plays by itself: the first scene waits behind a button.
  expect(await ui.find({ key: 'page' })).toBeUndefined()
  await ui.press({ key: 'scene' })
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
  expect(await ui.find({ key: 'blade' })).toBeDefined()
  expect(await ui.find({ key: 'scene' })).toBeUndefined()

  // Deeper down the next is ready, and this one asks.
  for (let i = 0; i < 40; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  await ui.press({ key: 'scene' })
  await ui.press({ key: 'skip' })
  expect(await ui.find({ key: 'page' })).toBeUndefined()
  await ui.press({ key: 'pick-0' })
  expect(await ui.find({ key: 'blade' })).toBeDefined()
  expect(said.some(t => t.includes('For the rest of this run'))).toBe(true)

  // Seen again, it neither asks nor counts twice.
  const count = said.length
  await ui.press({ key: 'replay' })
  expect(await ui.find({ key: 'pick-0' })).toBeUndefined()
  await ui.press({ key: 'skip' })
  expect(said.length).toBe(count)
  await ui.unmount()
})

test('every run tells itself to the end, never the same way twice, from a save of before the story too', async () => {
  const { story: _, ...before } = newSave(5)
  let s: Save = migrate({ ...before, floor: 3, ascensions: 1 })
  expect(waiting(s)).toBeGreaterThan(0)
  const told = new Set<string>()
  const plots: string[] = []
  for (let run = 0; run < 6; run++) {
    plots.push(plotName(s))
    s = { ...s, isCleared: true }
    let words = ''
    for (let scene = sceneOf(s); scene !== null; scene = sceneOf(s)) {
      for (const shot of scene.shots) for (const line of shot.lines) {
        expect(line.text).not.toMatch(/[{}]|undefined|NaN/)
        words += line.text
      }
      s = finish(s, scene.key, scene.options === undefined ? null : run % scene.options.length)
    }
    expect(told.has(words)).toBe(false)
    told.add(words)
    s = ascend(s, 10_000 + run * 7_777) as Save
  }
  expect(new Set(plots).size).toBe(6)
  expect(s.story?.legacy.runs).toBe(6)
})

// ---------- souls ----------

const POKE = { name: 'Poke', mult: 1, bonusGold: 0 }

test('soul gifts: bought with shards, kept through a fresh start, each doing its part', async () => {
  let s: Save = { ...newSave(0), shards: 500 }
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
  const old: Save = { ...newSave(5), floor: 42, best: 42, gold: 900, shards: 30, kills: 60, lastSeen: 2_000_000 }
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
