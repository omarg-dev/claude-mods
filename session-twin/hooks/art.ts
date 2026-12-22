import type { Subsystem, Twin } from '../types'

export const ACTIVE_MS = 7000

export const SUBS: readonly Subsystem[] = ['fs', 'edit', 'shell', 'web', 'agents', 'mcp', 'sys']
export const NAMES: Record<Subsystem, string> = {
  fs: 'Read files',
  edit: 'Edit files',
  shell: 'Run commands',
  web: 'Browse the web',
  agents: 'Send agents',
  mcp: 'Connected apps',
  sys: 'Other tools',
}

// ---------- the backdrop: the twin's topology ----------

export type Sat = { callsign: string; op: string; isHolding: boolean }

const PREFIX: Record<string, string> = { 'general-purpose': 'GEN', Explore: 'EXP', Plan: 'PLN', fork: 'FRK', 'claude-code-guide': 'GDE', 'web-fetch': 'WEB', teammate: 'TMT' }
export const prefixFor = (type: string) =>
  PREFIX[type] ?? ((type.split(':').pop() ?? type).replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase() || 'AGT')

// Callsigns by launch order within each type: EXP-1, EXP-2, GEN-1. ATC uses
// the same rule, so both mods name an agent the same way.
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

const clean = (s: string) => s.replace(/[<>&"']/g, '')

export function scene(t: Twin, now: number, sats: readonly Sat[] = []): string {
  const cx = 200
  const cy = 200
  const R = 138
  const parts: string[] = []
  const ctx = t.contextPct ?? 0
  const ring = 2 * Math.PI * 48
  const coreClass = t.status === 'busy' ? 'core busy' : t.status === 'waiting' ? 'core wait' : 'core idle'

  SUBS.forEach((s, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / SUBS.length
    const x = cx + R * Math.cos(a)
    const y = cy + R * Math.sin(a)
    const st = t.subs[s]
    const isHot = now - st.lastAt < ACTIVE_MS || (s === 'agents' && sats.length > 0)
    const isErr = st.lastError && now - st.lastAt < ACTIVE_MS * 3
    const heat = Math.min(1, Math.log10(1 + st.calls) / 2)
    const cls = isErr ? 'err' : isHot ? 'hot' : st.calls > 0 ? 'warm' : 'cold'
    const lx = cx + (R + 34) * Math.cos(a)
    const ly = cy + (R + 34) * Math.sin(a)
    parts.push(
      `<line class="edge ${cls}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`,
      isHot ? `<circle class="halo ${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26"/>` : '',
      `<circle class="node ${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(14 + heat * 8).toFixed(1)}"/>`,
      `<text class="lbl" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${NAMES[s]}</text>`,
      `<text class="cnt" x="${lx.toFixed(1)}" y="${(ly + 12).toFixed(1)}">${st.calls}${st.errors ? ` / ${st.errors}!` : ''}</text>`,
    )
  })

  // Agents in flight orbit the AGENTS node.
  const ai = SUBS.indexOf('agents')
  const aa = -Math.PI / 2 + (ai * 2 * Math.PI) / SUBS.length
  const ax = cx + R * Math.cos(aa)
  const ay = cy + R * Math.sin(aa)
  const orbit = sats.length === 0 ? '' : `<circle class="orbit" cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="54"/>` +
    sats.slice(0, 6).map((sat, i) => {
      const a = aa + 0.55 + i * 0.62
      const x = ax + 54 * Math.cos(a)
      const y = ay + 54 * Math.sin(a)
      const isLeft = x < ax
      const tx = isLeft ? x - 8 : x + 8
      const anchor = isLeft ? 'end' : 'start'
      return `<circle class="sat${sat.isHolding ? ' hold' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/><circle class="satping" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>` +
        `<text class="satcs" x="${tx.toFixed(1)}" y="${(y - 1).toFixed(1)}" text-anchor="${anchor}">${clean(sat.callsign)}</text>` +
        `<text class="satop" x="${tx.toFixed(1)}" y="${(y + 9).toFixed(1)}" text-anchor="${anchor}">${clean(sat.op).slice(0, 18)}</text>`
    }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
<style>
svg{--ink:#24212f;--dim:#8f8aa3;--acc:#5a5480;--err:#b8434a;--warn:#a87b2c;--bg:#f1f0f5}
@media (prefers-color-scheme: dark){svg{--ink:#d9d6e6;--dim:#56526a;--acc:#837da9;--err:#e0646b;--warn:#d6a45a;--bg:#08070b}}
.grid{stroke:var(--dim);stroke-width:0.5;opacity:0.25}
.edge{stroke:var(--dim);stroke-width:1.2;opacity:0.5}
.edge.warm{opacity:0.8}
.edge.hot{stroke:var(--acc);stroke-width:2.2;opacity:1;stroke-dasharray:6 8;animation:flow 1.1s linear infinite}
.edge.err{stroke:var(--err);stroke-width:2;opacity:0.9;stroke-dasharray:3 6}
.node{fill:var(--bg);stroke:var(--dim);stroke-width:1.5}
.node.warm{stroke:var(--ink)}
.node.hot{stroke:var(--acc);stroke-width:3}
.node.err{stroke:var(--err);stroke-width:3}
.halo{fill:none;stroke:var(--acc);stroke-width:1;opacity:0.5;animation:ping 1.8s ease-out infinite;transform-box:fill-box;transform-origin:center}
.halo.err{stroke:var(--err)}
.lbl{fill:var(--ink);font:600 10px ui-monospace,monospace;text-anchor:middle;letter-spacing:1.5px;opacity:0.85}
.cnt{fill:var(--dim);font:10px ui-monospace,monospace;text-anchor:middle}
.core{fill:var(--bg);stroke:var(--acc);stroke-width:3;transform-box:fill-box;transform-origin:center}
.core.idle{stroke:var(--dim);animation:breathe 6s ease-in-out infinite}
.core.busy{animation:beat 0.9s ease-in-out infinite}
.core.wait{stroke:var(--warn);animation:breathe 2s ease-in-out infinite}
.ctxbg{fill:none;stroke:var(--dim);stroke-width:4;opacity:0.3}
.ctx{fill:none;stroke:var(--acc);stroke-width:4;stroke-linecap:round}
.orbit{fill:none;stroke:var(--acc);stroke-width:1;stroke-dasharray:2 4;opacity:0.6;transform-box:fill-box;transform-origin:center;animation:turn 20s linear infinite}
.sat{fill:var(--acc)}
.sat.hold{fill:var(--warn)}
.satping{fill:none;stroke:var(--acc);stroke-width:1;transform-box:fill-box;transform-origin:center;animation:ping 1.8s ease-out infinite}
.satcs{fill:var(--ink);font:700 9px ui-monospace,monospace;letter-spacing:1px}
.satop{fill:var(--dim);font:8px ui-monospace,monospace}
@keyframes turn{to{transform:rotate(360deg)}}
.title{fill:var(--ink);font:700 11px ui-monospace,monospace;letter-spacing:3px;text-anchor:middle;opacity:0.7}
.sub{fill:var(--dim);font:9px ui-monospace,monospace;letter-spacing:2px;text-anchor:middle}
@keyframes flow{to{stroke-dashoffset:-28}}
@keyframes ping{0%{transform:scale(0.7);opacity:0.7}100%{transform:scale(1.6);opacity:0}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes beat{0%,100%{transform:scale(1)}30%{transform:scale(1.12)}}
</style>
<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path class="grid" d="M40 0H0V40" fill="none"/></pattern></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<svg x="58%" y="2%" width="40%" height="62%" viewBox="-50 0 450 420" preserveAspectRatio="xMaxYMin meet">
<g opacity="0.8">
${parts.join('\n')}
${orbit}
<circle class="ctxbg" cx="${cx}" cy="${cy}" r="48"/>
<circle class="ctx" cx="${cx}" cy="${cy}" r="48" stroke-dasharray="${((ring * ctx) / 100).toFixed(1)} ${ring.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
<circle class="${coreClass}" cx="${cx}" cy="${cy}" r="34"/>
<text class="title" x="${cx}" y="${cy - 2}">CLAUDE</text>
<text class="sub" x="${cx}" y="${cy + 12}">${t.status.toUpperCase()}</text>
<text class="sub" x="${cx}" y="${cy + 72}">ctx ${t.contextPct === null ? '--' : Math.round(ctx)}%</text>
</g>
</svg>
</svg>`
}

// ---------- telemetry pane ----------

export function fmtMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function fmtAge(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h${m % 60}m`
}
