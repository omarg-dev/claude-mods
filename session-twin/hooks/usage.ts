import type { SessionRateLimit } from 'claude-code'

// The plan's limits, for the line under the prompt: the five-hour session and
// the week, as every chat on this account shares them.
export type Limits = { readonly at: number; readonly windows: readonly SessionRateLimit[] }

const NAMES: readonly (readonly [kind: string, name: string])[] = [
  ['five_hour', 'Session'],
  ['seven_day', 'Week'],
]

export function isLimits(v: unknown): v is Limits {
  const l = v as Limits | null
  return (
    typeof l === 'object' && l !== null && typeof l.at === 'number' && Array.isArray(l.windows) &&
    l.windows.every(w => typeof w?.kind === 'string' && typeof w.percentUsed === 'number')
  )
}

function left(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000))
  const h = Math.floor(min / 60)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  return h > 0 ? `${h}h ${min % 60}m` : `${min}m`
}

// "Session 23%, resets in 2h 10m · Week 41%". Short, as the app writes the mod's
// name before it in a narrow line: the week's reset is told from 80%. A window whose
// reset has passed says so: what it holds now is unknown until Claude answers.
export function usageLine(limits: Limits | null, now: number): string | undefined {
  const parts = NAMES.flatMap(([kind, name]) => {
    const w = limits?.windows.find(x => x.kind === kind)
    if (w === undefined) return []
    const until = w.resetsAt === undefined ? Number.NaN : Date.parse(w.resetsAt) - now
    if (until <= 0) return [`${name} just reset`]
    return [`${name} ${Math.round(w.percentUsed)}%${Number.isNaN(until) || (kind === 'seven_day' && w.percentUsed < 80) ? '' : `, resets in ${left(until)}`}`]
  })
  return parts.length === 0 ? undefined : parts.join(' · ')
}
