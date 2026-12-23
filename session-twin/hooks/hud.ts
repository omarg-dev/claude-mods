// The session HUD: three instruments (the twin's topology, an ATC radar of
// subagents, the Delve fight). `strip` draws them small, side by side, for the
// band above the prompt, which lives in the chat column so no panel covers it;
// `card` draws one large, for the /twin pane.

import type { Twin } from '../types'
import { ACTIVE_MS, NAMES, SUBS, fmtAge } from './art'
import { BEAT_MS, blowText, cssFor, healthBar, scene, soulBar, textHeight, textScale, words } from './pixels'
import type { Gear, Levels, Scene } from './pixels'
import { steady } from './ink'
import { fileName } from './say'

// What the HUD reads of the other two mods' state. Kept loose on purpose:
// either mod may be missing, older or newer, so every field is checked.
export type DelveView = {
  gold: number
  floor: number
  kills: number
  hp: number
  shards: number
  monster: { name: string; sprite: number; hp: number; max: number; isBoss: boolean; hue?: number }
  up: Levels
  chest: { gold: number; expiresAt: number } | null
  // How many upgrades the gold covers now; Delve counts them.
  canBuy: number
  // Whether a scene of its story waits, with the game paused until it is watched.
  scenes: number
  // How many soul gifts the shards cover, the most health there can be, and the
  // soul fire: 1 is a full bar, null while the hero has none.
  gifts: number
  hpMax: number
  fire: number | null
  past: { armor: number; blade: number } | null
  echoAt: number
  firedAt: number
  lastHit: { text: string; isCrit: boolean; isHurt: boolean; at: number } | null
  lastKill: number
  lastBuy: { id: Gear; at: number } | null
  log: string[]
}

export type FlightView = {
  id: string
  callsign: string
  type: string
  description: string
  status: string
  startedAt: number
  endedAt: number | null
  tools: number
  errors: number
  lastOp: string
  files: { path: string; mode: 'r' | 'w'; at: number }[]
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d)

// An atom kept with a shape tag is stored as { shape, value }.
const unwrap = (v: unknown): unknown => (isObj(v) && typeof v.shape === 'string' && 'value' in v ? v.value : v)

const GEAR: readonly Gear[] = ['blade', 'coin', 'eye', 'armor', 'familiar', 'mine']

export function asDelve(raw: unknown): DelveView | null {
  const v = unwrap(raw)
  if (!isObj(v) || !isObj(v.monster)) return null
  const m = v.monster
  const up = isObj(v.up) ? v.up : {}
  const hit = isObj(v.lastHit) ? v.lastHit : null
  const chest = isObj(v.chest) ? v.chest : null
  const buy = isObj(v.lastBuy) ? v.lastBuy : null
  const bought = GEAR.find(g => g === buy?.id)
  const soul = isObj(v.soul) ? v.soul : {}
  const gifts = isObj(soul.gifts) ? soul.gifts : {}
  const past = isObj(soul.past) ? soul.past : up
  return {
    gold: num(v.gold),
    floor: num(v.floor, 1),
    kills: num(v.kills),
    hp: num(v.hp),
    shards: num(v.shards),
    monster: { name: str(m.name, '???'), sprite: num(m.sprite), hp: num(m.hp), max: Math.max(1, num(m.max, 1)), isBoss: m.isBoss === true, ...(typeof m.hue === 'number' ? { hue: m.hue } : {}) },
    up: Object.fromEntries(GEAR.map(g => [g, num(up[g])])) as Levels,
    chest: chest === null ? null : { gold: num(chest.gold), expiresAt: num(chest.expiresAt) },
    canBuy: num(v.canBuy),
    scenes: num(v.scenes),
    gifts: num(v.gifts),
    hpMax: num(v.hpMax, 20 + num(up.armor) * 10),
    fire: num(gifts.fire) > 0 ? num(soul.charge) : null,
    past: num(gifts.past) > 0 ? { armor: num(past.armor), blade: num(past.blade) } : null,
    echoAt: num(soul.echoAt),
    firedAt: num(soul.firedAt),
    lastHit: hit === null ? null : { text: str(hit.text), isCrit: hit.isCrit === true, isHurt: hit.isHurt === true, at: num(hit.at) },
    lastKill: num(v.lastKill),
    lastBuy: bought === undefined ? null : { id: bought, at: num(buy?.at) },
    log: Array.isArray(v.log) ? v.log.filter((x): x is string => typeof x === 'string') : [],
  }
}

export function asFlights(raw: unknown): FlightView[] {
  const v = unwrap(raw)
  if (!Array.isArray(v)) return []
  return v.filter(isObj).map(f => ({
    id: str(f.id),
    callsign: str(f.callsign, 'AGT'),
    type: str(f.type, 'agent'),
    description: str(f.description),
    status: str(f.status, 'running'),
    startedAt: num(f.startedAt),
    endedAt: typeof f.endedAt === 'number' ? f.endedAt : null,
    tools: num(f.tools),
    errors: num(f.errors),
    lastOp: str(f.lastOp),
    files: Array.isArray(f.files)
      ? f.files.filter(isObj).map(x => ({ path: str(x.path), mode: x.mode === 'w' ? ('w' as const) : ('r' as const), at: num(x.at) }))
      : [],
  }))
}

const ENTITY: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;', '\\': '/' }
const esc = (s: string) => s.replace(/[\u0000-\u001f]/g, ' ').replace(/[<>&"'\\]/g, c => ENTITY[c] ?? '')

// Roughly how wide a text is drawn in the system font, in px, on the wide
// side: an SVG cannot measure its own text.
function widthOf(text: string, size: number): number {
  let em = 0
  for (const c of text) em += /[iljtfrI.,:;'!|() ]/.test(c) ? 0.33 : /[mwMW@%]/.test(c) ? 0.9 : /[A-Z0-9]/.test(c) ? 0.64 : 0.55
  return em * size
}

// A text in lines no wider than `w`, at most `max` of them, broken between
// words; only what will not fit in the last line is left off, behind an ellipsis.
export function wrap(text: string, w: number, size: number, max: number): string[] {
  const lines: string[] = []
  let line = ''
  for (let word of text.split(' ').filter(Boolean)) {
    if (line !== '' && widthOf(`${line} ${word}`, size) <= w) {
      line += ` ${word}`
      continue
    }
    if (line !== '') lines.push(line)
    while (widthOf(word, size) > w) {
      let n = word.length - 1
      while (n > 1 && widthOf(word.slice(0, n), size) > w) n--
      lines.push(word.slice(0, n))
      word = word.slice(n)
    }
    line = word
  }
  if (line !== '') lines.push(line)
  if (lines.length <= max) return lines
  let last = lines[max - 1] ?? ''
  while (last !== '' && widthOf(`${last}…`, size) > w) last = last.slice(0, -1)
  return [...lines.slice(0, max - 1), `${last.trimEnd()}…`]
}

const textLines = (lines: readonly string[], x: number, y: number, step: number, cls: string, extra = '') =>
  lines.map((l, i) => `<text class="${cls}" x="${f1(x)}" y="${f1(y + i * step)}"${extra}>${esc(l)}</text>`).join('')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}~` : s)
const f1 = (n: number) => n.toFixed(1)
const fmtN = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : String(Math.round(n)))

// ---------- panel chrome ----------

// What sits at the right edge, however wide the drawing: 0 is that edge.
const atRight = (art: string) => `<svg x="100%" overflow="visible">${art}</svg>`

function panel(h: number, title: string, right: string, cls = ''): string {
  const c = 10
  return `<g class="pnl ${cls}">
<rect class="pbg" width="100%" height="${h}" rx="6"/>
<path class="brk" d="M0 ${c}V0H${c}M0 ${h - c}V${h}H${c}"/>${atRight(`<path class="brk" d="M-${c} 0H0V${c}M-${c} ${h}H0V${h - c}"/>`)}
<text class="ptl" x="12" y="18">${esc(title)}</text>
${atRight(`<text class="ptr" x="-12" y="18">${esc(right)}</text>`)}
</g>`
}

// ---------- 1. the twin ----------

const steps = (n: number) => `${fmtN(n)} step${n === 1 ? '' : 's'}`

// What Claude is doing, as a sentence, and one line of context under it.
export function doing(t: Twin): { now: string; then: string } {
  const live = t.active ?? []
  const top = live[live.length - 1]
  const recent = [...SUBS].sort((a, b) => t.subs[b].lastAt - t.subs[a].lastAt)[0]
  const last = recent === undefined ? '' : t.subs[recent].lastLabel
  const lastly = last === '' ? '' : `Last: ${last}`
  if (t.status === 'waiting') return { now: 'Waiting for you', then: top?.label ?? lastly }
  if (top !== undefined) return { now: top.label, then: live.length > 1 ? `and ${live.length - 1} more at once` : '' }
  return t.status === 'busy' ? { now: 'Thinking', then: lastly } : { now: last === '' ? 'Ready' : 'Done', then: lastly }
}

// The twin's picture: Claude on the left, wired to everything it can use on
// the right, each by its full name with how often it was used. The wire in use
// flows. `big` adds what each was last used for, and how long steps took.
function twinDraw(t: Twin, now: number, W: number, H: number, big: boolean, agentsHot: boolean): string {
  const says = doing(t)
  const tw = W - 24
  const size = big ? 15 : 12
  const head = wrap(says.now, tw, size, 2)
  // The second line gives way to a sentence that needs both.
  const thenLines = says.then === '' || (head.length > 1 && !big) ? [] : wrap(says.then, tw, big ? 11 : 9.5, 1)
  const hy = big ? 44 : 37
  const out = [
    textLines(head, 12, hy, size + 2, `say${big ? ' b' : ''} ${t.status}`),
    textLines(thenLines, 12, hy + head.length * (size + 2) - (big ? 0 : 1), 12, `soft${big ? ' b' : ''}`),
  ]

  // The wiring.
  const top = big ? 88 : 63
  const pitch = big ? 34 : 13
  const hub = big ? 34 : 17
  const hx = big ? 62 : 37
  const cy = top + (pitch * (SUBS.length - 1)) / 2 - (big ? 6 : 8)
  const nx = big ? (W < 360 ? 134 : 160) : 88
  const running = new Set((t.active ?? []).map(a => a.sub))
  SUBS.forEach((s, i) => {
    const st = t.subs[s]
    const y = top + i * pitch
    const isHot = running.has(s) || now - st.lastAt < ACTIVE_MS || (s === 'agents' && agentsHot)
    const isErr = st.lastError && now - st.lastAt < ACTIVE_MS * 3
    const cls = isErr ? 'err' : isHot ? 'hot' : st.calls > 0 ? 'warm' : 'cold'
    const r = big ? 6 : 3
    const mid = (hx + hub + nx) / 2
    const failed = st.errors > 0 ? `<tspan class="bad">${st.errors} ${big && W < 360 ? '✕' : 'failed'}  </tspan>` : ''
    if (isHot && !isErr) out.push(`<path class="edge" d="M${hx + hub} ${f1(cy)}C${f1(mid)} ${f1(cy)} ${f1(mid)} ${y} ${nx - r} ${y}"/>`)
    out.push(
      `<path class="edge ${cls}" d="M${hx + hub} ${f1(cy)}C${f1(mid)} ${f1(cy)} ${f1(mid)} ${y} ${nx - r} ${y}"/>`,
      `<circle class="node ${cls}" cx="${nx}" cy="${y}" r="${r}"/>`,
      `<text class="use ${cls}${big ? ' b' : ''}" x="${nx + (big ? 16 : 9)}" y="${y + (big ? 1 : 3.2)}">${esc(NAMES[s])}</text>`,
      atRight(`<text class="num ${cls}${big ? ' b' : ''}" x="-12" y="${y + (big ? 1 : 3.2)}">${failed}${st.calls === 0 ? '–' : fmtN(st.calls)}</text>`),
      big && st.lastLabel !== '' ? textLines(wrap(st.lastLabel, W - nx - 30, 10, 1), nx + 16, y + 14, 12, 'soft') : '',
    )
  })

  // Claude, ringed by how full its memory of this chat is.
  const pct = t.contextPct ?? 0
  const rr = hub - 2
  const ring = 2 * Math.PI * rr
  const word = t.status === 'busy' ? 'busy' : t.status === 'waiting' ? 'wait' : 'idle'
  out.push(
    `<circle class="ctxbg" cx="${hx}" cy="${f1(cy)}" r="${rr}"/>`,
    `<circle class="ctx" cx="${hx}" cy="${f1(cy)}" r="${rr}" stroke-dasharray="${f1((ring * pct) / 100)} ${f1(ring)}" transform="rotate(-90 ${hx} ${f1(cy)})"/>`,
    `<circle class="core ${word}" cx="${hx}" cy="${f1(cy)}" r="${big ? 22 : 9}"/>`,
    big ? `<text class="use b hot" x="${hx}" y="${f1(cy + 4)}" text-anchor="middle">Claude</text>` : '',
    `<text class="soft${big ? ' b' : ''}" x="${hx}" y="${f1(cy + hub + (big ? 18 : 12))}" text-anchor="middle">memory</text>`,
    `<text class="soft${big ? ' b' : ''}" x="${hx}" y="${f1(cy + hub + (big ? 32 : 22))}" text-anchor="middle">${t.contextPct === null ? 'fresh' : `${Math.round(pct)}% full`}</text>`,
  )

  if (big) {
    const pulse = t.pulse.slice(-40)
    const max = Math.max(1, ...pulse.map(v => Math.abs(v)))
    out.push(`<text class="soft" x="12" y="${H - 40}">How long recent steps took (red: failed)</text>`)
    const bars = pulse.map((v, i) => {
      const h = Math.max(1.5, (Math.log10(1 + Math.abs(v)) / Math.log10(1 + max)) * 24)
      return `<rect class="${v < 0 ? 'pbad' : 'pok'}" x="${i * 2.5}%" transform="translate(${f1(12 - i * 0.6)})" y="${f1(H - 8 - h)}" width="1.6%" height="${f1(h)}" rx="1"/>`
    })
    out.push(...bars)
  }
  const total = SUBS.reduce((n, s) => n + t.subs[s].calls, 0)
  return `${panel(H, 'TWIN', `${steps(total)} · ${fmtAge(now - t.startedAt)}`)}
${out.join('\n')}`
}

// ---------- 2. ATC ----------

const LANDED = new Set(['completed', 'failed', 'killed'])
const PHASE: Record<string, { word: string; cls: string }> = {
  pending: { word: 'Starting', cls: 'taxi' },
  running: { word: 'Working', cls: 'air' },
  waiting: { word: 'Waiting', cls: 'hold' },
  idle: { word: 'Waiting', cls: 'hold' },
  completed: { word: 'Done', cls: 'land' },
  failed: { word: 'Failed', cls: 'crash' },
  killed: { word: 'Stopped', cls: 'abort' },
}
const phaseOf = (f: FlightView) => PHASE[f.status] ?? { word: 'Working', cls: 'air' }

function clashes(fs: readonly FlightView[]): { a: FlightView; b: FlightView; path: string }[] {
  const out: { a: FlightView; b: FlightView; path: string }[] = []
  const live = fs.filter(f => !LANDED.has(f.status))
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i]
      const b = live[j]
      if (a === undefined || b === undefined) continue
      for (const fa of a.files) {
        const fb = b.files.find(x => x.path === fa.path)
        if (fb !== undefined && (fa.mode === 'w' || fb.mode === 'w')) {
          out.push({ a, b, path: fa.path })
          break
        }
      }
    }
  }
  return out
}

export const conflicts = (fs: readonly FlightView[]): number => clashes(fs).length

const GOLDEN = 2.39996

// Recent traffic: everything airborne, then what landed in the last 3 minutes.
function traffic(all: readonly FlightView[], now: number): FlightView[] {
  const air = all.filter(f => !LANDED.has(f.status)).sort((a, b) => a.startedAt - b.startedAt)
  const down = all
    .filter(f => LANDED.has(f.status) && f.endedAt !== null && now - f.endedAt < 180_000)
    .sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))
  return [...air, ...down]
}

type Strip = { f: FlightView; no: number; task: string[]; what: string[]; warn: boolean; h: number }

// The strips beside the scope: each agent's task in full, then what it is
// doing this moment. As many as fit whole; the rest are counted, never cut.
function strips(fs: readonly FlightView[], now: number, w: number, room: number, big: boolean): Strip[] {
  const conf = clashes(fs)
  const ts = big ? 12.5 : 11
  const ws = big ? 10.5 : 9.5
  const few = fs.length === 1
  const out: Strip[] = []
  let used = 0
  for (const [i, f] of fs.entries()) {
    const clash = conf.find(c => c.a.id === f.id || c.b.id === f.id)
    const other = clash === undefined ? undefined : clash.a.id === f.id ? clash.b : clash.a
    const isAir = !LANDED.has(f.status)
    const took = `${steps(f.tools)} · ${fmtAge((f.endedAt ?? now) - f.startedAt)}`
    const text =
      clash !== undefined && other !== undefined
        ? `Clash with ${fs.indexOf(other) + 1}: ${fileName(clash.path)}`
        : isAir
          ? f.status === 'waiting' || f.status === 'idle'
            ? 'Waiting'
            : f.lastOp || 'Getting started'
          : `${phaseOf(f).word} · ${took}`
    const task = wrap(f.description || 'Helping out', w, ts, few ? 3 : 2)
    const what = wrap(text, w, ws, few || big ? 3 : fs.length === 2 ? 2 : 1)
    if (few && isAir) what.push(took)
    const h = task.length * (ts + 1.5) + what.length * (ws + 2) + (big ? 14 : 7)
    if (used + h > room + 7) break
    used += h
    out.push({ f, no: i + 1, task, what, warn: clash !== undefined, h })
  }
  return out
}

function atcDraw(all: readonly FlightView[], now: number, W: number, minH: number, big: boolean): { svg: string; h: number } {
  const fs = traffic(all, now)
  const air = fs.filter(f => !LANDED.has(f.status))
  const R = big ? 74 : 31
  const cx = R + (big ? 16 : 11)
  const sx = cx + R + (big ? 22 : 12)
  const shown = strips(fs, now, W - sx - 20, big ? 460 : minH - 32, big)
  const used = shown.reduce((n, s) => n + s.h, 0)
  const H = Math.max(minH, Math.ceil(used + 40))
  const cy = big ? 34 + R : (H + 20) / 2 - 4

  // The scope: an agent starts at the edge and closes in as it works. Its
  // number is its strip's.
  const pos = new Map<string, { x: number; y: number }>()
  const blips = fs.map((f, i) => {
    const a = -Math.PI / 2 + i * GOLDEN
    const isAir = !LANDED.has(f.status)
    const r = isAir ? R * (0.82 - 0.42 * (1 - Math.exp(-f.tools / 25))) : R * 0.16
    const x = cx + r * Math.cos(a)
    const y = cy + r * Math.sin(a)
    pos.set(f.id, { x, y })
    const ph = phaseOf(f)
    if (!isAir) return `<circle class="blip ${ph.cls}" cx="${f1(x)}" cy="${f1(y)}" r="2"/>`
    const br = big ? 8 : 5.5
    return `<circle class="trail ${ph.cls}" cx="${f1(x)}" cy="${f1(y)}" r="${br + 1}"/><circle class="blip ${ph.cls}" cx="${f1(x)}" cy="${f1(y)}" r="${br}"/>
<text class="bno${big ? ' b' : ''}" x="${f1(x)}" y="${f1(y + (big ? 3.6 : 2.7))}">${i + 1}</text>`
  })
  const conf = clashes(fs)
  const lines = conf
    .map(c => {
      const p = pos.get(c.a.id)
      const q = pos.get(c.b.id)
      return p === undefined || q === undefined ? '' : `<line class="clash" x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}"/>`
    })
    .join('')
  const rings = (big ? [0.33, 0.66, 1] : [0.5, 1]).map(k => `<circle class="ring" cx="${cx}" cy="${f1(cy)}" r="${f1(R * k)}"/>`).join('')
  const sweep = `<g class="sweep${air.length === 0 ? ' slow' : ''}"><circle cx="${cx}" cy="${f1(cy)}" r="${R}" fill="none"/>
<path class="wedge" d="M${cx} ${f1(cy)}L${cx} ${f1(cy - R)}A${R} ${R} 0 0 1 ${f1(cx + R * Math.sin(0.5))} ${f1(cy - R * Math.cos(0.5))}Z"/>
<line class="beam" x1="${cx}" y1="${f1(cy)}" x2="${cx}" y2="${f1(cy - R)}"/></g>`

  let y = big ? 34 : 29
  const rows = shown.map(s => {
    const ph = phaseOf(s.f)
    const isAir = !LANDED.has(s.f.status)
    const ts = big ? 12.5 : 11
    const ws = big ? 10.5 : 9.5
    const y0 = y
    y += s.h
    const wy = y0 + s.task.length * (ts + 1.5)
    return `<g class="strip ${ph.cls}${isAir ? '' : ' done'}">
<rect class="sbar" x="${sx}" y="${f1(y0 + 1)}" width="2.5" height="${f1(s.h - (big ? 14 : 7) + 1)}" rx="1"/>
${textLines(s.task, sx + 9, y0 + ts - 1, ts + 1.5, `task${big ? ' b' : ''}`)}
${textLines(s.what, sx + 9, wy + ws, ws + 2, `${s.warn ? 'swarn' : 'soft'}${big ? ' b' : ''}`)}
</g>`
  })
  const more = fs.length - shown.length
  const under = more > 0 ? `+${more} more` : ''
  const empty =
    fs.length === 0
      ? textLines(wrap('No agents right now', W - sx - 20, big ? 12.5 : 11, 2), sx + 9, cy - 8, 13.5, `task${big ? ' b' : ''}`) +
        textLines(wrap('When Claude sends one off, its task shows here.', W - sx - 20, big ? 10.5 : 9.5, 3), sx + 9, cy + (big ? 8 : 18), 12, `soft${big ? ' b' : ''}`)
      : ''
  const right =
    conf.length > 0
      ? `${conf.length} file clash${conf.length > 1 ? 'es' : ''}`
      : air.length > 0
        ? `${air.length} working`
        : fs.length > 0
          ? 'all done'
          : 'quiet'
  const svg = `${panel(H, 'ATC', right, conf.length ? 'alert' : '')}
<circle class="scope" cx="${cx}" cy="${f1(cy)}" r="${R}"/>
${rings}
<line class="ring" x1="${cx - R}" y1="${f1(cy)}" x2="${cx + R}" y2="${f1(cy)}"/><line class="ring" x1="${cx}" y1="${f1(cy - R)}" x2="${cx}" y2="${f1(cy + R)}"/>
${sweep}${lines}${blips.join('')}
<circle class="twr" cx="${cx}" cy="${f1(cy)}" r="${big ? 3 : 2}"/>
<text class="soft${big ? ' b' : ''}" x="${cx}" y="${f1(cy + R + 13)}" text-anchor="middle">${under}</text>
${rows.join('\n')}${empty}`
  return { svg, h: H }
}

// ---------- 3. Delve ----------

// The fight as the card draws it: the same scene the shop's panel shows.
function fight(d: DelveView, now: number, isBusy: boolean, cols: number, rows: number, floorY: number): Scene {
  const hit = d.lastHit !== null && now - d.lastHit.at < 2500 ? d.lastHit : null
  const since = (at: number, within: number) => (now - at < within ? Math.max(0, now - at) : null)
  const boughtAge = d.lastBuy === null ? null : since(d.lastBuy.at, 2600)
  return scene(
    {
      floor: d.floor,
      hue: d.monster.hue,
      isBusy: isBusy && d.scenes === 0,
      now,
      up: d.up,
      hasChest: d.chest !== null && d.chest.expiresAt > now,
      hit: hit === null ? null : { isCrit: hit.isCrit, isHurt: hit.isHurt, age: Math.max(0, now - hit.at) },
      killAge: since(d.lastKill, 1600),
      soul: { past: d.past, isEcho: d.echoAt > 0 && d.echoAt === d.lastHit?.at, fireAge: since(d.firedAt, 1600) },
      bought: d.lastBuy !== null && boughtAge !== null ? { id: d.lastBuy.id, age: boughtAge } : null,
    },
    cols,
    rows,
    floorY,
  )
}

// What is written over the fight, in the art's own pixels: both health bars, what
// the last blow took, who it is, and what the hero is up to.
function overlay(d: DelveView, now: number, isBusy: boolean, drawn: Scene, cols: number, rows: number, floorY: number, bar: number, unit: number, pad = 4): string {
  const k = textScale(unit)
  const tall = textHeight(unit)
  const isSmall = unit < 3
  const { monster: m, lastHit } = d
  const hit = lastHit !== null && now - lastHit.at < 1500 ? lastHit : null
  const age = hit === null ? 9000 : Math.max(0, now - hit.at)
  const max = Math.max(1, d.hpMax)
  const [, n = '0', by = ''] = /-([\d.]+)([kMB]?)/.exec(hit?.text ?? '') ?? []
  const cost = Number(n) * ({ k: 1e3, M: 1e6, B: 1e9 }[by] ?? 1)
  const lost = { you: hit?.isHurt === true ? cost / max : 0, foe: hit !== null && !hit.isHurt && d.lastKill !== hit.at ? Math.min(1, cost / m.max) : 0 }
  const y = rows > 45 ? 4 : 3
  const line = floorY + (rows - floorY - tall) / 2
  const blow = hit === null ? '' : `<g class="hit" style="animation-delay:-${age}ms">${words(blowText(hit.text, hit.isCrit), hit.isHurt ? drawn.heroX + 8 : drawn.foeX, Math.max(hit.isHurt && d.fire !== null && rows > 45 ? y + 13 : y + 7, (hit.isHurt ? floorY - 34 : drawn.foeTop) - 3 - tall - k), hit.isHurt ? '#ff8f8f' : hit.isCrit ? '#ffd23f' : '#ffffff', 'middle', [pad - 1, cols - pad + 1], k, isSmall)}</g>`
  return `<g style="--a:${age}ms">${healthBar(pad, y, bar, d.hp / max, lost.you, 'you')}${healthBar(cols - pad - bar, y, bar, m.hp / m.max, lost.foe, m.isBoss ? 'boss' : 'foe')}${d.fire !== null && rows > 45 ? soulBar(pad, y + 6, bar, d.fire) : ''}</g>${words(d.scenes > 0 ? 'Paused' : isBusy ? 'Auto' : hit !== null ? 'Fight' : 'Camp', pad, line, d.scenes > 0 ? '#ffd23f' : isBusy ? '#5fd68a' : '#a8a2c0', 'start', undefined, k, isSmall)}${words(m.name, cols - pad, line, m.isBoss ? '#ffc9a8' : '#e4e0f0', 'end', undefined, k, isSmall)}${blow}`
}

// The one thing worth doing in the dungeon now.
function callToAct(d: DelveView, now: number, otherwise: string): string {
  if (d.scenes > 0) return 'Paused: a scene is waiting for you'
  if (d.chest !== null && d.chest.expiresAt > now) return 'A chest is waiting: open it'
  if (d.fire !== null && d.fire >= 1) return 'Your soul fire is ready'
  if (d.gifts > 0) return 'You can afford a soul gift'
  if (d.canBuy > 0) return `${d.canBuy} upgrade${d.canBuy > 1 ? 's' : ''} you can buy now`
  return otherwise
}

// The fight in the panel, 10 points in from both edges of the card: each of the
// two outer drawings cuts one side. A wider panel shows more of the dungeon, then larger
// pixels, always whole ones.
function delvePart(d: DelveView | null, now: number, isBusy: boolean, wide: number): { svg: string; h: number } {
  if (d === null) return { svg: `${panel(140, 'DELVE', 'not running')}<text class="soft b" x="14" y="50">Turn on the delve mod to fight here.</text>`, h: 140 }
  const U = Math.max(3, Math.min(5, Math.round(wide / 140)), Math.ceil((wide * 1.06) / 200))
  const cols = Math.max(108, Math.min(200, Math.ceil((wide * 1.06) / U)))
  // In by what the card's edges cut off, and a little for a width guessed wrong.
  const pad = 3 + Math.ceil((cols - (wide - 20) / U) / 2 + cols * 0.02)
  const A = 50 * U
  const m = d.monster
  const drawn = fight(d, now, isBusy, cols, 50, 41)
  const last = d.log[d.log.length - 1] ?? ''
  const more = d.chest !== null && d.chest.expiresAt > now ? ' · CHEST!' : ''
  return {
    h: A + 88,
    svg: `${panel(A + 88, `DELVE · FLOOR ${d.floor}${m.isBoss ? ' · BOSS' : ''}`, `${fmtN(d.gold)}g · ${d.kills} kills${more}`)}
<svg x="10" y="32" width="100%" height="${A}"><svg x="-20" width="100%" height="${A}"><svg x="10" width="100%" height="${A}" overflow="visible" viewBox="0 0 ${cols * U} ${A}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
<g transform="scale(${U})">${drawn.svg}${overlay(d, now, isBusy, drawn, cols, 50, 41, 36, U, pad)}</g>
</svg></svg></svg>
<text class="soft b" x="14" y="${A + 50}">${esc(wrap(last, wide - 40, 10.5, 1)[0] ?? '')}</text>
<text class="cta b" x="14" y="${A + 72}">${esc(callToAct(d, now, 'Spend your gold in the shop: /delve'))}</text>`,
  }
}

// The shared stylesheet of the cards: colors per light/dark mode, the
// animations, and each animation's phase set from the clock so a redraw
// carries on where the last one was instead of starting over. Every endless one
// is stepped on the scenes' own beat, five times a second:
// each step has the app paint the whole picture again, and a single smooth one
// has it do so at the screen's full rate (165 times a second on some).
function sheet(clock: number, fight = ''): string {
  const now = Math.round(clock / BEAT_MS) * BEAT_MS
  return `<style>${fight === '' ? '' : cssFor(fight)}
svg{--ink:#24212f;--mid:#6a657d;--dim:#8f8aa3;--acc:#5a5480;--hot:#5a5480;--err:#b8434a;--warn:#a87b2c;--bg:#f1f0f5;--pnl:#ffffff}
@media (prefers-color-scheme: dark){svg{--ink:#d9d6e6;--mid:#9a95b0;--dim:#56526a;--acc:#837da9;--hot:#b3abdf;--err:#e0646b;--warn:#d6a45a;--bg:#08070b;--pnl:#0e0d13}}
.grid{stroke:var(--dim);stroke-width:0.5;opacity:0.22}
.pbg{fill:var(--pnl);fill-opacity:0.55;stroke:var(--dim);stroke-opacity:0.18}
.brk{fill:none;stroke:var(--acc);stroke-width:1.5;opacity:0.8}
.alert .brk{stroke:var(--err);animation:blink 1.2s steps(1) infinite}
.ptl{fill:var(--ink);font:700 10px ui-monospace,monospace;letter-spacing:2.5px}
.ptr{fill:var(--mid);font:10px system-ui,sans-serif;text-anchor:end}
.alert .ptr{fill:var(--err)}
.cap{fill:var(--dim);font:9px ui-monospace,monospace;letter-spacing:1px}
.edge{fill:none;stroke:var(--dim);stroke-width:1.2;opacity:0.5}
.say{fill:var(--ink);font:600 12px system-ui,sans-serif}.say.b{font-size:15px}.say.waiting{fill:var(--warn)}
.soft{fill:var(--mid);font:9.5px system-ui,sans-serif}.soft.b{font-size:10.5px}
.task{fill:var(--ink);font:600 11px system-ui,sans-serif}.task.b{font-size:12.5px}
.use{fill:var(--mid);font:9.5px system-ui,sans-serif}.use.b{font-size:12.5px}
.use.warm{fill:var(--ink)}.use.hot{fill:var(--ink);font-weight:700}.use.err{fill:var(--err);font-weight:700}
.num{fill:var(--mid);font:9.5px system-ui,sans-serif;text-anchor:end}.num.b{font-size:12px}.num.hot{fill:var(--ink)}
.bad{fill:var(--err)}
.cta{fill:var(--hot);font:600 10.5px system-ui,sans-serif}.cta.b{font-size:11.5px}
.bno{fill:var(--pnl);font:700 7.5px system-ui,sans-serif;text-anchor:middle}.bno.b{font-size:10px}
.edge.warm{opacity:0.8}
.edge.hot{stroke:var(--acc);stroke-width:2.2;opacity:1;stroke-dasharray:6 8;animation:flow 1.4s steps(7) infinite}
.edge.err{stroke:var(--err);stroke-width:2;opacity:0.9;stroke-dasharray:3 6}
.node{fill:var(--bg);stroke:var(--dim);stroke-width:1.5}
.node.warm{stroke:var(--ink)}
.node.hot{stroke:var(--acc);stroke-width:3}
.node.err{stroke:var(--err);stroke-width:3}
.halo{fill:none;stroke:var(--acc);stroke-width:1;opacity:0.5;animation:ping 1.8s steps(9) infinite;transform-box:fill-box;transform-origin:center}
.halo.err{stroke:var(--err)}
.lbl{fill:var(--ink);font:600 9.5px ui-monospace,monospace;text-anchor:middle;letter-spacing:1.5px;opacity:0.9}
.cnt{fill:var(--dim);font:9.5px ui-monospace,monospace;text-anchor:middle}
.core{fill:var(--bg);stroke:var(--acc);stroke-width:3;transform-box:fill-box;transform-origin:center}
.core.idle{stroke:var(--dim);animation:breathe 6s steps(3) infinite}
.core.busy{animation:beat 1s steps(1) infinite}
.core.wait{stroke:var(--warn);animation:breathe 2s steps(5) infinite}
.ctxbg{fill:none;stroke:var(--dim);stroke-width:4;opacity:0.3}
.ctx{fill:none;stroke:var(--acc);stroke-width:4;stroke-linecap:round}
.title{fill:var(--ink);font:700 10px ui-monospace,monospace;letter-spacing:2.5px;text-anchor:middle;opacity:0.8}
.sub{fill:var(--dim);font:8.5px ui-monospace,monospace;letter-spacing:1.5px;text-anchor:middle}
.pok{fill:var(--acc);opacity:0.7}.pbad{fill:var(--err)}
.scope{fill:var(--bg);fill-opacity:0.6;stroke:var(--acc);stroke-opacity:0.6;stroke-width:1.5}
.ring{fill:none;stroke:var(--acc);stroke-opacity:0.18}
.tick{stroke:var(--acc);stroke-opacity:0.5}
.sweep{transform-box:fill-box;transform-origin:center;animation:turn 8s steps(40) infinite}
.sweep.slow{animation-duration:9s;animation-timing-function:steps(45);opacity:0.5}
.wedge{fill:var(--acc);opacity:0.16}
.beam{stroke:var(--acc);stroke-width:1.5;opacity:0.8}
.twr{fill:var(--acc)}
.blip{fill:var(--acc)}
.trail{fill:none;stroke:var(--acc);stroke-width:1;transform-box:fill-box;transform-origin:center;animation:ping 2s steps(10) infinite}
.bcs{fill:var(--ink);font:700 9px ui-monospace,monospace;letter-spacing:1px}
.taxi{--c:var(--dim)}.air{--c:var(--acc)}.hold{--c:var(--warn)}.land{--c:var(--dim)}.crash{--c:var(--err)}.abort{--c:var(--dim)}
.blip.taxi,.blip.hold,.blip.crash,.blip.land,.blip.abort{fill:var(--c)}
.trail.hold,.trail.crash{stroke:var(--c)}
.clash{stroke:var(--err);stroke-width:1.5;stroke-dasharray:4 3;animation:blink 0.8s steps(1) infinite}
.quiet{fill:var(--dim);font:700 9px ui-monospace,monospace;letter-spacing:3px;text-anchor:middle}
.sbar{fill:var(--c)}
.scs{fill:var(--ink);font:700 11px ui-monospace,monospace;letter-spacing:1px}
.sph{fill:var(--c);font:700 8.5px ui-monospace,monospace;letter-spacing:1.5px;text-anchor:end}
.sds{fill:var(--ink);font:9.5px ui-monospace,monospace;opacity:0.8}
.sop{fill:var(--dim);font:9.5px ui-monospace,monospace}
.swarn.b{font-size:10.5px}
.swarn{fill:var(--err);font:600 9.5px system-ui,sans-serif;animation:blink 1.2s steps(1) infinite}
.strip.done{opacity:0.5}
.hit{animation:rise 1.5s steps(1) both}
.lbl.s{font-size:7.5px;letter-spacing:0.5px}
.scs.s{font-size:10px}.sop.s{font-size:8.5px}
.big{fill:var(--dim);font:700 15px ui-monospace,monospace;letter-spacing:1.5px}
.big.busy{fill:var(--acc)}.big.waiting{fill:var(--warn)}
@keyframes flow{to{stroke-dashoffset:-28}}
@keyframes ping{0%{transform:scale(0.7);opacity:0.7}100%{transform:scale(1.7);opacity:0}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes beat{0%{transform:scale(1)}20%{transform:scale(1.08)}40%{transform:scale(1.12)}60%{transform:scale(1.06)}80%{transform:scale(1.02)}}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes blink{50%{opacity:0.35}}
@keyframes rise{0%{opacity:0;transform:translateY(4px)}5%{opacity:1;transform:translateY(2px)}10%{transform:translateY(0)}15%{transform:translateY(-2px)}22%{transform:translateY(-1px)}60%{transform:translateY(-2px)}85%{opacity:0.6;transform:translateY(-3px)}100%{opacity:0;transform:translateY(-3px)}}
</style>
<style>
.sweep{animation-delay:-${now % 8000}ms}.sweep.slow{animation-delay:-${now % 9000}ms}
.edge.hot{animation-delay:-${now % 1400}ms}.halo{animation-delay:-${now % 1800}ms}.trail{animation-delay:-${now % 2000}ms}
</style>`
}

// ---------- the strip: all three, small, for the band above the prompt ----------

const SW = 232
const SH = 156

function miniDelve(d: DelveView | null, now: number, isBusy: boolean): string {
  if (d === null) {
    return `${panel(SH, 'DELVE', 'off')}<text class="sop" x="12" y="60">Turn on the delve mod</text><text class="sop" x="12" y="74">to fight here.</text>`
  }
  const W = SW - 16
  const H = 86
  const m = d.monster
  const U = 2
  const drawn = fight(d, now, isBusy, W / U, H / U, 34)
  const last = d.log[d.log.length - 1] ?? ''
  return `${panel(SH, `DELVE · FLOOR ${d.floor}`, `${fmtN(d.gold)} gold`)}
<svg x="8" y="26" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" class="arena">
<g transform="scale(${U})">${drawn.svg}${overlay(d, now, isBusy, drawn, W / U, H / U, 34, 30, U)}</g>
</svg>
<text class="soft" x="12" y="127">${esc(wrap(last || `Fighting ${m.name}`, SW - 24, 9.5, 1)[0] ?? '')}</text>
<text class="cta" x="12" y="145">${esc(callToAct(d, now, 'Open the shop'))} ›</text>`
}

export type CardKind = 'twin' | 'atc' | 'delve'

// One instrument, small, for the card a chip unfolds above the prompt.
// How long a card takes to ease in or out.
export const MOTION_MS = 450

// `motion` plays the card in or out, `ms` into it: the clock sets the phase,
// so a redraw mid-way carries on instead of starting over.
export type Motion = { dir: 'in' | 'out'; ms: number } | null

export function mini(kind: CardKind, t: Twin, now: number, delve: DelveView | null, flights: readonly FlightView[], motion: Motion = null): string {
  const agentsHot = flights.some(f => !LANDED.has(f.status))
  const part = kind === 'twin' ? twinDraw(t, now, SW, SH, false, agentsHot) : kind === 'atc' ? atcDraw(flights, now, SW, SH, false).svg : miniDelve(delve, now, t.status === 'busy')
  const mo =
    motion === null
      ? ''
      : `<style>.mo{transform-box:view-box;transform-origin:50% 100%;animation:${motion.dir === 'in' ? 'cin' : 'cout'} ${MOTION_MS}ms ${motion.dir === 'in' ? 'cubic-bezier(0.2,0.8,0.2,1)' : 'cubic-bezier(0.5,0,0.75,0)'} both;animation-delay:-${Math.min(motion.ms, MOTION_MS)}ms}
@keyframes cin{from{opacity:0;transform:translateY(10px) scale(0.96)}to{opacity:1;transform:none}}
@keyframes cout{from{opacity:1;transform:none}to{opacity:0;transform:translateY(10px) scale(0.96)}}</style>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW}" height="${SH}" preserveAspectRatio="xMidYMax meet">
${sheet(now, kind === 'delve' ? part : '')}${mo}
<g class="mo">${part}</g>
</svg>`
}

// Each chip's own color, lit while its instrument is live: violet for the
// twin, radar green for ATC, ember for the dungeon.
const LIT: Record<CardKind, { light: string; dark: string }> = {
  twin: { light: '#6a5fc0', dark: '#ab9ff2' },
  atc: { light: '#2f9a5f', dark: '#6fd39a' },
  delve: { light: '#c0612a', dark: '#ee8f4f' },
}

// Whether an instrument has something to show now: Claude at work, agents
// in the air or just landed, or the dungeon in a fight. A chest, a boss
// or a hero low on health counts only while Claude works: nothing moves in the
// dungeon otherwise, and the chip still names them.
export function isLive(kind: CardKind, t: Twin, now: number, delve: DelveView | null, flights: readonly FlightView[]): boolean {
  if (kind === 'twin') {
    const last = Math.max(0, ...SUBS.map(s => t.subs[s].lastAt))
    return t.status === 'busy' || now - last < 8000
  }
  if (kind === 'atc') return flights.some(f => !LANDED.has(f.status) || (f.endedAt !== null && now - f.endedAt < 12_000))
  if (delve === null) return false
  const isFighting = delve.lastHit !== null && now - delve.lastHit.at < 6000
  const isLow = delve.hp / (20 + delve.up.armor * 10) < 0.35
  const hasChest = delve.chest !== null && delve.chest.expiresAt > now
  return isFighting || (t.status === 'busy' && (delve.scenes > 0 || hasChest || delve.monster.isBoss || isLow))
}

// Whether all has been quiet for so long that an open card may stop moving.
const REST_MS = 30_000
export function isResting(t: Twin, now: number, delve: DelveView | null, flights: readonly FlightView[]): boolean {
  if (t.status === 'busy' || flights.some(f => !LANDED.has(f.status))) return false
  const last = Math.max(0, ...SUBS.map(s => t.subs[s].lastAt), ...flights.map(f => f.endedAt ?? 0), delve?.lastHit?.at ?? 0, delve?.lastBuy?.at ?? 0)
  return now - last > REST_MS
}

// All a drawing shows that changes with the clock alone: what is lit, what just
// happened, and ages by the quarter minute while something runs. While it reads
// the same, a redraw would change nothing, and each one costs the app a rebuild
// of the row and may swallow a click that is half way through.
export function clockKey(t: Twin, now: number, delve: DelveView | null, flights: readonly FlightView[]): string {
  const within = (at: number | null | undefined, ms: number) => at != null && now - at < ms
  const isBusy = t.status === 'busy' || flights.some(f => !LANDED.has(f.status))
  return [
    ...(['twin', 'atc', 'delve'] as const).map(k => isLive(k, t, now, delve, flights)),
    ...SUBS.map(s => within(t.subs[s].lastAt, ACTIVE_MS)),
    ...SUBS.map(s => t.subs[s].lastError && within(t.subs[s].lastAt, ACTIVE_MS * 3)),
    within(delve?.lastHit?.at, 2500),
    within(delve?.lastHit?.at, 1500),
    within(delve?.lastBuy?.at, 2600),
    delve?.chest != null && delve.chest.expiresAt > now,
    flights.filter(f => within(f.endedAt, 180_000)).length,
    isBusy ? Math.floor(now / 15_000) : 0,
    isResting(t, now, delve, flights),
  ].join()
}

// What happened last in the dungeon: two blows alike are still two.
export const momentsOf = (d: DelveView | null) => (d === null ? '' : [d.lastHit?.at, d.lastKill, d.lastBuy?.at, d.firedAt].join())
export { steady }

// The chips' own small icons, 18 px, lit while their instrument is live. They
// stand still but for an alert: any motion costs as much here as in a card.
export function icon(kind: CardKind, isLiveNow: boolean, isAlert: boolean): string {
  const body =
    kind === 'twin'
      ? `${SUBS.map((_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / SUBS.length
          return `<line x1="9" y1="9" x2="${f1(9 + 6.5 * Math.cos(a))}" y2="${f1(9 + 6.5 * Math.sin(a))}" class="ic-l"/><circle cx="${f1(9 + 6.5 * Math.cos(a))}" cy="${f1(9 + 6.5 * Math.sin(a))}" r="1.3" class="ic-f"/>`
        }).join('')}<circle cx="9" cy="9" r="2.6" class="ic-f core"/>`
      : kind === 'atc'
        ? `<circle cx="9" cy="9" r="7.5" class="ic-s"/><circle cx="9" cy="9" r="3.8" class="ic-s"/><g class="sw"><path d="M9 9L9 1.5A7.5 7.5 0 0 1 14.3 3.7Z" class="ic-w"/></g><circle cx="12.5" cy="6" r="1.2" class="ic-f${isAlert ? ' al' : ''}"/>`
        : `<path d="M3 15L12 6M12 6L14.5 3.5L15 3L14.5 5.5M12 6L13.6 7.6M10.4 4.4L12 6" class="ic-s"/><path d="M3.5 12.5L5.5 14.5" class="ic-s"/>${isAlert ? '<circle cx="14" cy="14" r="2" class="ic-f al"/>' : ''}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="18" height="18">
<style>
svg{--acc:${LIT[kind].light};--dim:#8f8aa3;--err:#b8434a}
@media (prefers-color-scheme: dark){svg{--acc:${LIT[kind].dark};--dim:#56526a;--err:#e0646b}}
.ic-l{stroke:var(${isLiveNow ? '--acc' : '--dim'});stroke-width:0.8}
.ic-s{fill:none;stroke:var(${isLiveNow ? '--acc' : '--dim'});stroke-width:1.2;stroke-linecap:round}
.ic-f{fill:var(${isLiveNow ? '--acc' : '--dim'})}
.ic-w{fill:var(--acc);opacity:${isLiveNow ? 0.45 : 0}}
.al{fill:var(--err);animation:blink 1.2s steps(1) infinite}
@keyframes blink{50%{opacity:0.3}}
</style>
${body}
</svg>`
}


// One instrument for the /twin panel, `wide` points across as far as is known.
// It names no width of its own: its edges and what hangs on them follow the
// room it really gets, and only line breaks go by `wide`.
export function card(kind: CardKind, t: Twin, now: number, delve: DelveView | null, flights: readonly FlightView[], wide = 420): { source: string; height: number } {
  const agentsHot = flights.some(f => !LANDED.has(f.status))
  const W = Math.max(260, Math.floor(wide * 0.97))
  const { svg, h } =
    kind === 'twin' ? { svg: twinDraw(t, now, W, 372, true, agentsHot), h: 372 }
    : kind === 'atc' ? atcDraw(flights, now, W, 200, true)
    : delvePart(delve, now, t.status === 'busy', wide)
  return {
    height: h,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="${h}">
${sheet(now, kind === 'delve' ? svg : '')}
${svg}
</svg>`,
  }
}

// The backdrop: near-black with a grid whose lines fade themselves. Each
// dash is lit in its middle and fades to nothing before it reaches a crossing,
// so the crossings are dots of the background, and the whole grid fades out
// toward the window's edges. It stands still and its text never changes: the
// breathing, the drifting dark patches and the ripple are the shader's
// (ripple.ts). Under a shader the app copies a moving picture to the graphics
// card every other frame, and a changed one starts the shader over.
export const GROUND = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
<style>
svg{--bg:#e9e8ee;--line:#7d7896}
@media (prefers-color-scheme: dark){svg{--bg:#07060a;--line:#6e6890}}
.base{fill:var(--bg)}
.ln{stop-color:var(--line)}
</style>
<defs>
<linearGradient id="gh"><stop class="ln" offset="0" stop-opacity="0"/><stop class="ln" offset="0.5" stop-opacity="1"/><stop class="ln" offset="1" stop-opacity="0"/></linearGradient>
<linearGradient id="gv" x2="0" y2="1"><stop class="ln" offset="0" stop-opacity="0"/><stop class="ln" offset="0.5" stop-opacity="1"/><stop class="ln" offset="1" stop-opacity="0"/></linearGradient>
<pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse"><rect x="3" y="0" width="42" height="1" fill="url(#gh)"/><rect x="0" y="3" width="1" height="42" fill="url(#gv)"/></pattern>
<radialGradient id="spot" cx="0.5" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="glow" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="m"><rect width="100%" height="100%" fill="url(#spot)"/></mask>
<mask id="m2"><ellipse cx="50%" cy="40%" rx="38%" ry="30%" fill="url(#glow)"/></mask>
</defs>
<rect class="base" width="100%" height="100%"/>
<rect width="100%" height="100%" fill="url(#g)" mask="url(#m)" opacity="0.42"/>
<rect width="100%" height="100%" fill="url(#g)" mask="url(#m2)" opacity="0.35"/>
</svg>`
