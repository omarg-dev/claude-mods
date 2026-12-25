import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { HudMode, SoundPrefs, SubStat, Subsystem, Twin } from '../types'

import { ACTIVE_MS, NAMES, SUBS, callsigns, fmtAge, fmtMs, scene } from './art'
import type { Sat } from './art'
import { MOTION_MS, asDelve, asFlights, card, clockKey, conflicts, doing, GROUND, icon, isLive, isResting, mini, momentsOf, steady } from './hud'
import type { Motion } from './hud'
import type { CardKind } from './hud'
import { AREAS, placeOf } from './moods'
import type { Place } from './moods'
import { PALETTE } from './palette'
import { anew, stilled } from './ink'
import { fileName, say } from './say'
import { DEFAULT_PREFS, STYLES, buildSound, describe, styleOf } from './sound'
import { BAR, WORD_COLOR, isLimits, meterBar, meterIcon, meters, usageLine } from './usage'
import type { Limits } from './usage'

// Claude Twin: a live model of this session.
// The backdrop behind the chat is the twin itself (a system topology that
// lights up as Claude uses each subsystem); the pane is its telemetry.

const PANE = 'session-twin'
const SCENE = 'twin'
// The theme key the desktop app draws as the page's surface, light or dark.
const PAGE = 'userMessageBackground'
const blank = (): SubStat => ({ calls: 0, errors: 0, totalMs: 0, lastAt: 0, lastError: false, lastLabel: '' })
const fresh = (now: number): Twin => ({
  subs: { fs: blank(), edit: blank(), shell: blank(), web: blank(), agents: blank(), mcp: blank(), sys: blank() },
  status: 'idle',
  startedAt: now,
  contextPct: null,
  turns: 0,
  pulse: [],
})

const twin = atom({ plugin: 'session-twin', key: 'twin' } as const, fresh(0), { shape: 'twin-1' })
const tick = atom({ plugin: 'session-twin', key: 'tick' } as const, 0)
const sound = atom({ plugin: 'session-twin', key: 'sound' } as const, DEFAULT_PREFS, { shape: 'sound-1' })
const SOUND_KEY = 'sound-prefs-1'
const LEVEL_KEY = 'sound-level-30'
const hudHidden = atom({ plugin: 'session-twin', key: 'hudHidden' } as const, false)
const HUD_KEY = 'hud-hidden-1'
// How each chip's card behaves, chosen by clicking the chip and kept across
// sessions: `auto` unfolds with activity, `pinned` stays open, `hidden` stays
// shut (a hover still peeks). A click steps auto, pinned, hidden, auto.
const modes = atom({ plugin: 'session-twin', key: 'modes' } as const, {} as Partial<Record<CardKind, HudMode>>)
const MODES_KEY = 'hud-modes-1'
// A card pressed for a panel of another mod: that mod hears this change and
// opens its own, since a panel belongs to the mod that opens it.
const ask = atom({ plugin: 'session-twin', key: 'ask' } as const, { kind: 'twin' as CardKind, n: 0 })
const NEXT_MODE: Record<HudMode, HudMode> = { auto: 'pinned', pinned: 'hidden', hidden: 'auto' }
const isMode = (v: unknown): v is HudMode => v === 'auto' || v === 'pinned' || v === 'hidden'
// Left to right.
const KINDS: readonly CardKind[] = ['atc', 'twin', 'delve']
// The first build opened the HUD as three widgets, which this app seats as
// side-pane tabs; they are closed once.
const OLD_WIDGETS = ['session-twin', 'hud-atc', 'hud-delve']
const CLEARED_KEY = 'widgets-cleared-1'

// A drawing's own size. A picture drawn without one takes no room until it has
// loaded, and a focused pane is measured before that: each redraw then threw its
// scroll back to the top.
function sized(source: string): { source: string; width?: number; height?: number } {
  const m = /<svg[^>]*? width="([\d.]+)" height="([\d.]+)"/.exec(source)
  return m === null ? { source } : { source, width: Number(m[1]), height: Number(m[2]) }
}

// Draws nothing and never changes. The app rebuilds the whole band on a redraw,
// except the boxes around an interactive picture that stayed the same: with one
// in each column the column itself stays, and so does the hover on it. Without,
// a redraw under the pointer shut the card it was on.
const ANCHOR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="1" height="1"><rect width="1" height="1" fill="none"/></svg>'

// Where the hero is in Delve, for the style of sound that follows it. The first
// area while Delve is off.
async function whereabouts($: EngineInterface): Promise<Place> {
  const d = asDelve(await $.state.get({ plugin: 'delve', key: 'game' } as never).then(r => r.value as unknown, () => undefined))
  return placeOf(d?.floor ?? 1, d?.monster.isBoss === true)
}
const placeKey = (p: Place) => `${p.area}/${p.depth}/${p.isBoss}`
// The place the sound was last made for.
let heardAt = ''

// The theme is one call: the backdrop and the sound go together.
async function applyTheme($: EngineInterface, prefs: SoundPrefs) {
  const place = await whereabouts($)
  heardAt = placeKey(place)
  // No frosting over the grid: the panels let it through as it is.
  const backdrop = { scene: SCENE, glass: { blur: 0, opacity: 0 } }
  const colors = PALETTE.theme
  const audio = buildSound(prefs, place)
  try {
    await $.theme.set(audio === undefined ? { colors, backdrop } : { colors, backdrop, sound: audio })
  } catch (error) {
    $.ui.log(`session-twin: sound refused, look only: ${String(error)}`)
    try {
      await $.theme.set({ colors, backdrop })
    } catch (again) {
      $.ui.log(`session-twin: backdrop not set: ${String(again)}`)
    }
  }
}

// How much of the plan's limits is left. The last reading is kept for every
// chat, so a new or idle one shows the newest. It is a row of the HUD; only the
// terminal, which has no HUD, gets the line under the prompt: that one is plain
// text, and the app writes the mod's name before it.
const LIMITS_KEY = 'plan-limits-1'
let limits: Limits | null = null
let shownLine: string | undefined
let isTerminal = false

async function showUsage($: EngineInterface, fresh: Limits['windows'] = []) {
  try {
    const now = await $.clock.now()
    if (fresh.length > 0) {
      limits = { at: now, windows: fresh }
      await $.store.set(LIMITS_KEY, limits)
    } else {
      const kept = await $.store.get(LIMITS_KEY)
      if (isLimits(kept) && kept.at > (limits?.at ?? 0)) limits = kept
    }
    const line = usageLine(limits, now)
    if (line === shownLine) return
    shownLine = line
    if (isTerminal) $.ui.status(line)
    else await update($, tick, x => x + 1)
  } catch (error) {
    $.ui.log(`twin: usage not shown: ${String(error)}`)
  }
}

async function setPrefs($: EngineInterface, fn: (p: SoundPrefs) => SoundPrefs) {
  let out: SoundPrefs = DEFAULT_PREFS
  await update($, sound, p => (out = fn(p)))
  await $.store.set(SOUND_KEY, out)
  await applyTheme($, out)
  return out
}

function isPrefs(v: unknown): v is SoundPrefs {
  const p = v as Partial<SoundPrefs> | null
  return typeof p === 'object' && p !== null && typeof p.volume === 'number' && typeof p.isMuted === 'boolean'
}

function classify(tool: string): Subsystem {
  if (/^(Read|Glob|Grep|LS|NotebookRead)$/.test(tool)) return 'fs'
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) return 'edit'
  if (/^(Bash|PowerShell|BashOutput|KillShell|KillBash|Monitor)$/.test(tool)) return 'shell'
  if (/^(WebFetch|WebSearch)$/.test(tool) || /^mcp__.*(browser|chrome|web_)/i.test(tool)) return 'web'
  if (/^(Agent|Task|SendMessage|Workflow)$/.test(tool)) return 'agents'
  if (tool.startsWith('mcp__')) return 'mcp'
  return 'sys'
}

const FILE_TOOLS = /^(Read|Edit|Write|MultiEdit|NotebookEdit|NotebookRead)$/

// The files touched, newest first; one that was ever edited stays marked so.
function touch(files: Twin['files'], path: string, isEdit: boolean, at: number): Twin['files'] {
  const old = (files ?? []).find(f => f.path === path)
  return [{ path, isEdit: isEdit || old?.isEdit === true, at }, ...(files ?? []).filter(f => f.path !== path)].slice(0, 12)
}

// What each subagent did last, for the satellites. Cosmetic, so it lives with
// this copy of the module and a reload starts it over.
const agentOps = new Map<string, string>()

async function satellites($: EngineInterface): Promise<Sat[]> {
  try {
    const list = (await $.agent.list()).filter(a => a.kind === 'local_agent')
    const names = callsigns(list)
    return list
      .filter(a => a.status === 'running' || a.status === 'pending' || a.status === 'waiting')
      .map(a => ({ callsign: names.get(a.id) ?? 'AGT', op: agentOps.get(a.id) ?? a.description, isHolding: a.status === 'waiting' }))
  } catch {
    return []
  }
}

// One instrument card, with the other mods' state read as it draws (any
// plugin may read any value; a missing mod reads as nothing).
// The other two mods' state, read as atoms so a drawing that reads them
// redraws when they change (a chest found at a turn's end, an agent landing).
const delveGame = atom({ plugin: 'delve', key: 'game' } as never, null as unknown)
const atcFlights = atom({ plugin: 'atc', key: 'flights' } as never, null as unknown)

type Others = { delve: ReturnType<typeof asDelve>; flights: ReturnType<typeof asFlights> }
async function others($: EngineInterface): Promise<Others> {
  // Should a subscribed read be refused, a one-off read still draws.
  const delve = await read($, delveGame).catch(() =>
    $.state.get({ plugin: 'delve', key: 'game' } as never).then(r => r.value as unknown, () => undefined),
  )
  const flights = await read($, atcFlights).catch(() =>
    $.state.get({ plugin: 'atc', key: 'flights' } as never).then(r => r.value as unknown, () => undefined),
  )
  return { delve: asDelve(delve), flights: asFlights(flights) }
}

// What the drawings show, as last written. They draw from this and not from the
// state itself: a drawing that reads a value is drawn again on every write of it,
// which is several a second while Claude works. `soon` says when instead.
const latest: { twin: Twin | null; delve: Others['delve'] | undefined; flights: Others['flights'] | undefined } = { twin: null, delve: undefined, flights: undefined }
async function seen($: EngineInterface): Promise<Others & { t: Twin }> {
  // Nothing written since this copy of the module came up: read it this once.
  const t = latest.twin ?? (await read($, twin))
  if (latest.delve !== undefined && latest.flights !== undefined) return { t, delve: latest.delve, flights: latest.flights }
  const o = await others($)
  return { t, delve: latest.delve ?? o.delve, flights: latest.flights ?? o.flights }
}
async function setTwin($: EngineInterface, fn: (t: Twin) => Twin): Promise<void> {
  await update($, twin, t => (latest.twin = fn(t)))
}

// What a click on a chip will do, for its accessible name.
const MODE_HINT: Record<HudMode, string> = {
  auto: 'Its card opens by itself; click to pin it open',
  pinned: 'Pinned open; click to hide it',
  hidden: 'Hidden; click to let it open by itself again',
}

// When each card last opened or closed, for its ease in and out. Cosmetic:
// a reload starts it over, with no motion on the first draw.
const shift = new Map<CardKind, { live: boolean; at: number }>()
// The mode a click just chose, until it is drawn. The pointer is on the chip
// then, so its card is in view already and must not fade in or out.
const clicked = new Map<CardKind, HudMode>()

// The app shows its side area for a mod's panel only when none was open before:
// with one still open but the area hidden, opening another shows nothing. So a
// press on a card closes every panel of these mods, and opens its own once the
// app has seen them go.
const SETTLE_MS = 200

// A card that is folded away is drawn again this often at most while Claude
// works. It is seen only under a hover, and the app reads every picture it is
// handed, shown or not.
const FOLDED_MS = 30_000
const folded = new Map<CardKind, { source: string; at: number }>()

const agents = (n: number) => `${n} agent${n === 1 ? '' : 's'}`

// What a press on a card opens, for its accessible name.
const CARD_OPENS: Record<CardKind, string> = {
  twin: 'Open what Claude has been doing',
  atc: 'Open the subagents panel',
  delve: 'Open the shop',
}

// What each chip says, in a word or two.
function chipWords(t: Twin, now: number, delve: ReturnType<typeof asDelve>, flights: ReturnType<typeof asFlights>) {
  const count = SUBS.reduce((n, s) => n + t.subs[s].calls, 0)
  const air = flights.filter(f => f.status === 'running' || f.status === 'pending' || f.status === 'waiting').length
  const landed = flights.filter(f => f.endedAt !== null && now - f.endedAt < 12_000).length
  const clash = conflicts(flights)
  const isLow = delve !== null && delve.hp / (20 + delve.up.armor * 10) < 0.35
  const hasChest = delve !== null && delve.chest !== null && delve.chest.expiresAt > now
  return {
    twin: {
      name: 'Twin',
      text: `${t.status === 'busy' ? 'working' : t.status === 'waiting' ? 'waiting' : 'idle'} · ${count} step${count === 1 ? '' : 's'}`,
      isAlert: false,
    },
    atc: {
      name: 'ATC',
      text: clash > 0 ? `${agents(air)} · ${clash} clash${clash > 1 ? 'es' : ''}` : air > 0 ? `${agents(air)} working` : landed > 0 ? `${agents(landed)} done` : 'no agents',
      isAlert: clash > 0,
    },
    delve: {
      name: 'Delve',
      text: delve === null ? 'off' : `Floor ${delve.floor}${delve.scenes > 0 ? ' · paused for a scene' : `${delve.monster.isBoss ? ' boss' : ''}${hasChest ? ' · chest' : ''}${isLow ? ' · low hp' : ''}`}`,
      isAlert: (delve !== null && delve.scenes > 0) || hasChest || isLow,
    },
  }
}

// A panel's column in points, near enough, and a width no panel reaches: the app
// cuts a picture to the room there is, so asking for more than that fills it.
const CELL = 7.6
const FULL = 4096

async function cardSvg($: EngineInterface, kind: CardKind, columns: number): Promise<{ source: string; width: number; height: number }> {
  const { t, delve, flights } = await seen($)
  const now = await $.clock.now()
  const { source, height } = card(kind, t, now, delve, flights, columns * CELL)
  // A blow that still plays would play again from its start in an earlier picture.
  const last = kind === 'delve' && delve !== null ? Math.max(delve.lastHit?.at ?? 0, delve.lastBuy?.at ?? 0, delve.lastKill ?? 0, delve.firedAt ?? 0) : 0
  const shown = steady(`panel ${kind}`, isResting(t, now, delve, flights) ? stilled(source) : source, now - last < 4000 ? String(now) : '')
  return { source: anew(shown), height, width: FULL }
}

const GAP_MS = 3000
// What the clock alone had changed when the band and the panel were last
// drawn: they are drawn again once it reads otherwise.
const drawnAt = new Map<'band' | 'panel', string>()
// Draws the band and the panel again, at most once in `GAP_MS` however much is
// going on: the app takes the whole row apart and builds it anew each time.
let soonAt = 0
let isWaiting = false
async function soon($: EngineInterface): Promise<void> {
  if (drawnAt.size === 0 || isWaiting) return
  const now = await $.clock.now()
  const wait = soonAt + GAP_MS - now
  if (isWaiting) return
  if (wait > 0) {
    isWaiting = true
    $.clock.after(wait, () => {
      isWaiting = false
      void soon($)
    })
    return
  }
  soonAt = now
  await update($, tick, x => x + 1)
}

// Whether this is a Cowork chat, on Claude's servers or on this computer. Plugins
// of a claude.ai account load there too, and these mods are for Claude Code, so
// every hook that acts by itself steps aside there. Asked once: it never changes.
let cowork: Promise<boolean> | undefined
async function askCowork($: EngineInterface): Promise<boolean> {
  try {
    const from = (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) ?? ''
    return from.startsWith('remote_cowork') || from === 'local-agent' || Boolean(await $.env.get('CLAUDE_CODE_IS_COWORK'))
  } catch {
    return false
  }
}
function isCowork($: EngineInterface): Promise<boolean> {
  return (cowork ??= askCowork($))
}

export const register: Register = on => {
  // Numbers the running calls, to take the right one off when it ends.
  let seq = 0

  on('session.start', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const now = await $.clock.now()
    await setTwin($, t => ({ ...t, startedAt: t.startedAt === 0 ? now : t.startedAt, active: [] }))
    await $.command.register({ name: 'twin', description: 'Open the Claude Twin panel: what Claude is doing, has done and which files it touched', immediate: true })
    await $.command.register({
      name: 'hud',
      description: 'HUD above the prompt: /hud shows or hides it, /hud reset puts every chip back to opening by itself',
      argumentHint: '[reset]',
    })
    await $.command.register({
      name: 'sound',
      description: 'Twin sound: /sound 0-100, /sound mute, /sound unmute, or a style: /sound felt, rain, arcade or delve',
      argumentHint: '[0-100 | mute | unmute | felt | rain | arcade | delve]',
    })

    const stored = await $.store.get(SOUND_KEY)
    // Once, for whoever has settings from when it started at 60%: on, at the new
    // volume, in the style they picked. What they change after that stays.
    const isRenewed = (await $.store.get(LEVEL_KEY)) === true
    const prefs = !isPrefs(stored) ? DEFAULT_PREFS : isRenewed ? stored : { ...stored, volume: DEFAULT_PREFS.volume, isMuted: false }
    if (!isRenewed) {
      await $.store.set(SOUND_KEY, prefs)
      await $.store.set(LEVEL_KEY, true)
    }
    await update($, sound, () => prefs)
    await applyTheme($, prefs)

    const isHidden = (await $.store.get(HUD_KEY)) === true
    await update($, hudHidden, () => isHidden)
    const kept = await $.store.get(MODES_KEY)
    if (typeof kept === 'object' && kept !== null) {
      const ok = Object.fromEntries(Object.entries(kept).filter(([k, v]) => (KINDS as readonly string[]).includes(k) && isMode(v)))
      await update($, modes, () => ok)
    }
    if ((await $.store.get(CLEARED_KEY)) !== true) {
      for (const id of OLD_WIDGETS) void $.ui.close({ id }).catch(() => undefined)
      await $.store.set(CLEARED_KEY, true)
    }

    // Takes away the line an earlier version left under the prompt.
    if (!isTerminal) $.ui.status(undefined)
    await showUsage($, await $.session.usage().then(u => u.rateLimits, () => []))
    $.clock.every(60_000, () => void showUsage($))

    // Keeps the topology honest: hot edges cool down a few seconds after use,
    // and an open card closes once its instrument goes quiet.
    $.clock.every(2000, () => {
      void (async () => {
        const n = await $.clock.now()
        // The hero walked into another area: its ambience fades in.
        const heard = await read($, sound)
        if (!heard.isMuted && styleOf(heard).id === 'delve' && placeKey(await whereabouts($)) !== heardAt) await applyTheme($, heard)
        if (drawnAt.size === 0) return
        const o = await others($)
        const key = clockKey(await read($, twin), n, o.delve, o.flights)
        if ([...drawnAt.values()].every(k => k === key)) return
        // Marked as drawn here: a panel that has closed never will be.
        for (const part of drawnAt.keys()) drawnAt.set(part, key)
        await update($, tick, x => x + 1)
      })()
    })

    return next(e)
  })

  on('command.run', { command: 'hud' }, async ($, e) => {
    if ((e.args ?? '').trim().toLowerCase() === 'reset') {
      await update($, modes, () => ({}))
      await $.store.set(MODES_KEY, {})
      await update($, hudHidden, () => false)
      await $.store.set(HUD_KEY, false)
      return { text: 'HUD reset: every chip opens by itself again.' }
    }
    let isHidden = false
    await update($, hudHidden, h => (isHidden = !h))
    await $.store.set(HUD_KEY, isHidden)
    return { text: isHidden ? 'HUD hidden. /hud brings it back.' : 'HUD shown above the prompt.' }
  })


  // The HUD, in the band above the prompt (part of the chat column, so no
  // panel covers it): three small chips. A chip's card unfolds by itself while
  // its instrument has something going on, and on hover at any time.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.plugin !== $.plugin.name) return next(e)
    if (await isCowork($)) return next(e)
    if (e.surface === 'terminal' && !isTerminal) {
      isTerminal = true
      $.ui.status(shownLine)
    }
    if (e.surface === 'terminal' || e.props.hasSurvey || (await read($, hudHidden))) {
      drawnAt.delete('band')
      return next(e)
    }
    await read($, tick)
    const { t, ...o } = await seen($)
    const now = await $.clock.now()
    const { Box, Button, Svg, Text } = $.ui.resolve(e)
    const words = chipWords(t, now, o.delve, o.flights)
    const usage = meters(limits, now)
    const room = e.props.bodyColumns
    const chosen = await read($, modes)
    const state = KINDS.map(k => {
      const live = isLive(k, t, now, o.delve, o.flights)
      const mode: HudMode = chosen[k] ?? 'auto'
      const isOpen = mode === 'pinned' || (mode === 'auto' && live)
      const was = shift.get(k)
      const isClick = clicked.get(k) === mode
      if (isClick) clicked.delete(k)
      if (was === undefined || (isClick && was.live !== isOpen)) shift.set(k, { live: isOpen, at: now - MOTION_MS })
      else if (was.live !== isOpen) {
        shift.set(k, { live: isOpen, at: now })
        // Redraw once the card has eased out, to take it away.
        if (!isOpen) $.clock.after(MOTION_MS + 60, () => void update($, tick, x => x + 1))
      }
      const since = now - (shift.get(k)?.at ?? 0)
      const isLeaving = !isOpen && since < MOTION_MS
      const motion: Motion = since < MOTION_MS ? { dir: isOpen ? 'in' : 'out', ms: since } : null
      return { k, live, mode, isShown: isOpen || isLeaving, motion }
    })
    drawnAt.set('band', clockKey(t, now, o.delve, o.flights))
    const isStill = isResting(t, now, o.delve, o.flights)
    const picture = (k: CardKind, isShown: boolean, motion: Motion) => {
      const old = folded.get(k)
      if (!isShown && t.status === 'busy' && old !== undefined && now - old.at < FOLDED_MS) return old.source
      const drawn = mini(k, t, now, o.delve, o.flights, motion)
      // A folded one costs nothing until it is hovered, and then it should move.
      const source = steady(`card ${k}`, isStill && isShown && motion === null ? stilled(drawn) : drawn, `${motion?.dir ?? ''} ${k === 'delve' ? momentsOf(o.delve) : ''}`)
      folded.set(k, { source, at: now })
      return source
    }
    const step = (k: CardKind, mode: HudMode) => async () => {
      let out: Partial<Record<CardKind, HudMode>> = {}
      clicked.set(k, NEXT_MODE[mode])
      await update($, modes, m => (out = { ...m, [k]: NEXT_MODE[mode] }))
      await $.store.set(MODES_KEY, out)
    }
    const openPanel = (k: CardKind) => async () => {
      await $.ui.close({ id: PANE }).catch(() => undefined)
      // The other two close theirs on hearing this, and the one asked for opens.
      await update($, ask, a => ({ kind: k, n: a.n + 1 }))
      if (k !== 'twin') return
      await new Promise<void>(done => void $.clock.after(SETTLE_MS, () => done()))
      await $.ui.open({ id: PANE, title: 'Claude Twin' })
    }
    // Each instrument is one keyed column, a third of the band wide: its card
    // above, its chip below. Hovering the column reveals a hidden card in
    // place, so nothing beside it moves.
    //
    // The desktop app lays a light wash on the band, so the row is filled with
    // the page's own color and grown over the band's padding to cover it; the
    // app clips it at the band's edge. The bottom stops at that padding (1.4
    // half-lines): any further and the band would scroll.
    //
    // The app zeroes the vertical margins of a band's outermost box, and of the
    // boxes inside it while each is an only child. The empty first box makes the
    // row one of two, so its margins stand.
    const cover =
      e.surface === 'desktop'
        ? { backgroundColor: PAGE, marginX: -3, paddingX: 3, marginTop: -2, paddingTop: 2, marginBottom: -1.4, paddingBottom: 1.4 }
        : {}
    return (
      <Box flexDirection="column">
        <Box height={0} />
        <Box key="hud-cover" flexDirection="column" gap="xs" {...cover}>
        <Box key="hud-row" flexDirection="row" alignItems="flex-end" gap="sm">
        {state.map(({ k, live, mode, isShown, motion }) => (
          <Box key={`chip-${k}`} width="33%" flexDirection="column">
            <Box display={isShown ? 'flex' : 'none'} hover={isShown ? undefined : { display: 'flex' }}>
              <Button key={`card-${k}`} plain label={`${words[k].name}: ${words[k].text}. ${CARD_OPENS[k]}`} onPress={openPanel(k)}>
                <Svg {...sized(picture(k, isShown, motion))} alt={`${words[k].name}: ${words[k].text}`} />
              </Button>
            </Box>
            <Svg source={ANCHOR} alt="" width={1} height={4} isInteractive />
            <Button
              key={`chip-btn-${k}`}
              plain
              label={`${words[k].name}: ${words[k].text}. ${MODE_HINT[mode]}`}
              onPress={step(k, mode)}
            >
              <Box flexDirection="row" gap="xs" alignItems="center">
                <Svg source={icon(k, live, words[k].isAlert)} alt={words[k].name} width={18} height={18} />
                <Text dimColor={!live} bold={live}>
                  {words[k].text}
                </Text>
                {mode !== 'auto' && <Text dimColor>{mode === 'pinned' ? '· pinned' : '· hidden'}</Text>}
              </Box>
            </Button>
          </Box>
        ))}
        </Box>
        {usage.length > 0 && (
          <Box key="usage-row" flexDirection="row" justifyContent="space-between" gap="sm">
            {usage.map(m => (
              <Box key={`usage-${m.id}`} flexDirection="row" gap="xs" alignItems="center">
                <Svg source={meterIcon(m)} alt="" width={18} height={18} />
                <Text>{m.name}</Text>
                <Svg source={meterBar(m)} alt={`${m.name}: ${m.words}`} {...BAR} />
                {m.tone === 'unknown' ? <Text dimColor>{m.words}</Text> : <Text color={WORD_COLOR[m.tone]} weight="semibold" tabular>{m.words}</Text>}
                {m.reset !== null && room >= 56 && <Text dimColor tabular>{room >= 84 ? `resets in ${m.reset}` : m.reset}</Text>}
              </Box>
            ))}
          </Box>
        )}
        </Box>
      </Box>
    )
  })

  on('command.run', { command: 'twin' }, async $ => {
    void $.ui.open({ id: PANE, title: 'Claude Twin' })
    return { text: 'Claude Twin opened.' }
  })

  on('session.state', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const status = e.status
    await setTwin($, t => {
      // Nothing of Claude's own runs once it is idle, however a call ended.
      const active = status === 'idle' ? (t.active ?? []).filter(a => a.isAgent) : t.active
      return t.status === status && active?.length === t.active?.length ? t : { ...t, status, active }
    })
    void soon($)
    return next(e)
  })

  on('command.run', { command: 'sound' }, async ($, e) => {
    const arg = (e.args ?? '').trim().toLowerCase()
    const level = Number.parseInt(arg, 10)
    const out = await setPrefs($, p => {
      if (arg === 'mute' || arg === 'off') return { ...p, isMuted: true }
      if (arg === 'unmute' || arg === 'on') return { ...p, isMuted: false }
      const style = STYLES.find(s => s.id === arg)
      if (style !== undefined) return { ...p, style: style.id, isMuted: false }
      if (Number.isFinite(level)) return { ...p, isMuted: level <= 0, volume: Math.max(0, Math.min(100, level)) / 100 }
      return p
    })
    return { text: `Twin sound: ${describe(out)}. The desktop app plays it while its window is in front; the speaker button in the title bar switches it on or off.` }
  })

  on('tool.call', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const sub = classify(String(e.tool))
    const input = e as unknown as Record<string, unknown>
    const said = say(String(e.tool), input)
    const isAgent = e.agentId !== undefined
    const label = isAgent ? `Agent: ${said}` : said
    const path = typeof input.file_path === 'string' ? input.file_path : typeof input.notebook_path === 'string' ? input.notebook_path : ''
    const id = ++seq
    const start = await $.clock.now()
    if (e.agentId !== undefined) agentOps.set(e.agentId, said)
    await setTwin($, t => ({
      ...t,
      subs: { ...t.subs, [sub]: { ...t.subs[sub], lastAt: start, lastLabel: label, lastError: false } },
      active: [...(t.active ?? []), { id, label, sub, isAgent }].slice(-20),
      files: path !== '' && FILE_TOOLS.test(String(e.tool)) ? touch(t.files, path, sub === 'edit', start) : t.files,
    }))
    void soon($)

    // Off the list in the same write that counts it: each write redraws the band.
    const without = (t: Twin) => (t.active ?? []).filter(a => a.id !== id)
    const ran = await next(e).catch(async (error: unknown) => {
      await setTwin($, t => ({ ...t, active: without(t) }))
      void soon($)
      throw error
    })

    const end = await $.clock.now()
    const isError = ran.deny !== undefined || ran.isError === true
    const ms = end - start
    await setTwin($, t => {
      const s = t.subs[sub]
      return {
        ...t,
        active: without(t),
        pulse: [...t.pulse, isError ? -Math.max(1, ms) : Math.max(1, ms)].slice(-40),
        subs: {
          ...t.subs,
          [sub]: {
            ...s,
            calls: s.calls + 1,
            errors: s.errors + (isError ? 1 : 0),
            totalMs: s.totalMs + ms,
            lastAt: end,
            lastError: isError,
          },
        },
      }
    })
    void soon($)

    return ran
  })

  on('session.measure', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    await showUsage($, e.rateLimits)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const result = await next(e)
    try {
      const usage = await $.session.usage()
      const pct = usage.context.percent ?? null
      await setTwin($, t => ({ ...t, turns: t.turns + 1, contextPct: pct }))
    } catch {
      await setTwin($, t => ({ ...t, turns: t.turns + 1 }))
    }
    void soon($)
    return result
  })

  // The other two mods' news: kept for the next drawing, which comes soon.
  on('state.set', { plugin: 'delve', key: 'game' } as never, (async ($: EngineInterface, e: { value?: unknown }, next: (e: unknown) => Promise<unknown>) => {
    const ran = await next(e)
    latest.delve = asDelve(e.value)
    void soon($)
    return ran
  }) as never)
  on('state.set', { plugin: 'atc', key: 'flights' } as never, (async ($: EngineInterface, e: { value?: unknown }, next: (e: unknown) => Promise<unknown>) => {
    const ran = await next(e)
    latest.flights = asFlights(e.value)
    void soon($)
    return ran
  }) as never)

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE) return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    // On the desktop, behind the chat: the still grid, with all that moves
    // over it drawn by the shader. It reads no live value, so nothing redraws it.
    if (e.surface === 'desktop')
      return (
        <Shader module="./ripple.ts">
          <Svg source={GROUND} alt="A dark, slowly fading grid" />
        </Shader>
      )
    await read($, tick)
    const t = await read($, twin)
    const now = await $.clock.now()
    const sats = await satellites($)
    return <Svg source={scene(t, now, sats)} alt={`Claude Twin topology: ${t.status}`} />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    await read($, tick)
    const { t, ...news } = await seen($)
    const prefs = await read($, sound)
    const step = (d: number) => () =>
      setPrefs($, p => ({ ...p, isMuted: false, volume: Math.round(Math.max(0.1, Math.min(1, p.volume + d)) * 10) / 10 }))
    const now = await $.clock.now()
    const { Box, Text, Progress, Button } = $.ui.resolve(e)
    const total = SUBS.reduce((n, s) => n + t.subs[s].calls, 0)
    const errors = SUBS.reduce((n, s) => n + t.subs[s].errors, 0)
    drawnAt.set('panel', clockKey(t, now, news.delve, news.flights))
    const dot = t.status === 'busy' ? '●' : t.status === 'waiting' ? '◐' : '○'
    const statusColor = t.status === 'busy' ? 'success' : t.status === 'waiting' ? 'warning' : undefined
    const ctx = t.contextPct

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="xs">
          <Text bold color={statusColor}>
            {dot} CLAUDE · {t.status}
          </Text>
          <Text dimColor>
            {total} steps · {errors} failed · memory {ctx === null ? '--' : `${Math.round(ctx)}%`} · ♪ {describe(prefs)}
          </Text>
        </Box>
      )
    }

    let cards = null
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      cards = (
        <Box flexDirection="column" gap="sm">
          <Svg {...await cardSvg($, 'twin', e.props.bodyColumns)} alt={`Session twin: Claude ${t.status}`} />
          <Svg {...await cardSvg($, 'atc', e.props.bodyColumns)} alt="ATC radar of subagents" />
          <Svg {...await cardSvg($, 'delve', e.props.bodyColumns)} alt="Delve: the idle dungeon fight" />
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap="sm">
        {cards}
        {cards === null && (
          <Box flexDirection="column">
            <Text bold color={statusColor}>
              {dot} {doing(t).now}
            </Text>
            <Text dimColor>{doing(t).then}</Text>
          </Box>
        )}
        <Box flexDirection="column" gap="xs">
          <Text bold>Files this session</Text>
          {(t.files ?? []).length === 0 && <Text dimColor>None yet. Files Claude reads or edits are listed here.</Text>}
          {(t.files ?? []).map(f => (
            <Box flexDirection="row" justifyContent="space-between" gap="sm">
              <Text>{fileName(f.path)}</Text>
              <Text color={f.isEdit ? 'suggestion' : undefined} dimColor={!f.isEdit}>
                {f.isEdit ? 'edited' : 'read'} · {fmtAge(now - f.at)} ago
              </Text>
            </Box>
          ))}
        </Box>
        <Progress label="Memory of this chat" value={ctx === null ? 0 : ctx / 100} valueText={ctx === null ? 'unknown yet' : `${Math.round(ctx)}%`} />
        <Box flexDirection="column">
          {SUBS.map(s => {
            const st = t.subs[s]
            const isHot = now - st.lastAt < ACTIVE_MS
            const avg = st.calls > 0 ? fmtMs(st.totalMs / st.calls) : '—'
            const share = total > 0 ? st.calls / total : 0
            return (
              <Box flexDirection="column">
                <Text color={st.lastError && isHot ? 'error' : isHot ? 'success' : undefined} dimColor={st.calls === 0}>
                  {isHot ? '▶ ' : ''}{NAMES[s]} · {st.calls} steps · {avg} each
                  {st.errors > 0 ? ` · ${st.errors} failed` : ''}
                </Text>
                <Box width="100%" height={0.3} backgroundColor="promptBorder">
                  <Box width={`${Math.round(share * 100)}%`} height={0.3} backgroundColor={st.errors > 0 ? 'warning' : 'success'} />
                </Box>
              </Box>
            )
          })}
        </Box>
        <Box flexDirection="column" gap="xs">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
            <Text bold>♪ Sound · {describe(prefs)}</Text>
            <Box flexDirection="row" gap="xs">
              <Button key="vol-down" label="−" onPress={step(-0.1)} />
              <Button key="vol-up" label="+" onPress={step(0.1)} />
              <Button
                key="mute"
                variant={prefs.isMuted ? 'primary' : undefined}
                label={prefs.isMuted ? 'Unmute' : 'Mute'}
                onPress={() => setPrefs($, p => ({ ...p, isMuted: !p.isMuted }))}
              />
            </Box>
          </Box>
          {!prefs.isMuted && (
            <Progress label="Volume" value={prefs.volume} valueText={`${Math.round(prefs.volume * 100)}%`} />
          )}
          <Box flexDirection="row" gap="xs">
            {STYLES.map(o => (
              <Button
                key={`style-${o.id}`}
                variant={styleOf(prefs).id === o.id ? 'primary' : undefined}
                label={o.name}
                onPress={() => setPrefs($, p => ({ ...p, style: o.id, isMuted: false }))}
              />
            ))}
          </Box>
          <Text dimColor>{styleOf(prefs).what}</Text>
          {styleOf(prefs).id === 'delve' && !prefs.isMuted && <Text>Now: {AREAS[(await whereabouts($)).area]}</Text>}
          <Text dimColor>To hear it, press the speaker in this chat's title bar once. It plays while the Claude window is in front, whether this panel is open or not.</Text>
        </Box>
      </Box>
    )
  })
}
