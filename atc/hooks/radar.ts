import type { Flight } from '../types'

// ATC: the pure parts. Callsigns, phases, conflicts and the radar picture.

export const LANDED = new Set<Flight['status']>(['completed', 'failed', 'killed'])
export const isAirborne = (f: Flight) => !LANDED.has(f.status)

export function prefixFor(type: string): string {
  const known: Record<string, string> = {
    'general-purpose': 'GEN',
    Explore: 'EXP',
    Plan: 'PLN',
    fork: 'FRK',
    'claude-code-guide': 'GDE',
    'web-fetch': 'WEB',
    teammate: 'TMT',
  }
  const tail = type.split(':').pop() ?? type
  return known[type] ?? (tail.replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase() || 'AGT')
}

// Callsigns by launch order within each type: EXP-1, EXP-2, GEN-1. The twin's
// backdrop uses the same rule, so both name an agent the same way.
export function callsigns(list: readonly { id: string; type: string; startTime: number }[]): Map<string, string> {
  const out = new Map<string, string>()
  const n = new Map<string, number>()
  for (const a of [...list].sort((x, y) => x.startTime - y.startTime)) {
    const p = prefixFor(a.type)
    const k = (n.get(p) ?? 0) + 1
    n.set(p, k)
    out.set(a.id, `${p}-${k}`)
  }
  return out
}

export function phase(f: Flight): { word: string; color: 'success' | 'warning' | 'error' | 'suggestion' | 'subtle' } {
  switch (f.status) {
    case 'pending':
      return { word: 'Starting', color: 'subtle' }
    case 'running':
      return { word: 'Working', color: 'suggestion' }
    case 'waiting':
    case 'idle':
      return { word: 'Waiting', color: 'warning' }
    case 'completed':
      return { word: 'Done', color: 'success' }
    case 'failed':
      return { word: 'Failed', color: 'error' }
    case 'killed':
      return { word: 'Stopped', color: 'error' }
  }
}

export type Conflict = { path: string; a: Flight; b: Flight; isWriteWrite: boolean }

// Two agents in the air touching the same file, at least one of them writing.
export function conflicts(flights: readonly Flight[], now: number): Conflict[] {
  const recent = (f: Flight) => isAirborne(f) || (f.endedAt !== null && now - f.endedAt < 60_000)
  const live = flights.filter(recent)
  const out: Conflict[] = []
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i]
      const b = live[j]
      if (a === undefined || b === undefined) continue
      if (!isAirborne(a) && !isAirborne(b)) continue
      for (const fa of a.files) {
        const fb = b.files.find(x => x.path === fa.path)
        if (fb === undefined || (fa.mode === 'r' && fb.mode === 'r')) continue
        if (out.some(c => c.path === fa.path)) continue
        out.push({ path: fa.path, a, b, isWriteWrite: fa.mode === 'w' && fb.mode === 'w' })
      }
    }
  }
  return out
}

export function fmtAge(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}m${String(s % 60).padStart(2, '0')}s` : `${Math.floor(m / 60)}h${m % 60}m`
}

export const fmtTok = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967296
}

const clean = (s: string) => s.replace(/[<>&"']/g, '')

export function blipAt(f: Flight, index: number, size: number): { x: number; y: number } {
  const c = size / 2
  const R = size / 2 - 14
  // Golden-angle spacing keeps blips apart however many there are.
  const angle = -Math.PI / 2 + index * 2.39996 + hash(f.id) * 0.3
  const isDown = f.status === 'failed' || f.status === 'killed'
  // An agent starts at the edge and closes in on the tower as it works.
  const approach = LANDED.has(f.status) && !isDown ? 0.14 : 0.92 - 0.52 * (1 - Math.exp(-f.tools / 30))
  return { x: c + Math.cos(angle) * R * approach, y: c + Math.sin(angle) * R * approach }
}

// The radar's side. The panel states it too: a picture with no stated size takes
// no room until it loads, which threw a focused panel's scroll back to the top.
export const RADAR_SIZE = 340

// This picture lives in a frame of its own, for its tooltips, and there a loop
// of only turning or fading is redrawn at the screen's full rate however few
// steps it has (a whole processor core on a fast screen). The dash offset, which
// shows on nothing but the clash line and moves that by a point, makes the
// browser draw a loop only when a step is due.

export function radar(flights: readonly Flight[], now: number): string {
  const S = RADAR_SIZE
  const c = S / 2
  const R = S / 2 - 14
  const clash = conflicts(flights, now)
  const shown = flights.filter(f => isAirborne(f) || (f.endedAt !== null && now - f.endedAt < 5 * 60_000))

  const rings = [0.25, 0.5, 0.75, 1].map(k => `<circle class="ring" cx="${c}" cy="${c}" r="${(R * k).toFixed(1)}"/>`).join('')
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6
    return `<line class="tick" x1="${(c + Math.cos(a) * (R - 6)).toFixed(1)}" y1="${(c + Math.sin(a) * (R - 6)).toFixed(1)}" x2="${(c + Math.cos(a) * R).toFixed(1)}" y2="${(c + Math.sin(a) * R).toFixed(1)}"/>`
  }).join('')

  const indexOf = (f: Flight) => Math.max(0, flights.indexOf(f))
  const lines = clash
    .map(k => {
      const p = blipAt(k.a, indexOf(k.a), S)
      const q = blipAt(k.b, indexOf(k.b), S)
      return `<line class="clash" x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}"/>`
    })
    .join('')

  const blips = shown
    .map(f => {
      const p = blipAt(f, indexOf(f), S)
      const ph = phase(f)
      const cls = f.status === 'failed' || f.status === 'killed' ? 'down' : LANDED.has(f.status) ? 'landed' : f.status === 'running' ? 'air' : 'hold'
      if (cls === 'landed') {
        return `<g><title>${clean(f.callsign)} · Done · ${clean(f.description)}</title><circle class="blip landed" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3"/></g>`
      }
      const isLeft = p.x > c
      const tx = isLeft ? p.x - 9 : p.x + 9
      const anchor = isLeft ? 'end' : 'start'
      const mark = cls === 'down'
        ? `<path class="x" d="M${p.x - 5} ${p.y - 5}L${p.x + 5} ${p.y + 5}M${p.x + 5} ${p.y - 5}L${p.x - 5} ${p.y + 5}"/>`
        : `${cls === 'air' ? `<circle class="ping" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5"/>` : ''}<path class="blip ${cls}" d="M${p.x.toFixed(1)} ${(p.y - 5).toFixed(1)}l5 5l-5 5l-5 -5z"/>`
      return `<g><title>${clean(f.callsign)} · ${ph.word} · ${clean(f.description)}</title>${mark}<text class="cs ${cls}" x="${tx.toFixed(1)}" y="${(p.y - 1).toFixed(1)}" text-anchor="${anchor}">${clean(f.callsign)}</text></g>`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
<style>
.bg{fill:#0e0d13}
.ring{fill:none;stroke:#2c2a3a;stroke-width:1}
.tick{stroke:#56526a;stroke-width:1.5}
.cross{stroke:#22202d;stroke-width:1}
.sweep{transform-origin:${c}px ${c}px;animation:spin 4s steps(40) infinite}
.blip{stroke:none}
.blip.air{fill:#a49dd0}
.blip.hold{fill:#d6a45a}
.blip.landed{fill:#56526a}
.x{stroke:#e0646b;stroke-width:2.5}
.ping{fill:none;stroke:#a49dd0;stroke-width:1;transform-box:fill-box;transform-origin:center;animation:ping 1.6s steps(8) infinite}
.cs{font:bold 11px ui-monospace,monospace;fill:#d9d6e6}
.cs.hold{fill:#d6a45a}
.cs.landed{fill:#6b6780}
.cs.down{fill:#e0646b}
.clash{stroke:#e0646b;stroke-width:1.5;stroke-dasharray:4 3;animation:blink 0.8s steps(1) infinite}
.tower{fill:#a49dd0}
.tl{font:bold 8px ui-monospace,monospace;fill:#a49dd0;letter-spacing:1px}
@keyframes spin{0%{transform:rotate(0deg);stroke-dashoffset:0px}100%{transform:rotate(360deg);stroke-dashoffset:1px}}
@keyframes ping{0%{transform:scale(1);opacity:0.8;stroke-dashoffset:0px}100%{transform:scale(3);opacity:0;stroke-dashoffset:1px}}
@keyframes blink{0%{opacity:1;stroke-dashoffset:0px}50%{opacity:0.3;stroke-dashoffset:1px}}
</style>
<defs><linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a49dd0" stop-opacity="0"/><stop offset="1" stop-color="#a49dd0" stop-opacity="0.35"/></linearGradient></defs>
<circle class="bg" cx="${c}" cy="${c}" r="${R + 6}"/>
${rings}${ticks}
<line class="cross" x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}"/><line class="cross" x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}"/>
<g class="sweep"><path d="M${c} ${c}L${c + R} ${c}A${R} ${R} 0 0 0 ${(c + R * Math.cos(-0.6)).toFixed(1)} ${(c + R * Math.sin(-0.6)).toFixed(1)}Z" fill="url(#sw)"/><line x1="${c}" y1="${c}" x2="${c + R}" y2="${c}" stroke="#a49dd0" stroke-width="1.5" opacity="0.8"/></g>
${lines}
<circle class="tower" cx="${c}" cy="${c}" r="4"/><text class="tl" x="${c}" y="${c + 15}" text-anchor="middle">TOWER</text>
${blips}
</svg>`
}
