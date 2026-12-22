import type { SessionRateLimit } from 'claude-code'

// The plan's limits, shown above the prompt: the five-hour session and the
// week, as every chat on this account shares them.
export type Limits = { readonly at: number; readonly windows: readonly SessionRateLimit[] }

// How much is left, as a color: plenty, getting low, nearly out. `unknown` is a
// limit whose reset has passed, until Claude answers and tells what it holds now.
export type Tone = 'good' | 'low' | 'out' | 'unknown'
export type Meter = {
  readonly id: 'session' | 'week'
  readonly name: string
  readonly left: number
  readonly tone: Tone
  readonly words: string
  readonly reset: string | null
}

const KINDS = [
  ['five_hour', 'session', 'Session'],
  ['seven_day', 'week', 'Week'],
] as const

export function isLimits(v: unknown): v is Limits {
  const l = v as Limits | null
  return (
    typeof l === 'object' && l !== null && typeof l.at === 'number' && Array.isArray(l.windows) &&
    l.windows.every(w => typeof w?.kind === 'string' && typeof w.percentUsed === 'number')
  )
}

// Over an hour it goes by five minutes, so the row is not redrawn every minute.
function until(ms: number): string {
  const exact = Math.max(1, Math.ceil(ms / 60_000))
  const min = exact > 60 ? Math.ceil(exact / 5) * 5 : exact
  const h = Math.floor(min / 60)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  return h > 0 ? `${h}h ${min % 60}m` : `${min}m`
}

export function meters(limits: Limits | null, now: number): Meter[] {
  return KINDS.flatMap(([kind, id, name]): Meter[] => {
    const w = limits?.windows.find(x => x.kind === kind)
    if (w === undefined) return []
    const ms = w.resetsAt === undefined ? Number.NaN : Date.parse(w.resetsAt) - now
    if (ms <= 0) return [{ id, name, left: 100, tone: 'unknown', words: 'just reset', reset: null }]
    const left = Math.max(0, Math.min(100, 100 - Math.round(w.percentUsed)))
    return [{ id, name, left, tone: left > 50 ? 'good' : left > 20 ? 'low' : 'out', words: `${left}% left`, reset: Number.isNaN(ms) ? null : until(ms) }]
  })
}

// The same in plain words, for the terminal's line under the prompt.
export function usageLine(limits: Limits | null, now: number): string | undefined {
  const all = meters(limits, now).map(m => `${m.name} ${m.words}${m.reset === null ? '' : `, resets in ${m.reset}`}`)
  return all.length === 0 ? undefined : all.join(' · ')
}

// The theme's own names, for the words beside a meter.
export const WORD_COLOR = { good: 'success', low: 'warning', out: 'error' } as const

const TONE: Record<Tone, { light: string; dark: string }> = {
  good: { light: '#2f8a57', dark: '#6fd39a' },
  low: { light: '#a86a10', dark: '#e8b04a' },
  out: { light: '#b8434a', dark: '#ee6b72' },
  unknown: { light: '#8f8aa3', dark: '#6b6680' },
}

const pic = (tone: Tone, w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<style>
svg{--c:${TONE[tone].light};--t:#cfccda}
@media (prefers-color-scheme: dark){svg{--c:${TONE[tone].dark};--t:#25222f}}
.s{fill:none;stroke:var(--c);stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.f{fill:var(--c)}
.t{fill:var(--t)}
</style>
${body}
</svg>`

// An hourglass for the session, a calendar for the week.
export const meterIcon = (m: Meter): string =>
  pic(m.tone, 18, 18, m.id === 'session'
    ? '<path d="M4.5 2.5H13.5M4.5 15.5H13.5M5.5 2.5V5C5.5 7 9 8 9 9C9 10 5.5 11 5.5 13V15.5M12.5 2.5V5C12.5 7 9 8 9 9C9 10 12.5 11 12.5 13V15.5" class="s"/><path d="M7 14.6C7 13 9 12.4 9 12.4S11 13 11 14.6Z" class="f"/>'
    : '<rect x="2.5" y="3.8" width="13" height="11.7" rx="2" class="s"/><path d="M2.5 7.6H15.5M6 2.2V4.8M12 2.2V4.8" class="s"/><rect x="5" y="10" width="3" height="3" rx="0.6" class="f"/>')

export const BAR = { width: 72, height: 8 }
// What is left, as a bar that empties. A sliver stays while anything does.
export const meterBar = (m: Meter): string => {
  const w = m.left === 0 ? 0 : Math.max(BAR.height, Math.round((BAR.width * m.left) / 100))
  return pic(m.tone, BAR.width, BAR.height, `<rect width="${BAR.width}" height="${BAR.height}" rx="4" class="t"/>${w === 0 ? '' : `<rect width="${w}" height="${BAR.height}" rx="4" class="f"/>`}`)
}
