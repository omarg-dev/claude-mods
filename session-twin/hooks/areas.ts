// The ten areas of the dungeon, ten floors each: a still picture, and what
// moves in it. Drawn at any width. The same file sits in the delve mod and in
// session-twin: keep them identical.
import { Pix, areaGrade, far, once, rand } from './ink'
import type { Grade } from './ink'

export type Area = { name: string; isDay?: boolean; draw: (c: Pix, W: number, F: number) => void; alive: (W: number, F: number, g: Grade) => string }

// ---------- moving bits ----------

const bit = (cls: string, x: number, y: number, w: number, h: number, fill: string, delay = 0, style = '') =>
  `<rect class="${cls}" x="${Math.round(x)}" y="${Math.round(y)}" width="${w}" height="${h}" fill="${fill}" style="animation-delay:calc(var(--t) - ${delay.toFixed(2)}s)${style}"/>`
// Things there are a crowd of are thinned out: the fight is what matters.
const many = (n: number, make: (i: number) => string) => Array.from({ length: Math.round(n > 7 ? n * 0.55 : n) }, (_, i) => make(i)).join('')
const drawn = (w: number, h: number, g: Grade, draw: (c: Pix) => void) => {
  const c = new Pix(w, h)
  draw(c)
  return c.svg(g)
}
const put = (x: number, y: number, art: string, cls = '', delay = 0) => `<g transform="translate(${Math.round(x)} ${Math.round(y)})">${cls === '' ? art : `<g class="${cls}" style="animation-delay:calc(var(--t) - ${delay.toFixed(2)}s)">${art}</g>`}</g>`
// Something rooted at one end that sways a pixel.
const sway = (x: number, y: number, w: number, h: number, g: Grade, draw: (c: Pix) => void, delay: number, isHung = false) => {
  const c = new Pix(w, h)
  draw(c)
  return put(x, y, c.svg(g), 'dz-fa dz-slow3', delay) + put(x, y, c.leaned(isHung).svg(g), 'dz-fb dz-slow3', delay)
}
// A straight way of `n` whole pixels, taken one at a time.
const go = (name: string, n: number) => `;--${name}:${Math.round(n)}px;animation-timing-function:steps(${Math.max(1, Math.abs(Math.round(n)))})`
// Light that breathes, in two hard steps.
const glow = (x: number, y: number, r: number, color: string, delay = 0) => {
  const ring = (q: number) => Array.from({ length: q * 2 + 1 }, (_, i) => { const w = Math.round(Math.sqrt(q * q - (i - q) ** 2)); return w > 0 ? `M${x - w} ${y + i - q}h${2 * w + 1}v1h-${2 * w + 1}z` : '' }).join('')
  return `<g class="dz-light" fill="${color}" fill-opacity="0.07" style="animation-delay:calc(var(--t) - ${delay.toFixed(2)}s)"><path d="${ring(r)}"/><path d="${ring(Math.round(r * 0.6))}"/></g>`
}
const flame = (x: number, y: number, g: Grade, [a, b, c]: readonly [string, string, string] = ['#fb6b1d', '#f79617', '#ffee83']) =>
  put(x, y, drawn(3, 6, g, p => { p.put(1, 0, b, 1, 2); p.put(0, 2, a, 3, 3); p.put(1, 2, c, 1, 3); p.put(1, 5, b) }), 'dz-fa', x * 0.13) +
  put(x, y, drawn(3, 6, g, p => { p.put(0, 1, b, 1, 2); p.put(0, 3, a, 3, 2); p.put(1, 3, c, 1, 2); p.put(2, 2, b); p.put(1, 5, b) }), 'dz-fb', x * 0.13)

// ---------- rock and brick ----------

// Fills what `isSolid` says with rock whose tones follow the distance to the
// open: a lit rim, then darker.
function terrain(c: Pix, W: number, isSolid: (x: number, y: number) => boolean, ramp: readonly string[], joint: (t: number, d: number, x: number, y: number) => string | null) {
  const H = c.h
  const is = (x: number, y: number) => x < 0 || x >= W || y >= H || y < 0 || isSolid(x, y)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isSolid(x, y)) continue
      let d = 99
      let isUpright = true
      for (let r = 1; r <= 10 && d === 99; r++) {
        for (const [i, j, up] of [[0, -r, true], [0, r, true], [-r, 0, false], [r, 0, false]] as const) if (!is(x + i, y + j)) { d = r - 1; isUpright = up; break }
        if (d === 99 && r > 1) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (!is(x + i * (r - 1), y + j * (r - 1))) { d = r - 1; break }
      }
      const k = Math.min(d, ramp.length - 1)
      c.put(x, y, joint(isUpright ? x : y, k, x, y) ?? ramp[k]!)
    }
  }
}
const bricks = (c: Pix, line: string, face: readonly [string, string], x1: number, y1: number, w = 8, h = 4) => {
  for (let y = 0; y < y1; y++) {
    for (let x = 0; x < x1; x++) {
      const r = Math.floor(y / h)
      const X = x + (r % 2) * (w / 2)
      c.put(x, y, y % h === h - 1 || X % w === 0 ? line : y % h === 0 && rand(r, Math.floor(X / w)) > 0.35 ? face[1] : face[0])
    }
  }
}
// Every `gap` pixels out from the middle, both ways.
const spread = (W: number, gap: number, first: number) => {
  const out: number[] = []
  for (let x = W / 2 + first; x < W + gap; x += gap) out.push(Math.round(x), Math.round(W - x))
  return out
}
const LANTERN = ['..r..', '..r..', '.r.r.', '.r.R.', 'r...R', 'r...r', 'r...r', '.rrr.']

export const AREAS: readonly Area[] = [
  {
    name: 'Castle dungeon',
    draw(c, W, F) {
      bricks(c, '#0e0d13', ['#1a171f', '#262029'], W, F)
      const m = W / 2
      for (let y = 0; y < F; y++) {
        for (let x = 0; x < W; x++) {
          if (Math.abs(Math.floor(x / 8) * 8 + 4 - m) >= 34 - Math.abs(Math.floor(y / 8) - 2) * 7) continue
          const o = c.get(x, y)
          c.put(x, y, o === '#0e0d13' ? '#1f0a10' : o === '#1a171f' ? '#3b1519' : '#521d20')
        }
      }
      const drops = spread(W, 62, 18)
      const isSolid = (x: number, y: number) => y >= F || y < 2 || drops.some(p => x >= p - 8 && x < p + 8 && y < 13) || (Math.abs(x - m) < 18 && y < 7)
      terrain(c, W, isSolid, ['#f6d9d6', '#b7a0c2', '#6c6496', '#1d1b35', '#7b6c98', '#403c6e', '#17152b', '#39366a', '#100f1e'], (t, d) =>
        d < 3 ? (t % 7 === 0 ? '#3a3560' : null) : d === 4 || d === 5 || d === 7 ? ((t + (d === 7 ? 1 : 0)) % 4 === 0 ? '#17152b' : null) : null)
      for (const p of drops) { c.spr(LANTERN, p - 2, 13); c.light(p, 20, 26, [255, 110, 80], 0.75) }
      // Barred windows between the lanterns.
      for (const p of spread(W, 62, 47)) { c.put(p - 4, F - 26, '#0b0a12', 9, 12); c.put(p - 5, F - 27, '#6c6496', 11); c.put(p - 5, F - 14, '#b7a0c2', 11); for (const i of [-2, 1]) c.put(p + i, F - 26, '#403c6e', 1, 12) }
    },
    alive: (W, F, g) => spread(W, 62, 18).filter(p => p > 0 && p < W).map((p, i) => glow(p, 20, 17, g('#ff6a4a'), i * 0.7) + flame(p - 1, 15, g) + many(3, k => bit('dz-rise', p - 3 + k * 3, 15, 1, 1, g('#ffb27a'), k * 1.3 + i * 0.4))).join('') +
      many(W / 24, i => bit('dz-dust', rand(i, 2) * W, F - 4 - rand(i, 3) * 14, 1, 1, g('#f6d9d6'), i * 1.7)),
  },
  {
    name: 'Sewers',
    draw(c, W, F) {
      bricks(c, '#060911', ['#0a0f1b', '#0f1624'], W, F, 10, 5)
      const isSolid = (x: number, y: number) => y >= F || y < 2 || (y < 7 && x < W * 0.3) || (y < 11 && x < W * 0.11) || (y < 6 && x > W * 0.72)
      const tall = (x: number) => {
        c.put(x, 0, '#241b30', 5, F); c.put(x, 0, '#46385a', 1, F); c.put(x + 1, 0, '#33263f', 1, F); c.put(x + 4, 0, '#170f20', 1, F)
        for (let y = 12; y < F - 3; y += 11) { c.put(x - 1, y, '#5b4a70', 7); c.put(x - 1, y + 1, '#33263f', 7) }
        // Set into the floor.
        c.put(x - 2, F - 2, '#5b4a70', 9); c.put(x - 2, F - 1, '#33263f', 9)
      }
      const flat = (x: number, y: number, w: number) => {
        c.put(x, y, '#241b30', w, 5); c.put(x, y, '#46385a', w); c.put(x, y + 1, '#33263f', w); c.put(x, y + 4, '#170f20', w)
        for (let i = 9; i < w - 4; i += 12) { c.put(x + i, y - 1, '#5b4a70', 1, 7); c.put(x + i + 1, y - 1, '#33263f', 1, 7) }
      }
      const [a, b, d] = [0.36, 0.575, 0.9].map(k => Math.round(W * k)) as [number, number, number]
      // Pipes run from pipe to pipe, or off the edge of the picture.
      flat(0, F - 18, a); flat(a, 15, b - a); flat(b, F - 25, d - b); flat(d, F - 13, W - d)
      for (const x of [a, b, d]) tall(x)
      for (const [x, y] of [[a, F - 18], [a, 15], [b, 15], [b, F - 25], [d, F - 25], [d, F - 13]] as const) { c.put(x - 1, y - 1, '#5b4a70', 7, 7); c.put(x, y, '#46385a', 5, 5); c.put(x + 1, y + 1, '#241b30', 3, 3) }
      terrain(c, W, isSolid, ['#a5f5cc', '#1fae70', '#17965f', '#13302b', '#168f5c', '#13302b', '#1d3f3a', '#15191c', '#15191c'], (t, d) =>
        d === 0 ? (t % 6 === 0 ? '#1fae70' : null) : d < 3 ? (t % 6 === 0 ? '#13302b' : null) : d === 4 ? ((t + 2) % 5 === 0 || rand(t, 3) > 0.8 ? '#13302b' : null) : d === 6 ? (rand(t, 9) > 0.5 ? '#15191c' : null) : null)
      // A channel of slime in the floor, under the drain.
      const s = Math.round(W * 0.68)
      c.disc(s, F - 13, 4, (i, j) => (i * i + j * j > 11 ? '#5b4a70' : '#05070d')); c.put(s - 1, F - 12, '#1ebc73', 3, 12)
      c.put(s - 9, F, '#0f5c40', 19, 4); c.put(s - 9, F, '#91db69', 19)
      c.light(s, F - 4, 26, [70, 255, 150], 0.55); c.light(Math.round(W * 0.25), 14, 22, [70, 255, 170], 0.35)
    },
    alive(W, F, g) {
      const s = Math.round(W * 0.68)
      return glow(s, F - 3, 13, g('#46ff96')) +
        many(5, i => bit('dz-fall', s - 1 + (i % 3), F - 12, 1, 3, g(i % 2 ? '#cdf5a0' : '#91db69'), i * 0.17, `${go('fall', 10)};animation-duration:0.8s`)) +
        many(6, i => bit('dz-glint', s - 8 + i * 3, F, 2, 1, g('#e6ffc8'), i * 0.37)) +
        [0.36, 0.575, 0.12, 0.8].map((k, i) => bit('dz-fall', W * k + 2, i < 2 ? 21 : 11, 1, 2, g('#a5f5cc'), i * 0.9, `${go('fall', F - (i < 2 ? 22 : 12))};animation-duration:2.6s`)).join('') +
        many(3, i => bit('dz-steam', W * 0.36 + 6 + i, 14 - i, 2 + (i % 2), 2, g('#7f8aa3'), i * 0.9)) + many(3, i => bit('dz-steam', W * 0.9 - 4 - i, F - 26, 2, 2, g('#7f8aa3'), 0.5 + i))
    },
  },
  {
    name: 'Green Revolt',
    draw(c, W, F) {
      c.put(0, 0, '#0d0512', W, c.h)
      const used: [number, number, number, number][] = []
      for (let i = 0; i < W * 3.5; i++) {
        const b = rand(i, 1)
        const w = b > 0.86 ? 8 : b > 0.5 ? 6 : b > 0.25 ? 4 : 3
        const h = b > 0.86 ? 7 : b > 0.5 ? 3 : b > 0.25 ? 4 : 6
        const x = Math.floor(rand(i, 2) * (W + 6)) - 4
        const y = Math.floor(rand(i, 3) * (F - 9)) + 7
        if (rand(Math.floor(x / 22), Math.floor(y / 13) + 50) < 0.22 || y + h > F - 1 || used.some(([a, q, e, r]) => x < a + e + 1 && x + w + 1 > a && y < q + r + 1 && y + h + 1 > q)) continue
        used.push([x, y, w, h])
        c.put(x, y, '#2a2664', w, h); c.put(x + 1, y + 1, '#19163f', w - 2, h - 2)
      }
      c.put(0, 0, '#17143b', W, 5)
      for (let x = 0; x < W; x += 7) c.put(x + 1, 1, 'V', 5, 3)
      c.put(0, 5, 'U', W); c.put(0, F, 'U', W)
      for (let x = 0; x < W; x++) { if (rand(x, 5) > 0.72) c.put(x, F, 'u'); if (rand(x, 6) > 0.8) c.put(x, 5, 'u') }
      c.put(0, F + 1, '#0d0512', W, c.h)
      for (let r = 0; r < 2; r++) for (let x = -3 + r * 4; x < W; x += 8) { c.put(x, F + 2 + r * 4, r ? '#17143b' : 'V', 7, 3); c.put(x, F + 2 + r * 4, r ? 'V' : 'v', 7) }
      // Roots break through the ceiling.
      for (let i = 0; i < W / 26; i++) { let x = Math.round(rand(i, 71) * W); const n = 5 + Math.round(rand(i, 72) * 7); for (let k = 0; k < n; k++) { c.put(x, 5 + k, k % 3 ? '#4a5a2a' : '#76903c', k < 3 ? 2 : 1); if (rand(i * 9 + k, 73) > 0.6) x += rand(k, i) > 0.5 ? 1 : -1 } }
      for (const x of [Math.round(W * 0.37), Math.round(W * 0.65)]) { c.put(x, 20, 'B', 1, 5); c.put(x - 1, 19, 'g', 3); c.light(x, 18, 20, [255, 130, 60], 0.8) }
    },
    alive: (W, F, g) => [0.37, 0.65].map((k, i) => { const x = Math.round(W * k); return glow(x, 17, 14, g('#ff9a4a'), i * 0.8) + flame(x - 1, 13, g) + many(3, j => bit('dz-rise', x - 1 + j, 13, 1, 1, g('#ffcf7a'), j * 1.1 + i * 0.5)) }).join('') +
      many(W / 30, i => put(rand(i, 81) * W, 12 + rand(i, 82) * (F - 24), `<path fill="${g('#ff5a5a')}" d="M0 0h1v1h-1zM3 0h1v1h-1z"/>`, 'dz-eyes', i * 2.3)),
  },
  {
    name: 'Al-Zahra temple', isDay: true,
    draw(c, W, F) {
      const m = Math.round(W / 2)
      c.put(0, 0, '#3a99f5', W, c.h)
      for (let y = 10; y < F; y++) for (let x = 0; x < W; x++) if (y > 24 || (y > 17 ? (x + y) % 2 === 0 : x % 4 === (y % 2) * 2)) c.put(x, y, '#88d9ff')
      // Dunes far off.
      for (let x = 0; x < W; x++) { const h = Math.round(6 + Math.sin(x / 13) * 3 + Math.sin(x / 5.3) * 1.2); c.put(x, F - h, '#ffe0a0', 1, h); c.put(x, F - h + 2, '#f4bf74', 1, h) }
      const dome = (x: number, y: number, r: number) => {
        c.disc(x, y, r, i => (i < -r * 0.3 ? '#f9b05a' : i < r * 0.45 ? '#f08a3a' : '#d2602a'))
        c.put(x - r, y, '#f08a3a', 2 * r + 1, F - y); c.put(x - r, y, '#f9b05a', Math.round(r * 0.7), F - y)
        c.put(x + Math.round(r * 0.45), y, '#d2602a', r - Math.round(r * 0.45) + 1, F - y); c.put(x, y - r - 3, '#fbb954', 1, 3)
      }
      dome(m, F - 21, 9); dome(m - 18, F - 14, 6); dome(m + 18, F - 14, 6)
      c.put(m - 28, F - 11, '#f08a3a', 57, 11); c.put(m - 28, F - 11, '#f9b05a', 57)
      for (let x = m - 28; x < m + 29; x += 6) c.put(x, F - 13, '#f9b05a', 3, 2)
      c.put(m + 10, F - 10, '#d2602a', 19, 10)
      for (let y = F - 8; y < F; y += 4) for (let x = m - 27 + (y % 8); x < m + 28; x += 9) c.put(x, y, '#c2582a', 5)
      for (const [x, w, h] of [[m, 4, 9], [m - 15, 2, 6], [m + 15, 2, 6]] as const) { c.put(x - w, F - h, '#271a2c', 2 * w + 1, h); c.put(x - w + 1, F - h - 1, '#271a2c', 2 * w - 1) }
      for (const [p, w, h, k, q] of [[W - 8, 22, 20, '#741b33', '#a02c3a'], [4, 20, 12, '#9e3223', '#c94e2c']] as const) for (let y = F - h; y < F; y++) { const z = Math.round((((y - F + h) / h) * w) / 2) + 3 + Math.floor(rand(y, p) * 2); c.put(p - z, y, k, 2 * z); c.put(p - z, y, q, z) }
      c.put(0, F, '#ffe9a8', W); c.put(0, F + 1, '#f9c268', W, 2)
      for (let x = 0; x < W; x++) { if (rand(x >> 1, 3) > 0.6) c.put(x, F + 1, '#ffe9a8'); c.put(x, F + 3, '#d9782f', 1, c.h); if (rand(x, 4) > 0.5) c.put(x, F + 3, '#f9c268') }
      for (let r = 0; r < 2; r++) for (let x = -2 + r * 5; x < W; x += 11) { c.put(x, F + 5 + r * 3, '#a84527', 10); c.put(x, F + 5 + r * 3, '#a84527', 1, 3) }
    },
    alive(W, F, g) {
      const m = Math.round(W / 2)
      const cloud = (x: number, y: number, w: number, s: number) => put(x, y, `<path fill="${g('#ffffff')}" d="M0 2h${w}v2h-${w}zM3 0h${w - 9}v2h-${w - 9}z"/><path fill="${g('#cbe9fb')}" d="M2 4h${w - 5}v1h-${w - 5}z"/>`, 'dz-cloud', s)
      return cloud(4, 11, 22, 3) + cloud(W * 0.72, 9, 26, 20) + cloud(W * 0.4, 2, 14, 11) +
        [m - 15, m, m + 15].map(x => flame(x - 1, F - 6, g)).join('') + glow(m, F - 4, 7, g('#ffb04a')) +
        put(m + 1, F - 33, drawn(7, 4, g, c => { c.put(0, 0, 'r', 6, 3); c.put(0, 1, 'R', 5); c.put(5, 1, 'R', 2) }), 'dz-wag') +
        many(W / 11, i => bit('dz-sand', -6, F - 1 - rand(i, 5) * 13, 2 + (i % 3), 1, g(i % 2 ? '#ffe9a8' : '#f9c268'), i * 0.61, go('go', W + 12)))
    },
  },
  {
    name: 'The Summit', isDay: true,
    draw(c, W, F) {
      c.put(0, 0, '#3f7fb5', W, c.h)
      for (let y = 14; y < F; y++) for (let x = 0; x < W; x++) if (y > 28 ? (x + y) % 2 === 0 : y > 20 && x % 4 === y % 4 && y % 2 === 0) c.put(x, y, '#5b94c0')
      const peak = (px: number, py: number, slope: number, a: string, b: string, hasSnow = false) => { for (let y = py; y < F; y++) { const w = (y - py) * slope + rand(y >> 1, Math.round(px)) * 2; c.put(px - w, y, a, 2 * w + 1); c.put(px + rand(y >> 1, Math.round(px) + 1) * 2, y, b, w); if (hasSnow && y - py < 7) c.put(px - w, y, y - py < 4 ? 'W' : 'G', y - py < 4 ? w + 1 : Math.max(1, w * 0.7)) } }
      peak(W * 0.32, 10, 0.28, '#4e5f86', '#36466b', true); peak(W * 0.77, 9, 0.3, '#3b5aa8', '#2c3f7c', true); peak(W * 0.5, 20, 0.7, '#54719c', '#435c86', true); peak(W * 0.67, 22, 0.5, '#323353', '#2a2b47')
      if (W > 150) peak(W * 0.14, 16, 0.4, '#54719c', '#435c86', true)
      const roof = (x: number) => Math.round(9 + (x < 24 ? (24 - x) * 0.95 : 0) + (x > W - 20 ? (x - W + 20) * 1.1 : 0) + (Math.abs(x - W * 0.52) < 9 ? 4 : 0) + Math.floor(rand(Math.floor(x / 4), 4) * 2.4))
      for (let x = 0; x < W; x++) {
        const h = Math.min(F, roof(x))
        c.put(x, 0, 'k', 1, h); c.put(x, h - 2, 'n', 1, 2); c.put(x, h - 3, rand(x, 1) > 0.45 ? 't' : 'n')
        if (rand(x, 2) > 0.7) c.put(x, h - 2, 'k')
        const t = 2 + Math.floor(rand(x, 7) * 3)
        c.put(x, h - 3 - t, 'N', 1, t); c.put(x, h - 4 - t - Math.floor(rand(x, 8) * 2), 'd', 1, 2)
      }
      c.put(0, F, 'k', W, c.h)
      for (let x = 0; x < W; x++) {
        c.put(x, F, rand(x, 11) > 0.2 ? 't' : 'k'); c.put(x, F + 1, rand(x >> 1, 12) > 0.3 ? 'n' : 'k'); c.put(x, F + 2, rand(x, 13) > 0.3 ? 't' : 'n')
        const t = 1 + Math.floor(rand(x, 14) * 3)
        c.put(x, F + 3, 'N', 1, t + 1); c.put(x, F + 4 + t, 'd', 1, 1 + Math.floor(rand(x, 15) * 2))
      }
    },
    alive(W, F, g) {
      const vine = (x: number, y: number, n: number, i: number) => sway(x, y, 4, n, g, c => { for (let k = 0; k < n; k++) c.put(k % 3 === 1 ? 1 : 0, k, k % 2 ? 'b' : 'B', k < 4 ? 2 : 1) }, i * 0.8, true)
      const bush = (x: number, i: number) => sway(x, F - 6, 6, 6, g, c => c.spr(['s..j.s', '.jj.j.', '..jJjs', '.j.J..', 'j..J..', '..JJ..'], 0, 0), i)
      const mist = (y: number, w: number, s: number) => put(W * 0.3, y, `<path fill="${g('#a9cbe4')}" fill-opacity="0.45" d="M0 0h${w}v1h-${w}zM4 1h${w - 10}v1h-${w - 10}zM8 -1h${w - 20}v1h-${w - 20}z"/>`, 'dz-cloud', s)
      return mist(F - 10, 40, 4) + mist(F - 15, 30, 22) + [0.47, 0.5, 0.55].map((k, i) => vine(W * k, 13, 7, i)).join('') + bush(11, 0.3) + bush(W * 0.48, 1.1) + bush(W - 8, 0.7) +
        many(3, i => put(W * 0.35 + i * 9, 17 + i * 2, `<path class="dz-fa" fill="${g('#2a2b47')}" d="M0 0h1v1h-1zM1 1h1v1h-1zM2 0h1v1h-1z"/><path class="dz-fb" fill="${g('#2a2b47')}" d="M0 1h3v1h-3z"/>`, 'dz-cloud', 8 + i * 3)) +
        many(W / 16, i => bit('dz-sand', -4, 12 + rand(i, 5) * (F - 14), 1, 1, g('#ffffff'), i * 0.9, `${go('go', W + 8)};animation-duration:7s`))
    },
  },
  {
    name: 'Last Siege', isDay: true,
    draw(c, W, F) {
      c.put(0, 0, '#ab6a8c', W, c.h)
      for (let y = 16; y < F; y++) for (let x = 0; x < W; x++) { const s = y - 16; if (s < 5 ? x % 4 === (y % 2) * 2 && y % 2 === 0 : s < 10 ? (x + y) % 2 === 0 && (y % 2 === 0 || x % 4 !== 1) : s < 14 ? (x + y) % 2 === 0 : true) c.put(x, y, '#866286') }
      c.disc(Math.round(W * 0.55), 17, 9, '#fff7e2')
      const ridge = (px: number, py: number, slope: number, color: string) => { for (let x = 0; x < W; x++) { const h = py + Math.floor(Math.abs(x - px) * slope + rand(Math.floor(x / 3), Math.round(px)) * 1.6); if (h < F) c.put(x, h, color, 1, F - h) } }
      ridge(4, 17, 0.55, '#2f2138'); ridge(W - 8, 20, 0.6, '#2f2138')
      const p = Math.round(W * 0.385)
      ridge(p, 18, 0.5, '#653656')
      for (let y = 18; y < F; y++) { const l = Math.round(p - (y - 18) / 0.5); const w = y < 24 ? p - l + Math.round((y - 18) * 0.9) : p - l + 5 - Math.round((y - 24) * 1.5); if (w > 0) c.put(l + 1, y + 1, '#d47984', w) }
      for (let x = 20, i = 0; x < W; x += 3, i++) {
        const X = x + Math.floor(rand(i, 2) * 3)
        const h = 7 + Math.floor(rand(i, 4) * 7)
        const color = rand(i, 9) > 0.86 ? '#733427' : '#160805'
        for (let k = 0; k < h; k++) { const w = k < 2 ? 0 : k % 2 === 0 ? Math.min(3, 1 + Math.floor(k / 4)) : Math.min(1, Math.floor(k / 4)); c.put(X - w, F - h + k, color, 2 * w + 1) }
      }
      for (let x = 20; x < W; x++) c.put(x, F - 3 - Math.floor(rand(x >> 1, 33) * 2), '#160805', 1, 5)
      c.put(0, 0, 'D', 14, F + 1)
      for (let r = 0; r < 11; r++) { const y = r * 4; c.put(0, y + 3, 'd', 14); for (let k = 0; k < 3; k++) { const x = (r % 2) * 3 + k * 6 + Math.floor(rand(r, k) * 2); c.put(x, y, 'd', 1, 3); if (rand(r, k + 5) > 0.6) c.put(x + 1, y + 2, 'd') } }
      c.put(12, 0, 'd', 2, F); c.put(0, 6, 'd', 18); c.put(0, 2, 'g', 18, 4); c.put(0, 2, 'G', 18); c.put(0, 7, 'p', 16); c.put(0, 5, 'p', 18)
      c.put(0, F, 'e', W, 2)
      for (let x = 0; x < W; x++) if (rand(x, 3) > 0.8) c.put(x, F + 1, 'q', 2)
      c.put(0, F + 2, 'E', W)
      for (let x = 0; x < W; x++) { const n = Math.floor(rand(x >> 1, 8) * 3); c.put(x, F + 3, 'B', 1, c.h); c.put(x, F + 3, 'Q', 1, n); c.put(x, F + 6 + Math.floor(rand(Math.floor(x / 3), 6) * 2), 'm', 1, c.h) }
    },
    alive(W, F, g) {
      const cloud = (x: number, y: number, w: number, s: number) => put(x, y, `<path fill="${g('#866286')}" d="M3 0h${w - 9}v1h-${w - 9}zM0 1h${w}v1h-${w}zM6 2h${w - 14}v1h-${w - 14}z"/>`, 'dz-cloud', s)
      const flag = (c: Pix) => { c.put(0, 0, 'Y', 7); c.put(1, 1, 'r', 5, 10); c.put(1, 1, 'R', 1, 10); c.put(3, 4, 'Y', 1, 4); c.put(2, 5, 'Y', 3); c.put(1, 11, 'r'); c.put(5, 11, 'r'); c.put(3, 11, 'R') }
      return cloud(20, 12, 26, 3) + cloud(W * 0.68, 13, 28, 14) + cloud(W * 0.3, 4, 20, 26) + sway(3, 9, 7, 14, g, flag, 0, true) +
        many(5, i => bit('dz-glint', 26 + rand(i, 91) * (W - 34), F - 4 - rand(i, 92) * 3, 1, 1, g('#ffb04a'), i * 0.8)) +
        many(W / 7, i => { const x = rand(i, 41) * W; return sway(x, F - 2, 1, 2, g, c => { c.put(0, i % 2, i % 3 ? '#1ebc73' : '#91db69', 1, 2) }, i * 0.31) }) +
        many(6, i => bit('dz-leaf', 20 + rand(i, 55) * W, 10, 2, 1, g(i % 2 ? '#c2452f' : '#733427'), i * 1.4, ''))
    },
  },
  {
    name: 'Night shore',
    draw(c, W, F) {
      c.put(0, 0, '#04030a', W, c.h)
      const sea = F - 15
      for (let y = 0; y < sea; y++) for (let x = 0; x < W; x++) { const n = rand((x + (y >> 2)) >> 3, y >> 2) * 0.4 + rand(x >> 1, (y >> 1) + 90) * 0.36 + rand(x, y + 200) * 0.24; if (n > 0.5) c.put(x, y, 'V'); if (n > 0.7) c.put(x, y, 'U') }
      const mx = Math.round(W * 0.56)
      c.disc(mx, 15, 9, (i, j) => (i * 0.7 + j > 5 ? '#7a8098' : rand((i + 40) >> 1, (j + 40) >> 1) > 0.66 ? '#a9b2c6' : '#dfe4ee'))
      // The sea, lying under the horizon, with the moon's road on it.
      c.put(0, sea, '#8fd3ff', W); c.put(0, sea + 1, '#2f4f9a', W, 15); c.put(0, sea + 4, '#26407f', W, 12); c.put(0, sea + 8, '#1d2f64', W, 8)
      for (let y = 1; y < 14; y++) for (let x = 0; x < W; x++) { const n = rand(x >> 2, y * 7); if (n > 0.86) c.put(x, sea + y, y < 5 ? '#4d9be6' : '#2f4f9a'); if (Math.abs(x - mx) < 3 + y * 0.7 && rand(x >> 1, y + 40) > 0.5) c.put(x, sea + y, y % 2 ? '#dfe4ee' : '#8fd3ff') }
      // An island with a lighthouse.
      const lx = Math.round(W * 0.86)
      for (let j = 0; j < 5; j++) c.put(lx - 8 - j * 2, sea - 3 + j, j === 0 ? '#6b3e75' : '#2b1a3a', 18 + j * 4)
      for (let j = 0; j < 12; j++) c.put(lx - 1, sea - 15 + j, j % 4 < 2 ? '#d3bfdc' : '#ae2334', 4); c.put(lx - 2, sea - 16, '#45293f', 6); c.put(lx - 1, sea - 19, '#ffee83', 4, 3); c.put(lx - 1, sea - 20, '#45293f', 4)
      // Solid ground: turf over dark earth and stones.
      for (let x = 0; x < W; x++) {
        c.put(x, F - 1, rand(x, 4) > 0.55 ? '#a884f3' : (c.get(x, F - 1) ?? '#1d2f64'))
        c.put(x, F, rand(x, 6) > 0.3 ? '#c9a8ff' : '#a884f3'); c.put(x, F + 1, '#905ea9'); c.put(x, F + 2, rand(x, 7) > 0.45 ? '#6b3e75' : '#905ea9')
        const t = 1 + Math.floor(rand(x >> 1, 8) * 2)
        c.put(x, F + 3, '#4a2b55', 1, c.h); c.put(x, F + 3, '#6b3e75', 1, t - 1); c.put(x, F + 7 + Math.floor(rand(x >> 2, 9) * 2), '#2f1b3a', 1, c.h)
      }
      for (let i = 0; i < W / 9; i++) { const x = Math.round(rand(i, 21) * W); const y = F + 4 + Math.round(rand(i, 22) * 3); c.put(x, y, '#7d5a8c', 3); c.put(x, y + 1, '#5b3a68', 3) }
    },
    alive(W, F, g) {
      const sea = F - 15
      const mx = Math.round(W * 0.56)
      const lx = Math.round(W * 0.86)
      return many(W / 6, i => bit('dz-twinkle', rand(i, 1) * W, 2 + rand(i, 2) * (sea - 8), 1, 1, g(i % 3 ? '#c7dcd0' : '#ffffff'), i * 0.37)) +
        [0.2, 0.42, 0.72].map((k, i) => put(W * k, 9 + i * 4, `<path fill="${g('#ffffff')}" d="M-1 0h3v1h-3zM0 -1h1v3h-1z"/>`, 'dz-twinkle', i * 0.5)).join('') +
        many(W / 7, i => bit('dz-glint', rand(i, 31) * W, sea + 2 + rand(i, 32) * 11, 3, 1, g('#8fd3ff'), i * 0.29)) + many(8, i => bit('dz-glint', mx - 6 + rand(i, 33) * 13, sea + 1 + i * 1.6, 3, 1, g('#ffffff'), i * 0.33)) +
        `<g fill="${g('#ffee83')}" fill-opacity="0.22"><path class="dz-fa dz-slow4" d="M${lx - 1} ${sea - 18}h-34v-3h20v1h14z"/><path class="dz-fb dz-slow4" d="M${lx + 3} ${sea - 18}h34v-3h-20v1h-14z"/></g>` + glow(lx + 1, sea - 18, 5, g('#ffee83')) +
        many(W / 6, i => sway(rand(i, 61) * W, F - 3 - (i % 3), 3, 4 + (i % 3), g, c => { c.put(0, 0, i % 2 ? '#a884f3' : '#905ea9', 1, 6); c.put(2, 2, i % 2 ? '#a884f3' : '#905ea9', 1, 4) }, i * 0.4)) +
        many(6, i => bit('dz-fly2', rand(i, 65) * W, F - 5 - rand(i, 66) * 9, 1, 1, g('#ffee83'), i * 1.3))
    },
  },
  {
    name: 'Alien planet',
    draw(c, W, F) {
      c.put(0, 0, '#04297a', W, c.h)
      const m = Math.round(W * 0.42)
      c.light(m, 22, Math.round(W * 0.5), [0, 60, 190], 0.35)
      c.disc(m, F - 5, 9, '#ffe27a'); c.light(m, F - 5, 19, [255, 200, 90], 0.35)
      // A ringed planet, and a small moon.
      const px = Math.round(W * 0.6)
      c.disc(px, 17, 6, (i, j) => (i + j > 4 ? '#1b3f9e' : j % 3 === 0 ? '#5f97e8' : '#3f78d8'))
      for (let i = -11; i <= 11; i++) { const y = 17 - Math.round(i * 0.28); if (Math.abs(i) > 5 || i * 0.28 < -0.2 || Math.abs(i) < 6) c.put(px + i, y + (Math.abs(i) < 6 ? 1 : 0), Math.abs(i) > 8 ? '#7fb4ff' : '#c3dcff') }
      c.disc(Math.round(W * 0.12), 17, 3, (i, j) => (i + j > 1 ? '#1b3f9e' : '#5f97e8'))
      // Far spires.
      for (let i = 0; i < W / 9; i++) { const x = Math.round(rand(i, 3) * W); const h = Math.abs(x - m) < 14 ? 0 : 5 + Math.round(rand(i, 4) * 9); for (let k = 0; k < h; k++) c.put(x - (k >> 2), F - h + k, '#0a1f63', 1 + (k >> 1)) }
      // The monolith, well behind the fight.
      const o = W - 13
      for (let y = 12; y < F; y++) { const w = y < 16 ? (y - 12) * 1.5 - 1 : 5; c.put(o - 5 - w, y, '#3a1f45', 12 + 2 * w); c.put(o - 5 - w, y, '#5b2f5a', 4); c.put(o + 4, y, '#1b0d24', 3 + w) }
      c.put(o - 2, F - 8, '#0c0410', 4, 8)
      terrain(c, W, (_, y) => y >= F, ['#d9b3ab', '#a86a8e', '#6a4080', '#3a2458', '#231439', '#170c28'], (_, d, x, y) => (d < 2 && rand(x >> 1, y + 3) > 0.66 ? (d ? '#6a4080' : '#a86a8e') : d === 2 && rand(x, y) > 0.6 ? '#3a2458' : d === 3 && rand(x, y) > 0.5 ? '#231439' : null))
      for (let i = 0; i < W / 17; i++) { const x = Math.round(rand(i, 13) * W); c.put(x, F + 4, '#170c28', 5, 2); c.put(x + 1, F + 6, '#a86a8e', 3) }
    },
    alive(W, F, g) {
      const o = W - 13
      const line = (x: number, y: number, w: number, h: number, i: number) => bit('dz-pulse', x, y, w, h, g('#ff4a4a'), i * 0.35)
      return glow(Math.round(W * 0.42), F - 6, 13, g('#ffd27a')) +
        ([[o - 3, 13, 1, 9], [o - 10, 22, 17, 1], [o - 7, 23, 1, 5], [o - 1, 23, 1, 7], [o - 3, 30, 3, 1], [o - 3, 31, 1, F - 31], [o + 4, 18, 1, F - 18], [o - 9, 15, 1, 7]] as const).map(([x, y, w, h], i) => line(x, y, w, h, i)).join('') +
        many(W / 11, i => bit('dz-twinkle', rand(i, 1) * W, 2 + rand(i, 2) * 20, 1, 1, g('#c3dcff'), i * 0.41)) +
        many(W / 11, i => bit('dz-rise dz-slow2', rand(i, 7) * W, F - 2, 1, 1, g(i % 2 ? '#7fffe0' : '#ff9cf0'), i * 0.83)) +
        many(4, i => sway(W * (0.08 + i * 0.27), F - 7, 5, 7, g, c => { c.put(2, 2, '#2f8f8a', 1, 5); c.put(1, 0, i % 2 ? '#ff9cf0' : '#7fffe0', 3, 2); c.put(0, 1, i % 2 ? '#d8468f' : '#2fc4b0', 5) }, i * 0.7))
    },
  },
  {
    name: 'Crimson works',
    draw(c, W, F) {
      c.put(0, 0, '#05070f', W, c.h)
      for (const [x, y, r] of [[W * 0.36, 7, 14], [W * 0.68, 4, 12]] as const) { const X = Math.round(x); c.disc(X, y, r + 6, '#070f1a'); c.disc(X, y, r + 2, '#0d1c2e'); c.disc(X, y, r, '#4b78c4'); c.disc(X, y, r - 2, '#1a2fae'); c.disc(X - 1, y, 3, '#86a8c6') }
      // Towers behind the works, dim, so that the fight stands clear of them.
      const pillar = (x: number, w: number, top: number) => { for (let y = top; y < F; y++) for (let i = 0; i < w; i++) { const s = (x + i + y) % 8; c.put(x + i, y, i === 0 ? '#6a3038' : i === w - 1 ? '#16090f' : s < 2 ? '#16090f' : i < 3 ? '#4a2029' : '#2f141c') } c.put(x - 1, top, '#6a3038', w + 2, 2); c.put(x - 1, top + 2, '#16090f', w + 2) }
      for (const p of spread(W, 46, 44)) pillar(p - 5, 10, 0)
      pillar(Math.round(W * 0.43), 7, F - 20); pillar(Math.round(W * 0.55), 7, F - 15)
      // A pipe that joins them.
      c.put(0, F - 13, '#2f141c', W, 4); c.put(0, F - 13, '#6a3038', W); c.put(0, F - 10, '#16090f', W)
      for (let x = 7; x < W; x += 15) c.put(x, F - 14, '#6a3038', 2, 6)
      terrain(c, W, (_, y) => y >= F, ['#ffe6d6', '#f2946c', '#c1554c', '#7a2f3a', '#2a1118', '#1a0a10', '#210d14'], (_, d, x, y) => (d < 4 && (x + y) % 8 === 0 ? '#2a1118' : d < 2 && (x + y) % 8 === 1 ? '#ffe6d6' : d > 4 && rand(x >> 1, y) > 0.7 ? '#3a1820' : null))
      c.put(0, F + 5, '#7a2412', W, 3); c.put(0, F + 5, '#fb6b1d', W, 2)
      c.light(W / 2, F, Math.round(W * 0.32), [220, 70, 40], 0.28)
    },
    alive(W, F, g) {
      // Turned a sixteenth at a time, drawn anew for each, so every tooth stays square.
      const gear = (x: number, y: number, r: number, way: number) => [0, 1, 2, 3].map(k => put(x, y, `<g class="dz-q${way > 0 ? k : 3 - k}">${drawn(r * 2 + 5, r * 2 + 5, g, c => { const m = r + 2; for (let i = 0; i < 8; i++) { const t = ((i + k / 4) * Math.PI) / 4; c.put(m - 0.5 + Math.cos(t) * (r + 1), m - 0.5 + Math.sin(t) * (r + 1), '#7a3a42', 2, 2) } c.disc(m, m, r, (i, j) => (i * i + j * j < 3 ? '#16090f' : i * i + j * j > (r - 1) ** 2 ? '#7a3a42' : '#4a2029')) })}</g>`)).join('')
      return gear(W * 0.47, F - 29, 5, 1) + gear(W * 0.47 + 11, F - 24, 4, -1) + gear(W * 0.2, F - 25, 4, 1) +
        many(W / 5, i => bit('dz-glint', rand(i, 71) * W, F + 5 + (i % 2), 3, 1, g(i % 3 ? '#fbb954' : '#ffee83'), i * 0.23)) +
        many(W / 9, i => bit('dz-rise', rand(i, 7) * W, F - 1, 1, 1, g(i % 2 ? '#ffb27a' : '#fb6b1d'), i * 0.47)) +
        many(3, i => bit('dz-fall', W * (0.3 + i * 0.22), F - 9, 1, 2, g('#fbb954'), i * 0.8, `${go('fall', 9)};animation-duration:1.9s`)) +
        many(4, i => bit('dz-steam', W * 0.56 + (i % 2) * 3, F - 16, 3, 2, g('#6a4a55'), i * 0.6)) +
        many(3, i => bit('dz-spark', W * 0.47 + 10, F - 20, 1, 1, g('#ffee83'), i * 0.21, `;--x:${-4 + i * 4}px`))
    },
  },
  {
    name: 'Asteroid field',
    draw(c, W, F) {
      c.put(0, 0, '#050209', W, c.h)
      for (let y = 0; y < F; y++) for (let x = 0; x < W; x++) { const q = Math.abs(y - (F * 0.75 - x * 0.22)); const n = rand((x + y) >> 2, y >> 1) * 0.6 + rand(x, y) * 0.4; if (q < 9 && n > 0.62 + q * 0.03) c.put(x, y, q < 4 ? '#3a1a5c' : '#1f0f38') }
      for (let i = 0; i < W / 2; i++) c.put(rand(i, 1) * W, rand(i, 2) * F, rand(i, 3) > 0.8 ? 'y' : rand(i, 3) > 0.5 ? 'p' : 'v')
      for (let x = 0; x < W; x++) {
        const isUp = rand(Math.floor(x / 5), 4) > 0.6
        c.put(x, F, isUp ? '#ff7ab8' : '#e0468c'); c.put(x, F + 1, rand(x >> 1, 5) > 0.4 ? '#8a2560' : '#b8266e'); c.put(x, F + 2, '#5a1b46', 1, 2)
        for (let y = F + 3; y < c.h; y++) c.put(x, y, rand(x >> 1, y >> 1) > 0.75 ? '#4a183b' : rand(x >> 2, y) > 0.8 ? '#6b1f4c' : '#28101f')
      }
      for (let i = 0; i < W / 30; i++) { const x = Math.round(rand(i, 15) * W); c.put(x, F + 3, '#140810', 9, 2); c.put(x + 1, F + 5, '#b8266e', 7) }
    },
    alive(W, F, g) {
      const rock = (r: number, seed: number) => drawn(r * 2 + 1, r * 2 + 1, g, c => c.disc(r, r, r, (i, j) => { const n = rand((i + 60) >> 1, ((j + 60) >> 1) + seed); return i + j < -r * 0.7 ? '#b8266e' : Math.abs(i * i + j * j - r * r) < r * 1.2 && n > 0.3 ? '#6b1f4c' : n > 0.8 ? '#b8266e' : n > 0.4 ? '#3d1532' : '#28101f' }))
      return ([[0.1, 11, 6, 0], [0.47, 17, 5, 3], [0.62, 9, 3, 7], [0.92, 14, 6, 5], [0.34, 24, 2, 2]] as const).map(([k, y, r, s], i) => put(W * k - r, y, rock(r, i * 9), i % 2 ? 'dz-float2' : 'dz-float3', s)).join('') +
        many(W / 9, i => { const s = 1 + (i % 3); return bit(i % 2 ? 'dz-float2' : 'dz-float3', rand(i, 11) * W, 8 + rand(i, 12) * (F - 14), s, s, g(['#7b48e8', '#2c1470', '#ff9cf0', '#ff1a8c'][i % 4]!), i * 0.7) }) +
        many(W / 6, i => bit('dz-twinkle', rand(i, 21) * W, rand(i, 22) * F, 1, 1, g('#ffffff'), i * 0.31)) +
        many(3, i => bit('dz-comet', W * (0.3 + i * 0.35), 4 + i * 3, 5, 1, g('#ffd9f4'), i * 3.1)) +
        many(4, i => put(W * (0.06 + i * 0.29), F - 6, drawn(5, 6, g, c => { c.put(2, 0, '#ffd9f4', 1, 6); c.put(1, 2, '#ff7ab8', 1, 4); c.put(3, 1, '#b8266e', 1, 5); c.put(0, 4, '#ff7ab8', 1, 2); c.put(4, 4, '#8a2560', 1, 2) }), 'dz-pulse', i * 0.6))
    },
  },
]

export const areaOf = (floor: number) => AREAS[Math.floor(((floor - 1) % 100) / 10)] ?? AREAS[0]!
export const depthOf = (floor: number) => Math.floor((floor - 1) / 100)

// What the air is full of on a return, to go with what the monsters are called.
const WEATHER: readonly [cls: string, colors: readonly string[], w: number, h: number][] = [
  ['', [], 0, 0],
  ['dz-snow', ['#9a93a5', '#6d6678'], 1, 1], ['dz-twinkle', ['#ffe27a', '#fff6c8'], 1, 1], ['dz-rise dz-slow2', ['#a8ff6a', '#5fd04a'], 1, 1], ['dz-twinkle', ['#e0b8ff', '#9fd0ff'], 1, 1],
  ['dz-snow', ['#ffffff', '#cdeeff'], 1, 1], ['dz-rain', ['#c2233f', '#8a1a30'], 1, 3], ['dz-fly2', ['#c8fff2', '#8fd8d0'], 1, 2], ['dz-sand', ['#c9ab7a', '#8f744c'], 2, 1], ['dz-rise dz-slow2', ['#5f8fff', '#2f4fc0'], 1, 1],
]
export function weather(depth: number, W: number, F: number): string {
  const [cls, colors, w, h] = WEATHER[depth === 0 ? 0 : ((depth - 1) % (WEATHER.length - 1)) + 1]!
  if (cls === '') return ''
  return many(W / 5, i => bit(cls, rand(i, 301) * W, cls === 'dz-snow' || cls === 'dz-rain' ? -4 : 4 + rand(i, 302) * (F - 6), w, h, colors[i % colors.length]!, i * 0.77, cls === 'dz-snow' || cls === 'dz-rain' ? go('fall', F + 4) : cls === 'dz-sand' ? go('go', W) : ''))
}

export function backdrop(floor: number, W: number, H: number, F: number): { still: string; alive: string } {
  const a = areaOf(floor)
  const depth = depthOf(floor)
  const g = areaGrade(depth, a.isDay)
  return {
    still: once(`still ${a.name} ${depth % 10} ${W} ${H} ${F}`, () => { const c = new Pix(W, H); a.draw(c, W, F); c.recede(0, F, a.isDay ? 0.66 : 0.68); return c.svg(g) }),
    alive: once(`alive ${a.name} ${depth} ${W} ${F}`, () => a.alive(W, F, far(g))),
  }
}
