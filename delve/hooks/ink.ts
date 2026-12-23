// The pixel canvas and the palette every picture of the dungeon is drawn with.
// The same file sits in the delve mod and in session-twin: keep them identical.

export const C: Record<string, string> = {
  k: '#2e222f', K: '#160805', d: '#3e3546', D: '#625565', p: '#7f708a', g: '#9babb2', G: '#c7dcd0', W: '#ffffff', c: '#bfbfbf',
  n: '#966c6c', N: '#694f62', t: '#ab947a', T: '#d0ccb0', f: '#a29271', o: '#f79617', O: '#fb6b1d', Y: '#fbb954', y: '#ffee83',
  r: '#e83b3b', R: '#ae2334', b: '#cd683d', B: '#9e4539', a: '#e6904e', m: '#7a3045', e: '#1ebc73', E: '#239063', q: '#91db69', Q: '#165a4c',
  u: '#4d9be6', U: '#4d65b4', v: '#484a77', V: '#323353', l: '#a884f3', L: '#905ea9', M: '#6b3e75', z: '#45293f', s: '#cddf6c', j: '#a2a947', J: '#676633',
  i: '#8fd3ff', h: '#ead9dd', H: '#b3a5bb', x: '#33684a', Z: '#1d3f42', A: '#7aa83f', F: '#d3bfdc', X: '#5a59b8', S: '#393790', P: '#23224a', I: '#43264f',
}

// A number in [0, 1) that is always the same for the same inputs.
export function rand(a: number, b = 0): number {
  let x = (Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263)) >>> 0
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

type Hsl = [number, number, number]
export function toHsl(hex: string): Hsl {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const hi = Math.max(r, g, b)
  const lo = Math.min(r, g, b)
  const l = (hi + lo) / 2
  if (hi === lo) return [0, 0, l]
  const d = hi - lo
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]
}
export function toHex([h, s, l]: Hsl): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const k = Math.floor((((h % 360) + 360) % 360) / 60)
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k] ?? [0, 0, 0]
  return `#${rgb.map(v => Math.round(clamp(v + m, 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`
}

// A color changed for a deeper visit; the identity on the first.
export type Grade = (hex: string) => string
export const plain: Grade = hex => hex

// Dark areas turn around the color wheel, a different way each time round.
// Daylight ones would glare, so light of another color falls on them instead:
// sunset, moonlight, a green storm, and on through the names in DEPTHS.
const TURNS = [0, -38, 34, 78, -78, 125, 165, -125, 22, 190] as const
const LIGHTS = ['', '#ff9f86', '#6676e0', '#a9d67c', '#c184f2', '#b4e6ff', '#ee5f5f', '#80d8cc', '#dba86a', '#4f5abc'] as const
export const areaGrade = (depth: number, isDay = false): Grade => {
  const light = LIGHTS[depth === 0 ? 0 : ((depth - 1) % (LIGHTS.length - 1)) + 1] ?? ''
  if (isDay && light !== '') {
    const by = [1, 3, 5].map(i => parseInt(light.slice(i, i + 2), 16) / 235)
    return hex => `#${by.map((k, i) => Math.round(clamp(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k, 0, 255)).toString(16).padStart(2, '0')).join('')}`
  }
  const turn = TURNS[depth % TURNS.length] ?? 0
  if (turn === 0) return plain
  return hex => {
    const [h, s, l] = toHsl(hex)
    return toHex([(h + turn + 720) % 360, s * 0.86, l])
  }
}

// What the monsters of each round are called, and the tone they are dyed in:
// a hue, how far toward it, how much color, and how much light.
export const DEPTHS = ['', 'Ashen', 'Gilded', 'Venom', 'Astral', 'Frozen', 'Blood', 'Phantom', 'Ancient', 'Abyssal'] as const
const DYES: readonly [number, number, number, number][] = [
  [0, 0, 1, 0], [20, 0.4, 0.3, -0.05], [44, 0.85, 1.1, 0.04], [96, 0.85, 1.1, 0], [278, 0.85, 1.05, 0.02],
  [200, 0.88, 0.95, 0.07], [354, 0.9, 1.15, -0.04], [176, 0.7, 0.45, 0.12], [32, 0.8, 0.5, -0.03], [236, 0.88, 1.0, -0.08],
]
// How much duller moving things in the background are than those in the fight.
export const far = (g: Grade): Grade => hex => {
  const [h, s, l] = toHsl(g(hex))
  return toHex([h, s * 0.62, l * 0.62])
}

export const foeGrade = (depth: number): Grade => {
  const [to, k, sat, light] = DYES[depth === 0 ? 0 : ((depth - 1) % (DYES.length - 1)) + 1] ?? [0, 0, 1, 0]
  if (k === 0) return plain
  return hex => {
    const [h, s, l] = toHsl(hex)
    const turn = ((to - h + 540) % 360) - 180
    // Whites and blacks stay what they are, so eyes and teeth still read.
    if (l > 0.93 || l < 0.09) return hex
    return toHex([(h + turn * k + 720) % 360, clamp(Math.max(s, 0.2) * sat, 0, 1), clamp(l + light, 0.05, 0.93)])
  }
}

// One foe dyed toward a hue of its own, for whoever ends a run.
export const dyeGrade = (hue: number): Grade => hex => {
  const [h, s, l] = toHsl(hex)
  if (l > 0.93 || l < 0.09) return hex
  const turn = ((hue - h + 540) % 360) - 180
  return toHex([(h + turn * 0.8 + 720) % 360, clamp(Math.max(s, 0.3) * 1.1, 0, 1), clamp(l * 0.94, 0.05, 0.93)])
}

export type Grid = readonly string[]
export type Pal = Record<string, string>

export class Pix {
  readonly px: (string | null)[]
  readonly w: number
  readonly h: number
  private readonly ox: number
  private readonly oy: number
  constructor(w: number, h: number, ox = 0, oy = 0) {
    this.w = w
    this.h = h
    this.ox = ox
    this.oy = oy
    this.px = new Array<string | null>(w * h).fill(null)
  }
  get(x: number, y: number): string | null {
    const X = x + this.ox
    const Y = y + this.oy
    return X < 0 || Y < 0 || X >= this.w || Y >= this.h ? null : (this.px[Y * this.w + X] ?? null)
  }
  put(x: number, y: number, color: string, w = 1, h = 1) {
    const c = C[color] ?? color
    const x0 = Math.round(x) + this.ox
    const y0 = Math.round(y) + this.oy
    for (let j = Math.max(0, y0); j < Math.min(this.h, y0 + Math.round(h)); j++) for (let i = Math.max(0, x0); i < Math.min(this.w, x0 + Math.round(w)); i++) this.px[j * this.w + i] = c
  }
  spr(g: Grid, x: number, y: number, pal: Pal = {}, isFlipped = false) {
    const w = Math.max(...g.map(r => r.length))
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[i]!
        if (ch !== '.' && ch !== ' ') this.put(x + (isFlipped ? w - 1 - i : i), y + j, pal[ch] ?? ch)
      }
    })
  }
  // A lump lit from above, in four flat tones.
  ball(x: number, y: number, rx: number, ry: number, [hi, mid, lo, dk]: readonly [string, string, string, string], lean = 0.4) {
    for (let j = -Math.ceil(ry); j <= ry; j++) {
      for (let i = -Math.ceil(rx); i <= rx; i++) {
        if ((i * i) / (rx + 0.4) ** 2 + (j * j) / (ry + 0.4) ** 2 > 1) continue
        const t = -(j / ry) * 0.75 - (i / rx) * lean
        this.put(x + i, y + j, t > 0.5 ? hi : t > -0.2 ? mid : t > -0.66 ? lo : dk)
      }
    }
  }
  disc(x: number, y: number, r: number, color: string | ((i: number, j: number) => string)) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) this.put(x + i, y + j, typeof color === 'string' ? color : color(i, j))
  }
  // Rows from `y0` down to `y1` stand back: darker, duller, and closer to their
  // own average, so whoever stands before them reads at once.
  recede(y0: number, y1: number, light: number) {
    const sum = [0, 0, 0]
    let n = 0
    const rgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
    for (let i = y0 * this.w; i < y1 * this.w; i += 7) { const c = this.px[i]; if (c == null) continue; rgb(c).forEach((v, k) => { sum[k]! += v }); n++ }
    const mean = sum.map(v => v / Math.max(1, n))
    const done = new Map<string, string>()
    for (let i = y0 * this.w; i < y1 * this.w; i++) {
      const c = this.px[i]
      if (c == null) continue
      let to = done.get(c)
      if (to === undefined) {
        const v = rgb(c).map((q, k) => q * 0.78 + mean[k]! * 0.22)
        const grey = v[0]! * 0.3 + v[1]! * 0.59 + v[2]! * 0.11
        to = `#${v.map(q => Math.round(((q * 0.97 + grey * 0.03) * light) / 3) * 3).map(q => clamp(q, 0, 255).toString(16).padStart(2, '0')).join('')}`
        done.set(c, to)
      }
      this.px[i] = to
    }
  }
  // The same picture with its free half a pixel over: the other end stays put.
  leaned(isHung: boolean): Pix {
    const o = new Pix(this.w + 1, this.h, this.ox, this.oy)
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.px[y * this.w + x]; if (c != null) o.put(x - this.ox + ((isHung ? y >= this.h / 2 : y < this.h / 2) ? 1 : 0), y - this.oy, c) }
    return o
  }
  // Light falling on what is drawn already, in hard steps.
  light(x0: number, y0: number, r: number, rgb: readonly [number, number, number], strength: number) {
    for (let y = Math.max(0, Math.floor(y0 - r)); y < Math.min(this.h, y0 + r); y++) {
      for (let x = Math.max(0, Math.floor(x0 - r)); x < Math.min(this.w, x0 + r); x++) {
        const o = this.px[y * this.w + x]
        const q = 1 - Math.hypot(x - x0, (y - y0) * 1.1) / r
        if (o == null || q <= 0) continue
        const k = (Math.ceil(q * 4) / 4) * strength
        this.px[y * this.w + x] = `#${[0, 1, 2].map(i => Math.min(255, Math.round((parseInt(o.slice(1 + 2 * i, 3 + 2 * i), 16) * (1 + k * 0.9) + rgb[i]! * k * 0.32) / 5) * 5).toString(16).padStart(2, '0')).join('')}`
      }
    }
  }
  // One path for each color, in as few blocks as will do. The colors that cover
  // most come first, and a block may run on under any color still to come, which
  // then paints over it: a brick wall is one block and its joints. `flipW`
  // mirrors a figure that wide.
  svg(grade: Grade = plain, flipW: number | null = null): string {
    const { w, h } = this
    const area = new Map<string, number>()
    for (const c of this.px) if (c != null) area.set(c, (area.get(c) ?? 0) + 1)
    const colors = [...area.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
    const rank = new Map(colors.map((c, i) => [c, i] as const))
    const at = Int32Array.from(this.px, c => (c == null ? -1 : rank.get(c)!))
    const cells: number[][] = colors.map(() => [])
    at.forEach((r, i) => { if (r >= 0) cells[r]!.push(i) })
    const isDone = new Uint8Array(w * h)
    let out = ''
    colors.forEach((color, r) => {
      let d = ''
      let penX = 0
      let penY = 0
      for (const i of cells[r]!) {
        if (isDone[i]) continue
        const y = Math.floor(i / w)
        const x = i - y * w
        // As far right as this color or one still to come reaches, back to the
        // last pixel that is really its own.
        let end = x
        for (let q = x; q < w && at[y * w + q]! >= r; q++) if (at[y * w + q] === r && !isDone[y * w + q]) end = q
        const n = end - x + 1
        let tall = 1
        for (let to = y + 1; to < h; to++) {
          let isOpen = true
          let isNeeded = false
          for (let q = to * w + x; q < to * w + x + n; q++) {
            if (at[q]! < r) { isOpen = false; break }
            if (at[q] === r && !isDone[q]) isNeeded = true
          }
          if (!isOpen) break
          if (isNeeded) tall = to - y + 1
        }
        for (let b = y; b < y + tall; b++) for (let q = b * w + x; q < b * w + x + n; q++) if (at[q] === r) isDone[q] = 1
        const X = flipW === null ? x - this.ox : flipW - (end + 1 - this.ox)
        const Y = y - this.oy
        d += `${d === '' ? `M${X} ${Y}` : `m${X - penX}${Y < penY ? '' : ' '}${Y - penY}`}h${n}v${tall}h-${n}`
        penX = X
        penY = Y + tall
      }
      out += `<path fill="${grade(color)}" d="${d}"/>`
    })
    return out
  }
}

// The picture last handed over in each place, and what it showed. The app reads,
// cleans and decodes every picture that is not the very same text as before, and
// the clock alone makes each one differ. So where all that changed is how far
// along its motions are, the old one is handed over again: it is still on screen,
// and further along by itself. `moments` tells one blow from the next like it.
const last = new Map<string, { shows: string; source: string }>()
const CLOCKS = /--[takb]:-?\d+ms|animation-delay:-\d+ms|(infinite|both|steps\(1\)) -\d+ms/g
export function steady(place: string, source: string, moments = ''): string {
  const shows = `${moments}|${source.replace(CLOCKS, '')}`
  const had = last.get(place)
  if (had !== undefined && had.shows === shows) return had.source
  last.set(place, { shows, source })
  return source
}

// For a picture in a panel: never the same text as in the drawing before. The app
// lifts a picture that stayed the same out of the panel on screen before it swaps
// the redrawn one in; with the panel focused it then measures one with no pictures
// in it, and the scroll falls to the top. But the app also keeps each new picture it
// is handed in memory, a megabyte or so apiece, long after it is gone: a few hundred
// and the whole window crawls. So a picture goes round the same few texts, which the
// app knows already.
const ROUND = 4
const turns = new Map<string, number>()
export function anew(source: string): string {
  const turn = ((turns.get(source) ?? -1) + 1) % ROUND
  // The newest go last, and the oldest are let go.
  turns.delete(source)
  turns.set(source, turn)
  if (turns.size > 80) for (const k of [...turns.keys()].slice(0, 20)) turns.delete(k)
  return source.replace(/<\/svg>\s*$/, `<!--${turn}--></svg>`)
}

// The same picture holding still, in the pose its clock has it in. A moving one has
// the app paint the page around it five times a second for as long as it is seen.
export const stilled = (source: string): string => source.replace(/<\/svg>\s*$/, '<style>*{animation-play-state:paused!important}</style></svg>')

// Drawings kept by what they were made from: a redraw every couple of seconds
// then costs a look-up. The oldest go once there are many.
const kept = new Map<string, string>()
export function once(name: string, make: () => string): string {
  const had = kept.get(name)
  if (had !== undefined) return had
  const made = make()
  if (kept.size > 160) for (const k of [...kept.keys()].slice(0, 40)) kept.delete(k)
  kept.set(name, made)
  return made
}

// ---------- figures ----------

// A part of a figure and the motion it has (a class of SCENE_CSS, or none).
export type Part = readonly [cls: string, draw: (c: Pix) => void]
export type Figure = { w: number; h: number; parts: readonly Part[] }

// Draws a figure with its top left corner at 0 0; parts may reach outside it.
// Someone mostly dark would sink into a backdrop: their middle tones are lifted
// until, on the whole, they are as light as the rest of the cast.
export function lit(f: Figure, grade: Grade, want = 0.43): Grade {
  let sum = 0
  let n = 0
  for (const [, draw] of f.parts) {
    const c = new Pix(f.w + 36, f.h + 30, 18, 18)
    draw(c)
    for (const p of c.px) if (p != null) { sum += toHsl(grade(p))[2]; n++ }
  }
  const lift = clamp(want - sum / Math.max(1, n), 0, 0.2)
  if (lift < 0.02) return grade
  return hex => {
    const to = grade(hex)
    const [h, s, l] = toHsl(to)
    return l < 0.1 || l > 0.8 ? to : toHex([h, s, l + lift * 1.15])
  }
}

export function figure(f: Figure, grade: Grade = plain, isFlipped = false): string {
  return f.parts.map(([cls, draw]) => {
    const c = new Pix(f.w + 36, f.h + 30, 18, 18)
    draw(c)
    const art = c.svg(grade, isFlipped ? f.w : null)
    return cls === '' ? art : `<g class="${cls}">${art}</g>`
  }).join('')
}
