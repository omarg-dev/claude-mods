import { expect, mock, test } from 'claude-code/testing'

import type { SubStat, Subsystem, Twin } from '../types'
import { SUBS } from './art'
import { GROUND, icon, mini, steady } from './hud'
import { DEFAULT_PREFS } from './sound'
import { meters, usageLine } from './usage'

const PANE = {
  plugin: 'session-twin',
  component: 'Pane',
  requestId: 'session-twin',
  props: { title: 'Claude Twin', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('the twin counts tool calls by subsystem', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'twin' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Read', file_path: '/a.ts' })
  await $.tool.call({ tool: 'Read', file_path: '/b.ts' })
  await $.tool.call({ tool: 'Bash', command: 'ls' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Read files · \d+ steps/ }))?.text).toMatch(/Read files · 2 steps/)
    expect((await ui.find({ type: 'Text', text: /Run commands · \d+ steps/ }))?.text).toMatch(/Run commands · 1 steps/)
    // The files it touched, by name alone.
    expect(await ui.find({ type: 'Text', text: 'a.ts' })).toBeDefined()
    await ui.unmount()
  }
})

test('mute drops the soundscape and keeps the backdrop', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  let lastSound: unknown = null
  const themes: { hasSound: boolean; hasBackdrop: boolean }[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', (_, e) => {
    lastSound = e.sound
    themes.push({ hasSound: e.sound !== undefined, hasBackdrop: e.backdrop !== undefined })
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(themes.at(-1)).toEqual({ hasSound: true, hasBackdrop: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const pic of await ui.findAll({ type: 'Svg' })) expect(pic.props.height).toBeGreaterThan(0)
  // Each style is another sound, and none ticks on every tool call.
  const heard = new Set<string>()
  for (const id of ['felt', 'rain', 'arcade', 'delve']) {
    await ui.press({ key: `style-${id}` })
    heard.add(JSON.stringify(lastSound))
    expect((lastSound as { cues: object }).cues).not.toHaveProperty('tool')
  }
  expect(heard.size).toBe(4)
  await ui.press({ key: 'mute' })
  expect(themes.at(-1)).toEqual({ hasSound: false, hasBackdrop: true })
  await ui.press({ key: 'mute' })
  expect(themes.at(-1)).toEqual({ hasSound: true, hasBackdrop: true })
  await ui.unmount()
})

const BAND = {
  plugin: 'session-twin',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 90, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('the HUD is three chips whose cards unfold on activity or hover, opens no tabs, and /hud hides it', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const opened: string[] = []
  const closed: string[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', (_, e) => {
    closed.push(e.id)
    return { value: undefined }
  })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  // This app starts a session with no surface.
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  expect(opened).toEqual([])
  expect(closed).toEqual(['session-twin', 'hud-atc', 'hud-delve'])

  // Quiet: three chips, their three cards drawn hidden until hovered.
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  for (const k of ['twin', 'atc', 'delve']) expect(await band.find({ type: 'Box', key: `chip-${k}` })).toBeDefined()
  // One picture in each column never changes: the app keeps the boxes around it
  // through a redraw, and with them the hover that holds a card open.
  const still = async (ui: typeof band) => (await ui.findAll({ type: 'Svg' })).filter(c => c.props.isInteractive === true).map(c => c.props.source)
  const anchors = await still(band)
  expect(anchors.length).toBe(3)
  for (const pic of await band.findAll({ type: 'Svg' })) expect(pic.props.height).toBeGreaterThan(0)
  // Left to right: ATC, the twin in the middle, the dungeon.
  const order = (await band.findAll({ type: 'Button' })).map(b => b.key).filter(k => /^chip-btn-/.test(String(k)))
  expect(order).toEqual(['chip-btn-atc', 'chip-btn-twin', 'chip-btn-delve'])
  // Shown cards, less any easing out (the test clock never moves, so one
  // that is leaving would stay mid-way).
  const shownNow = async (ui: typeof band) =>
    (await ui.findAll({ type: 'Box' })).filter(b => b.props?.display === 'flex').length -
    (await ui.findAll({ type: 'Svg' })).filter(c => /animation:cout/.test(String(c.props?.source))).length
  const hiddenNow = async (ui: typeof band) => (await ui.findAll({ type: 'Box' })).filter(b => b.props?.display === 'none').length
  expect(await hiddenNow(band)).toBe(3)
  // The fill reaches over the band's padding. The app zeroes vertical margins
  // on the outermost box and on only children, so the row must be neither.
  const row = await band.find({ type: 'Box', key: 'hud-cover' })
  expect(row?.props?.marginTop).toBe(-2)
  expect(row?.props?.marginBottom).toBe(-1.4)
  const outer = (await band.findAll({ type: 'Box' }))[0]
  expect(outer?.props?.marginTop).toBeUndefined()
  expect(outer?.children?.length).toBe(2)
  await band.unmount()

  // Work unfolds the twin's card by itself, easing in.
  await $.tool.call({ tool: 'Read', file_path: '/a.ts' })
  const busy = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await hiddenNow(busy)).toBe(2)
  expect(await shownNow(busy)).toBe(1)
  expect(await still(busy)).toEqual(anchors)
  const cards = await busy.findAll({ type: 'Svg' })
  expect(cards.some(c => /TWIN/.test(String(c.props?.source)) && /cin/.test(String(c.props?.source)))).toBe(true)
  await busy.unmount()

  // A click steps a chip through pinned, hidden and back to auto. The pointer
  // already holds the card open, so no click fades it.
  const fades = async (ui: typeof band) => (await ui.findAll({ type: 'Svg' })).filter(c => /TWIN|ATC|DELVE/.test(String(c.props?.source)) && /animation:c(in|out)/.test(String(c.props?.source))).length
  const clicks = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const flexBefore = await shownNow(clicks)
  const fadesBefore = await fades(clicks)
  await clicks.press({ key: 'chip-btn-atc' })
  expect(await fades(clicks)).toBe(fadesBefore)
  expect(await shownNow(clicks)).toBe(flexBefore + 1)
  expect(await clicks.find({ type: 'Text', text: '· pinned' })).toBeDefined()
  await clicks.press({ key: 'chip-btn-atc' })
  expect(await fades(clicks)).toBe(fadesBefore)
  expect(await shownNow(clicks)).toBe(flexBefore)
  expect(await clicks.find({ type: 'Text', text: '· hidden' })).toBeDefined()
  // A hidden twin stays shut even while Claude works.
  await clicks.press({ key: 'chip-btn-twin' })
  await clicks.press({ key: 'chip-btn-twin' })
  expect(await shownNow(clicks)).toBe(flexBefore - 1)
  await clicks.unmount()
  await $.command.run({ command: 'hud', args: 'reset' } as never)
  const reset = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await shownNow(reset)).toBe(flexBefore)
  expect(await reset.find({ type: 'Text', text: '· hidden' })).toBeUndefined()
  await reset.unmount()

  await $.command.run({ command: 'hud', args: '' } as never)
  const hidden = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await hidden.find({ type: 'Box', key: 'chip-twin' })).toBeUndefined()
  await hidden.unmount()

  await $.command.run({ command: 'hud', args: '' } as never)
  const back = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await back.find({ type: 'Box', key: 'chip-atc' })).toBeDefined()
  await back.unmount()
})

test('cards close by themselves once all is quiet, also when a reload lost the activity time', async ($, on) => {
  const start = 1_000_000
  const clock = mock.clock(on, { now: start })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.close', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  // What a reload finds: Claude idle, the last blow in the dungeon a second
  // old, a boss up and a chest waiting. This copy of the mod saw none of it.
  const delve = {
    gold: 1, floor: 15, kills: 1, hp: 1, shards: 0, up: { armor: 0 }, log: [],
    monster: { name: 'Lich', sprite: 0, hp: 5, max: 9, isBoss: true },
    chest: { gold: 5, expiresAt: start + 600_000 },
    lastHit: { text: 'x', isCrit: false, isHurt: false, at: start - 1000 },
  }
  on('state.get', (_, e, next) => (String(e.plugin) === 'delve' ? { value: { value: delve, version: 1 } } : next(e)) as never)

  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const hidden = async () => (await ui.findAll({ type: 'Box' })).filter(b => b.props?.display === 'none').length
  expect(await hidden()).toBe(2)
  await clock.advance(12_000)
  expect(await hidden()).toBe(3)
  // The chip still names the chest, until it crumbles.
  expect(await ui.find({ type: 'Text', text: /chest/ })).toBeDefined()
  await clock.advance(600_000)
  expect(await ui.find({ type: 'Text', text: /chest/ })).toBeUndefined()
  await ui.unmount()
})

// A card's press waits on the clock for the panels it closed: moves it on until
// the press is through.
async function through(clock: { advance: (ms: number) => Promise<unknown> }, press: Promise<unknown>): Promise<void> {
  let isDone = false
  void press.then(() => (isDone = true))
  for (let i = 0; i < 60 && !isDone; i++) await clock.advance(20)
  await press
}

test('a card says in words what runs now, and a press opens its panel', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const opened: string[] = []
  const asked: string[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.close', (_, e) => {
    opened.push(`-${e.id}`)
    return { value: undefined }
  })
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('state.set', (_, e, next) => {
    if (String(e.key) === 'ask') asked.push((e.value as unknown as { kind: string }).kind)
    return next(e)
  })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  let during = ''
  const twinCard = async () => {
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const svg = (await ui.findAll({ type: 'Svg' })).map(c => String(c.props?.source)).find(v => />TWIN</.test(v)) ?? ''
    await ui.unmount()
    return svg
  }
  on('tool.call', async () => {
    during = await twinCard()
    return { result: {} }
  })
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  await $.tool.call({ tool: 'Edit', file_path: 'C:/Users/someone/dev/delve/hooks/register.tsx', old_string: 'a', new_string: 'b' })
  expect(during).toContain('Editing register.tsx in delve')
  expect(during).not.toContain('Users')
  // Over: nothing is said to run any more.
  expect(await twinCard()).toContain('Last: Editing register.tsx in delve')

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  opened.length = 0
  // Each press closes this panel first, so that the app shows its side area.
  for (const k of ['twin', 'delve', 'atc']) await through(clock, ui.press({ key: `card-${k}` }))
  expect(opened).toEqual(['-session-twin', 'session-twin', '-session-twin', '-session-twin'])
  expect(asked).toEqual(['twin', 'delve', 'atc'])
  await ui.unmount()
})

test('the dungeon sound follows the hero: another area, another round and a boss each change it', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const store = mock.store(on)
  void store
  let floor = 1
  const played: string[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.close', () => ({ value: undefined }))
  on('state.get', (_, e, next) =>
    (e as { plugin?: string }).plugin === 'delve' ? { value: { value: { floor, monster: { isBoss: floor % 10 === 0 } }, version: 1 } } as never : next(e),
  )
  on('theme.set', (_, e) => {
    played.push(JSON.stringify(e.sound?.ambience))
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'style-delve' })
  const heard = [played.at(-1)]
  for (const f of [11, 20, 111]) {
    floor = f
    await clock.advance(2100)
    heard.push(played.at(-1))
  }
  expect(new Set(heard).size).toBe(4)
  // Another floor of the same area leaves it playing.
  const n = played.length
  floor = 112
  await clock.advance(2100)
  expect(played.length).toBe(n)
  await ui.unmount()
})

test('the grid behind the chat stands still, and no picture moves smoothly', () => {
  // Under the shader a moving picture is copied to the graphics card over and
  // over, and one smooth loop redraws a card on every frame of the screen.
  expect(GROUND).not.toMatch(/animation|<animate|<set/)
  const stat: SubStat = { calls: 2, errors: 0, totalMs: 5, lastAt: 1000, lastError: false, lastLabel: 'x' }
  const t: Twin = { status: 'busy', active: [], subs: Object.fromEntries(SUBS.map(k => [k, stat])) as Record<Subsystem, SubStat>, startedAt: 0, contextPct: 38, turns: 1, pulse: [] }
  for (const kind of ['twin', 'atc', 'delve'] as const) {
    for (const svg of [mini(kind, t, 1000, null, []), icon(kind, true, true)]) {
      for (const [, how] of svg.matchAll(/animation:([^;}"]*infinite)/g)) expect(how).toMatch(/steps\(/)
    }
  }
})

test('nothing is redrawn while nothing changes, and a call is two writes', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.close', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  const writes: Record<string, number> = {}
  on('state.set', (_, e, next) => {
    writes[String(e.key)] = (writes[String(e.key)] ?? 0) + 1
    return next(e)
  })
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  writes.twin = 0
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(writes.twin).toBe(2)
  // It cools down and folds its card, then stays as it is.
  await clock.advance(40_000)
  writes.tick = 0
  await clock.advance(120_000)
  expect(writes.tick).toBe(0)
  await ui.unmount()
})

test('the session and weekly limits are meters above the prompt, with nothing under it', async ($, on) => {
  const T = Date.parse('2026-12-22T10:00:00Z')
  const clock = mock.clock(on, { now: T })
  mock.store(on)
  const lines: (string | undefined)[] = []
  const at = (ms: number) => new Date(T + ms).toISOString()
  const H = 3_600_000
  let rateLimits = [
    { kind: 'five_hour', percentUsed: 23.4, resetsAt: at(2 * H + 10 * 60_000) },
    { kind: 'seven_day', percentUsed: 65, resetsAt: at(76 * H) },
  ]
  on('command.register', () => ({ value: { command: 'x' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('ui.status', (_, e) => {
    lines.push(e.text)
    return { value: undefined }
  })
  on('session.usage', () => ({ value: { startedAt: T, context: { window: 200_000 }, rateLimits } }) as never)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const row = async (id: string, from = ui) => (await from.find({ type: 'Box', key: `usage-${id}` }))?.text
  expect(await row('session')).toMatch(/Session.*77% left.*resets in 2h 10m/s)
  expect(await row('week')).toMatch(/Week.*35% left.*resets in 3d 4h/s)
  expect(lines.filter(l => l !== undefined)).toEqual([])

  // A new reading shows at once, and the countdown goes on by itself.
  rateLimits = [{ ...rateLimits[0]!, percentUsed: 91 }, rateLimits[1]!]
  await $.session.measure({ context: { window: 200_000 }, rateLimits, changed: ['rateLimits'] } as never)
  expect(await row('session')).toMatch(/9% left/)
  await clock.advance(5 * 60_000)
  expect(await row('session')).toMatch(/resets in 2h 5m/)

  // A narrow chat keeps the numbers and lets the rest go.
  const slim = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 50 }, surface: 'desktop' })
  expect(await row('session', slim)).toMatch(/9% left/)
  expect(await row('session', slim)).not.toMatch(/2h/)
  await slim.unmount()
  await ui.unmount()

  // Green, amber, red; off a subscription nothing; a passed reset is no longer a reading.
  const tone = (percentUsed: number) => meters({ at: T, windows: [{ ...rateLimits[1]!, percentUsed }] }, T)[0]!.tone
  expect([0, 49, 50, 79, 80, 100].map(tone)).toEqual(['good', 'good', 'low', 'low', 'out', 'out'])
  expect(meters(null, T)).toEqual([])
  expect(usageLine(null, T)).toBeUndefined()
  expect(usageLine({ at: T, windows: rateLimits }, T + 3 * H)).toBe('Session just reset · Week 35% left, resets in 3d 1h')
})

test('a card that shows the same is the very same picture, however late it is', () => {
  const stat: SubStat = { calls: 2, errors: 0, totalMs: 5, lastAt: 1000, lastError: false, lastLabel: 'x' }
  const t: Twin = { status: 'busy', active: [], subs: Object.fromEntries(SUBS.map(k => [k, stat])) as Record<Subsystem, SubStat>, startedAt: 0, contextPct: 38, turns: 1, pulse: [] }
  for (const kind of ['twin', 'atc', 'delve'] as const) {
    const first = steady(kind, mini(kind, t, 1000, null, []))
    expect(steady(kind, mini(kind, t, 1450, null, []))).toBe(first)
    // Something new to tell one from the next draws it again.
    expect(steady(kind, mini(kind, t, 1450, null, []), 'another blow')).not.toBe(first)
  }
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

test('sound starts on at 30%, once for older settings too, and what is chosen after stays', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  const kept = new Map<string, unknown>([['sound-prefs-1', { volume: 0.6, isMuted: true, hasAmbience: true, style: 'rain' }]])
  on('store.get', (_, e) => ({ value: kept.get(e.key) }) as never)
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined } as never
  })
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.close', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  expect(DEFAULT_PREFS).toMatchObject({ volume: 0.3, isMuted: false })
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  expect(kept.get('sound-prefs-1')).toMatchObject({ volume: 0.3, isMuted: false, style: 'rain' })
  kept.set('sound-prefs-1', { volume: 0.8, isMuted: true, hasAmbience: true, style: 'rain' })
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  expect(kept.get('sound-prefs-1')).toMatchObject({ volume: 0.8, isMuted: true })
})

test('a burst of calls redraws the cards seldom and ends on the last one, and a pinned card at rest stops moving', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.close', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  let ticks = 0
  on('state.set', (_, e, next) => {
    if (String(e.key) === 'tick') ticks += 1
    return next(e)
  })
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(5000)
  ticks = 0
  // Thirty calls in three seconds: sixty writes.
  for (let i = 0; i < 30; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(100)
  }
  await clock.advance(1500)
  expect(ticks).toBeLessThan(8)
  expect(await ui.find({ type: 'Text', text: /30 steps/ })).toBeDefined()

  await ui.press({ key: 'chip-btn-twin' })
  const still = async () => (await ui.findAll({ type: 'Svg' })).filter(p => /play-state:paused/.test(String(p.props.source))).length
  expect(await still()).toBe(0)
  await clock.advance(40_000)
  expect(await still()).toBe(1)
  ticks = 0
  await clock.advance(120_000)
  expect(ticks).toBe(0)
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
    on('theme.set', () => {
      did.push('theme')
      return { value: { isDrawn: true, requestId: 'backdrop' } }
    })
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('tool.call', () => ({ result: {} }))

    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(70_000)
    const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
    expect((await band.find({ type: 'Box', key: 'chip-twin' })) === undefined).toBe(place.isHidden)
    await band.unmount()
    if (place.isHidden) expect(did).toEqual([])
    else for (const what of ['theme', 'command twin', 'command hud', 'command sound']) expect(did).toContain(what)
  })
