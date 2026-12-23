// Where Delve's story is played: SPOILERS from here on. One shot of a scene as
// one picture: a set, who stands on it, the light, and the camera. All of it in
// the dungeon's own pixels, moving on its beat of a fifth of a second.
import { backdrop } from './areas'
import { heroArms, heroFigure, heroLook, blade, fists, shotgun } from './cast'
import { Pix, clamp, figure, once, plain, rand, toHex, toHsl } from './ink'
import type { Figure, Grade } from './ink'
import { BEAT_MS, cssFor, foeSprite, tierOf, words } from './pixels'
import type { Levels } from './pixels'
import { guideOne, keeperOne, lostOne, rivalOne } from './players'
import { PEOPLE } from './tale'
import type { Actor, Effect, Place, Shot } from './tale'

export const ROWS = 84
const FLOOR = 66
const BAR = 6

// ---------- small tools ----------

const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${w}" height="${h}" fill="${fill}"${more === '' ? '' : ` ${more}`}/>`
const spot = (cls: string, x: number, y: number, w: number, h: number, fill: string, delay = 0, style = '') => rect(x, y, w, h, fill, `class="${cls}" style="animation-delay:calc(var(--t) - ${(Math.round(delay * 5) / 5).toFixed(1)}s)${style}"`)
const at = (x: number, y: number, art: string, cls = '') => `<g transform="translate(${Math.round(x)} ${Math.round(y)})">${cls === '' ? art : `<g class="${cls}">${art}</g>`}</g>`
const times = (n: number, make: (i: number) => string) => Array.from({ length: n }, (_, i) => make(i)).join('')
const hsl = (h: number, s: number, l: number) => toHex([((h % 360) + 360) % 360, s, l])
// Everything as one flat shadow, with its lightest parts a shade up.
const shadowed: Grade = hex => (toHsl(hex)[2] > 0.6 ? '#2a1f3a' : '#120b1c')

type Set = { still: (c: Pix, W: number) => void; alive?: (W: number, hue: number) => string }
// The eye that watches has the color of the eye you own.
const EYES = [262, 42, 150, 215, 352, 300]

// A sky of hard bands from one color to the next.
const bands = (c: Pix, W: number, y0: number, y1: number, colors: readonly string[]) => {
  const n = colors.length
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
    const q = ((y - y0) / (y1 - y0)) * n
    const k = Math.min(n - 1, Math.floor(q + ((x + y) % 2 ? 0.16 : -0.16)))
    c.put(x, y, colors[Math.max(0, k)]!)
  }
}
const stones = (c: Pix, W: number, line: string, faces: readonly string[]) => {
  for (let y = FLOOR; y < ROWS; y++) for (let x = 0; x < W; x++) {
    const r = Math.floor((y - FLOOR) / 5)
    const X = x + (r % 2) * 7
    c.put(x, y, y === FLOOR ? faces[2]! : (y - FLOOR) % 5 === 4 || X % 14 === 0 ? line : rand(Math.floor(X / 14), r) > 0.5 ? faces[1]! : faces[0]!)
  }
}
const wall = (c: Pix, W: number, line: string, faces: readonly string[]) => {
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) {
    const r = Math.floor(y / 6)
    const X = x + (r % 2) * 6
    c.put(x, y, y % 6 === 5 || X % 12 === 0 ? line : rand(Math.floor(X / 12), r) > 0.62 ? faces[1]! : faces[0]!)
  }
}
const arch = (c: Pix, mid: number, w: number, h: number, color: string, y1 = FLOOR) => {
  for (let j = 0; j < h; j++) { const q = j < w / 2 ? Math.sqrt(Math.max(0, 1 - ((w / 2 - j) / (w / 2)) ** 2)) : 1; const k = Math.round(w * q); c.put(mid - k / 2, y1 - h + j, color, k) }
}
const flames = (x: number, y: number, k = 1) => {
  const f = (rows: readonly string[]) => { const c = new Pix(9, 9); c.spr(rows, 0, 0); return c.svg() }
  const a = once('stage flame a', () => f(['....o....', '...oo....', '...oYo...', '..oYYoo..', '.ooYyYo..', '.oYyyYoo.', 'OoYyyyYoO', '.OoYyYoO.']))
  const b = once('stage flame b', () => f(['.....o...', '....oo...', '..ooYo...', '..oYYoo..', '..oYyYoo.', '.ooYyyYo.', 'OoYyyyYoO', '.OoYyYoO.']))
  return at(x, y, `<g transform="scale(${k})"><g class="dz-fa">${a}</g><g class="dz-fb">${b}</g></g>`)
}
const halo = (x: number, y: number, r: number, color: string, o = 0.08) => {
  const ring = (q: number) => Array.from({ length: q * 2 + 1 }, (_, i) => { const w = Math.round(Math.sqrt(q * q - (i - q) ** 2)); return w > 0 ? `M${x - w} ${y + i - q}h${2 * w + 1}v1h-${2 * w + 1}z` : '' }).join('')
  return `<g class="dz-light" fill="${color}" fill-opacity="${o}"><path d="${ring(r)}"/><path d="${ring(Math.round(r * 0.62))}"/><path d="${ring(Math.round(r * 0.34))}"/></g>`
}

// ---------- the sets ----------

const SETS: Record<Exclude<Place, 'room'>, Set> = {
  dark: {
    still: (c, W) => {
      c.put(0, 0, '#08050d', W, ROWS)
      const m = W / 2
      for (let y = 0; y < FLOOR; y++) { const w = 5 + y * 0.52; c.put(m - w, y, '#0f0a17', w * 2); c.put(m - w * 0.62, y, '#17101f', w * 1.24) }
      for (let j = 0; j < 7; j++) { const w = Math.round(Math.sqrt(1 - ((j - 3) / 4) ** 2) * 44); c.put(m - w, FLOOR - 1 + j, '#1b1326', w * 2); c.put(m - w * 0.7, FLOOR - 1 + j, '#241a31', w * 1.4) }
    },
    alive: W => times(6, i => spot('dz-dust', W / 2 - 24 + rand(i, 5) * 48, 24 + rand(i, 6) * 36, 1, 1, '#6e5f88', i * 1.3)),
  },
  title: {
    still: (c, W) => { bands(c, W, 0, ROWS, ['#06040a', '#0a0612', '#100a1c', '#160e26', '#100a1c', '#0a0612', '#06040a']) },
    alive: W => times(16, i => spot('dz-twinkle', rand(i, 11) * W, 8 + rand(i, 12) * 66, 1, 1, i % 3 ? '#8f82b8' : '#fff6c8', i * 0.6)),
  },
  door: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      wall(c, W, '#0d0914', ['#171021', '#1c1428'])
      stones(c, W, '#0a0710', ['#1a1326', '#21182f', '#3a2c50'])
      // An enormous wall, with great carved ribs, and a very small door.
      for (let k = 0; k < 5; k++) for (let y = 0; y < FLOOR; y++) for (const s of [-1, 1]) { const x = m + s * (15 + k * 15 + Math.round(Math.sin(y / 11 + k) * 2)); c.put(x, y, '#2a1f3c', 3); c.put(x, y, '#3a2c50') }
      arch(c, m, 22, 31, '#2f2342'); arch(c, m, 18, 28, '#0a0612'); arch(c, m, 12, 24, '#f0c878'); arch(c, m, 8, 22, '#fff2c4')
      for (let j = 0; j < 14; j++) c.put(m - 6 - j * 1.6, FLOOR + 1 + j, j < 5 ? '#c99a56' : j < 9 ? '#7a5a48' : '#43304a', 12 + j * 3.2)
    },
    alive: W => halo(Math.round(W / 2), FLOOR - 12, 26, '#ffd98a', 0.07) + times(5, i => spot('dz-dust', W / 2 - 8 + rand(i, 3) * 16, FLOOR - 4 - rand(i, 4) * 14, 1, 1, '#ffe9b0', i)),
  },
  throne: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      wall(c, W, '#0f0a18', ['#1a1228', '#1f1630'])
      stones(c, W, '#120c1c', ['#241a34', '#2c203f', '#4a3862'])
      for (const x of [m - 56, m - 34, m + 28, m + 50]) { c.put(x, 0, '#2b2040', 7, FLOOR); c.put(x, 0, '#3d2e58', 2, FLOOR); c.put(x - 1, FLOOR - 4, '#3d2e58', 9, 4); c.put(x - 1, 8, '#3d2e58', 9, 3) }
      for (const x of [m - 46, m + 40]) { c.put(x, 6, '#5a1630', 8, 34); c.put(x, 6, '#7c2040', 2, 34); for (let i = 0; i < 4; i++) c.put(x + i, 40 + i, '#5a1630', 8 - i * 2); c.put(x + 3, 16, '#c8923a', 2, 8); c.put(x + 2, 18, '#c8923a', 4, 2) }
      for (let j = 0; j < 4; j++) c.put(m - 22 + j * 3, FLOOR - 1 - j * 2, j % 2 ? '#3a2c52' : '#4a3862', 44 - j * 6, 2)
      c.put(m - 11, FLOOR - 42, '#5b3f2a', 22, 35); c.put(m - 9, FLOOR - 40, '#7c2040', 18, 26); c.put(m - 9, FLOOR - 40, '#982c50', 5, 26)
      c.put(m - 13, FLOOR - 45, '#c8923a', 5, 8); c.put(m + 8, FLOOR - 45, '#c8923a', 5, 8); c.put(m - 4, FLOOR - 47, '#c8923a', 8, 4); c.put(m - 1, FLOOR - 50, '#ffe08a', 2, 4)
      c.put(m - 14, FLOOR - 19, '#7a5636', 6, 4); c.put(m + 8, FLOOR - 19, '#7a5636', 6, 4)
    },
    alive: W => [W / 2 - 64, W / 2 + 58].map(x => flames(x, 26) + halo(Math.round(x + 4), 30, 16, '#ff9a4a')).join(''),
  },
  campfire: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      bands(c, W, 0, FLOOR, ['#0a0710', '#0c0813', '#100a18', '#160d1c', '#1f1220', '#2b1822'])
      for (let i = 0; i < 26; i++) { const x = (i / 25) * W; const h = 12 + rand(i, 40) * 24; c.put(x - 5, 0, '#0b0711', 10, h); c.put(x - 2, h, '#0b0711', 4, 3 + rand(i, 41) * 6) }
      stones(c, W, '#130c16', ['#251722', '#2d1c28', '#5a3530'])
      c.light(m, FLOOR, 52, [255, 150, 60], 0.85)
      for (const [i, j, w] of [[-9, 1, 18], [-7, 0, 14]] as const) c.put(m + i, FLOOR - 1 + j, j ? '#4a2a22' : '#8a5030', w)
      for (const x of [m - 34, m + 24]) { c.put(x, FLOOR - 3, '#3a2430', 12, 3); c.put(x + 1, FLOOR - 4, '#5a3a3e', 10) }
    },
    alive: W => halo(Math.round(W / 2), FLOOR - 6, 34, '#ff9a3c', 0.05) + flames(Math.round(W / 2) - 9, FLOOR - 17, 2),
  },
  mirror: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      wall(c, W, '#0d0b18', ['#151326', '#1a182e'])
      stones(c, W, '#0d0b18', ['#1e1b33', '#25223e', '#4a4872'])
      // Frames within frames, each with less in it.
      for (let k = 0; k < 6; k++) { const w = 74 - k * 13; const h = 58 - k * 9; const y = 5 + k * 5; c.put(m - w / 2, y, k % 2 ? '#8b7a4a' : '#c8b06a', w, h); c.put(m - w / 2 + 2, y + 2, ['#2a3a5c', '#26345a', '#222e52', '#1d2848', '#18213c', '#dff4ff'][k]!, w - 4, h - 4) }
      for (let i = 0; i < 12; i++) c.put(m - 32 + i, 18 + i * 2, '#5a76a8', 2, 1)
    },
    alive: W => times(5, i => spot('dz-twinkle', W / 2 - 30 + rand(i, 8) * 60, 12 + rand(i, 9) * 40, 1, 1, '#e8f6ff', i * 0.6)),
  },
  stairs: {
    still: (c, W) => {
      wall(c, W, '#0e0a16', ['#181122', '#1d152a'])
      // Down from the left, step after step, to a floor that ends in nothing.
      for (let i = 0; i * 7 < W * 0.42; i++) {
        const x = W * 0.42 - i * 7
        const l = 0.13 + i * 0.008
        c.put(x - 7, FLOOR - 4 - i * 4, hsl(268, 0.26, l), 8, 4 + i * 4); c.put(x - 7, FLOOR - 4 - i * 4, hsl(268, 0.28, l + 0.12), 8); c.put(x, FLOOR - 3 - i * 4, hsl(268, 0.3, l * 0.55), 1, 3)
      }
      stones(c, W, '#0e0a16', ['#1c1428', '#231932', '#463560'])
      const x0 = W * 0.86
      for (let y = 0; y < ROWS; y++) for (let x = Math.floor(W * 0.6); x < W; x++) if ((x - W * 0.6) / (x0 - W * 0.6) + ((x + y) % 2 ? 0.1 : -0.1) > 0.75) c.put(x, y, '#07040c')
      for (const x of [Math.round(W * 0.5), Math.round(W * 0.5) + 26]) { c.put(x, 30, '#5b3f2a', 2, 9); c.put(x - 1, 29, '#8b7a8a', 4) }
    },
    alive: W => [Math.round(W * 0.5), Math.round(W * 0.5) + 26].map(x => flames(x - 3, 20) + halo(x + 1, 26, 15, '#ff9a4a')).join(''),
  },
  sky: {
    still: (c, W) => {
      bands(c, W, 0, ROWS, ['#0b0a24', '#13123a', '#201a52', '#38246a', '#5c2f7c', '#8b3f82', '#c05a7c', '#e88a70', '#ffc27a'])
      for (let i = 0; i < 60; i++) c.put(rand(i, 71) * W, rand(i, 72) * 40, i % 4 ? '#8f8ad0' : '#ffffff')
      const m = W * 0.66
      c.disc(Math.round(m), 34, 15, (i, j) => (i * 0.5 + j < -3 ? '#fff6dc' : i * 0.5 + j < 6 ? '#ffe2b0' : '#f0b890'))
      for (let x = 0; x < W; x++) { const a = 70 - Math.abs(Math.sin(x / 17) * 9 + Math.sin(x / 7) * 3); c.put(x, a, '#3a1f4c', 1, ROWS); const b = 77 - Math.abs(Math.sin(x / 11 + 2) * 6); c.put(x, b, '#1c0f2c', 1, ROWS) }
      c.put(0, FLOOR, '#1c0f2c', W * 0.75, ROWS - FLOOR); c.put(0, FLOOR, '#6a3a5c', W * 0.75)
    },
    alive: W => times(3, i => at(W * (0.1 + i * 0.3), 14 + i * 9, rect(0, 0, 18, 1, '#f0a090') + rect(3, -1, 10, 1, '#f0a090') + rect(5, 1, 16, 1, '#c07090'), 'dz-cloud')) + times(6, i => spot('dz-twinkle', rand(i, 73) * W, rand(i, 74) * 30, 1, 1, '#ffffff', i * 0.4)),
  },
  heart: {
    still: (c, W) => {
      const m = Math.round(W * 0.58)
      bands(c, W, 0, ROWS, ['#12040c', '#1c0612', '#280818', '#1c0612', '#12040c'])
      for (let i = 0; i < 26; i++) {
        // Roots or veins, all of them on their way to the one thing.
        let x = rand(i, 80) * W; let y = i % 2 ? 0 : ROWS - 1
        const n = 60
        for (let k = 0; k < n; k++) { const q = k / n; c.put(x, y, q > 0.7 ? '#7c1a34' : '#430f22', q > 0.6 ? 2 : 1, 2); x += (m - x) / (n - k + 6) + Math.sin(k / 5 + i) * 0.7; y += (34 - y) / (n - k + 6) }
      }
      c.ball(m, 34, 20, 21, ['#ff7a6a', '#d42f48', '#8c1834', '#520c22'])
      c.ball(m - 9, 23, 10, 9, ['#ffa08a', '#e84a54', '#a81f3c', '#6a1028'])
      c.ball(m + 11, 24, 9, 8, ['#ff8a78', '#dc3c4c', '#981a38', '#5c0e26'])
      for (let i = 0; i < 9; i++) { const a = i * 0.7; let x = m; let y = 20; for (let k = 0; k < 15; k++) { x += Math.cos(a) * 1.4; y += 1.3; if ((x - m) ** 2 / 380 + (y - 34) ** 2 / 420 < 1) c.put(x, y, '#5e0e28') } }
      stones(c, W, '#17060e', ['#2a0c18', '#33101e', '#6a2038'])
    },
    alive: W => { const m = Math.round(W * 0.58); return halo(m, 34, 38, '#ff4a5a', 0.06) + at(m - 9, 24, rect(0, 0, 4, 3, '#ffd0c0') + rect(1, 3, 2, 2, '#ffd0c0'), 'dz-pulse') + times(7, i => spot('dz-rise', m - 30 + rand(i, 83) * 60, 58, 1, 1, '#ff8a7a', i * 0.6)) },
  },
  graves: {
    still: (c, W) => {
      bands(c, W, 0, FLOOR, ['#0c1020', '#101628', '#161e34', '#1e2a42', '#2a3a50'])
      const m = Math.round(W * 0.8)
      c.disc(m, 17, 9, (i, j) => (i + j < 3 ? '#e6ecd8' : '#b8c4b8'))
      for (let x = 0; x < W; x++) c.put(x, FLOOR - 7 - Math.abs(Math.sin(x / 13) * 5), '#141c2c', 1, 20)
      for (let i = 0; i < Math.ceil(W / 15); i++) {
        const x = 5 + i * 15 + rand(i, 90) * 4; const h = 11 + Math.round(rand(i, 91) * 6); const near = i % 2
        const [a, b, d] = near ? ['#5e6c80', '#465264', '#2f3848'] : ['#3a4658', '#2d3746', '#1f2734']
        const y = FLOOR - h + (near ? 1 : -3)
        if (rand(i, 92) > 0.7) { c.put(x + 3, y - 2, b, 3, h + 2); c.put(x, y + 2, b, 9, 3); c.put(x, y + 2, a, 9) } else { c.put(x, y + 2, b, 9, h - 2); c.put(x + 1, y, b, 7, 2); c.put(x, y + 2, a, 2, h - 2); c.put(x + 1, y, a, 6); c.put(x + 3, y + 5, d, 4); c.put(x + 3, y + 7, d, 3) }
      }
      for (let y = FLOOR; y < ROWS; y++) for (let x = 0; x < W; x++) c.put(x, y, y === FLOOR ? '#5f7a70' : rand(x >> 1, y) > 0.8 ? '#2a3a3a' : '#1e2a2e')
      for (let i = 0; i < W / 4; i++) c.put(rand(i, 93) * W, FLOOR - 1, '#5f7a70', 1, 1)
    },
    alive: W => times(4, i => at(W * (i * 0.28), FLOOR - 4 + (i % 2) * 3, `<g opacity="0.16">${rect(0, 0, 34, 2, '#cfe0e0')}${rect(6, -1, 20, 1, '#cfe0e0')}</g>`, 'dz-cloud')),
  },
  library: {
    still: (c, W) => {
      const books = ['#7a2f3a', '#2f5a5a', '#8a6a34', '#3f3f78', '#5a3a62', '#4a6a3a', '#94623a']
      c.put(0, 0, '#120c14', W, FLOOR)
      const m = Math.round(W / 2)
      for (let s = 0; s < 6; s++) {
        const y = 10 + s * 10
        for (let x = 0; x < W;) { const w = 1 + Math.floor(rand(x, s + 100) * 3); const h = 5 + Math.floor(rand(x, s + 110) * 4); const gap = Math.abs(x - m) < 13 && s > 1; const col = toHsl(books[Math.floor(rand(x, s + 120) * books.length)]!); if (!gap && rand(x, s + 130) > 0.07) { c.put(x, y - h, toHex([col[0], col[1] * 0.7, col[2] * 0.62]), w, h); c.put(x, y - h, toHex([col[0], col[1] * 0.7, col[2] * 0.9]), 1, h) } x += w + (rand(x, s + 140) > 0.9 ? 1 : 0) }
        c.put(0, y, '#3f2a22', W, 1); c.put(0, y + 1, '#2a1a18', W)
      }
      for (let x = 14; x < W; x += 34) { c.put(x, 0, '#33211c', 3, FLOOR); c.put(x, 0, '#4a3026', 1, FLOOR) }
      arch(c, m, 26, 44, '#3f2a22'); arch(c, m, 22, 42, '#0c0810')
      c.put(m - 12, FLOOR - 9, '#6a4630', 24, 2); c.put(m - 10, FLOOR - 7, '#4a3026', 2, 7); c.put(m + 8, FLOOR - 7, '#4a3026', 2, 7); c.put(m - 7, FLOOR - 11, '#ead8a8', 7, 2); c.put(m, FLOOR - 11, '#fff2cc', 7, 2)
      stones(c, W, '#120c14', ['#2a1c20', '#332326', '#5a3f38'])
    },
    alive: W => { const x = Math.round(W / 2) + 9; return halo(x, FLOOR - 16, 19, '#ffc86a', 0.07) + rect(x, FLOOR - 13, 1, 4, '#fff2cc') + spot('dz-fa', x, FLOOR - 15, 1, 2, '#ffee83') + spot('dz-fb', x, FLOOR - 16, 1, 3, '#fbb954') + times(4, i => spot('dz-dust', x - 24 + rand(i, 7) * 40, FLOOR - 12 - rand(i, 8) * 18, 1, 1, '#d8b880', i * 1.7)) },
  },
  bridge: {
    still: (c, W) => {
      bands(c, W, 0, ROWS, ['#1a1430', '#161230', '#120f2a', '#0e0c22', '#0a0818', '#06050f'])
      for (const [x, w] of [[0, 17], [W - 20, 20], [W * 0.38, 7], [W * 0.6, 9]] as const) { const isNear = w > 12; for (let y = isNear ? 22 : 0; y < ROWS; y++) { const k = Math.round(Math.sin(y / 5 + x) * 1.5); c.put(x + k, y, isNear ? '#2c2444' : '#1b1736', w); c.put(x + k, y, isNear ? '#40365e' : '#241f44', 2) } }
      for (let x = 10; x < W - 10; x++) { const q = (x - W / 2) / (W / 2); const y = FLOOR + 1 - Math.round((q * q) * 3); c.put(x, y, x % 6 === 5 ? '#2a1a18' : '#8a5a3a', 1, 2); c.put(x, y + 2, '#4a2e24'); const r = Math.round(y - 13 - q * q * 5); c.put(x, r, '#7a5a44'); if (x % 12 === 0) c.put(x, r, '#5a4034', 1, y - r) }
    },
    alive: W => times(9, i => spot('dz-rise dz-slow2', 14 + rand(i, 50) * (W - 28), ROWS - 4, 1, 1, i % 2 ? '#7a6ac8' : '#4a5ab0', i * 0.8)),
  },
  eye: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      c.put(0, 0, '#07040c', W, ROWS)
      for (let k = 0; k < 7; k++) { const rx = 74 - k * 4; const ry = 40 - k * 3; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * (1 - (Math.abs(j) / ry) ** 1.7)); c.put(m - w, 42 + j, ['#0d0816', '#150c22', '#1f1230', '#2c1a40', '#3d2454', '#c9bcd6', '#efe6f2'][k]!, w * 2) } }
      for (let i = 0; i < 16; i++) { let x = m + (i % 2 ? 46 : -46) - (i % 2 ? 1 : -1) * rand(i, 60) * 6; let y = 42 + (i / 16 - 0.5) * 16; for (let k = 0; k < 14; k++) { c.put(x, y, '#c25a72'); x += i % 2 ? -1 : 1; y += Math.round((rand(i, k + 61) - 0.5) * 2) * 0.5 } }
      for (let j = -40; j <= 40; j++) for (let i = -40; i <= 40; i++) if (i * i + j * j > 4000) c.put(m + i, 42 + j, '#07040c')
    },
    alive: (W, h) => {
      const m = Math.round(W / 2)
      const iris = once(`iris ${h}`, () => {
        const c = new Pix(45, 45, 22, 22)
        c.disc(0, 0, 21, (i, j) => { const r = Math.hypot(i, j); const a = Math.atan2(j, i); return r > 19 ? hsl(h, 0.6, 0.14) : r < 8 ? '#07040c' : hsl(h + (r < 12 ? 40 : 0), 0.7, 0.24 + (rand(Math.floor(a * 9) + 40, r > 14 ? 1 : 2) * 0.24)) })
        c.disc(-7, -8, 3, '#ffffff'); c.disc(6, 7, 1, '#ffffff')
        return c.svg()
      })
      const lid = (y: number, k: number) => rect(0, y, W, k, '#150c22')
      return at(m, 42, iris, 's-look') + `<g class="s-blink">${lid(0, 44)}${lid(42, 44)}${rect(m - 44, 42, 88, 1, '#4a2e62')}</g>`
    },
  },
  crowd: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      c.put(0, 0, '#1a0a12', W, ROWS)
      for (let x = 0; x < W; x++) { const q = Math.abs(x - m) / m; const h = q > 0.66 ? FLOOR : 10 + Math.round(q * q * 26 + Math.abs(Math.sin(x / 6)) * 3); const f = (Math.sin(x / 2.3) + 1) / 2; c.put(x, 0, hsl(348, 0.62, 0.17 + f * 0.16), 1, h) }
      c.put(m * 0.34, FLOOR - 1, '#c8923a', m * 1.32)
      for (let y = FLOOR; y < ROWS; y++) for (let x = 0; x < W; x++) c.put(x, y, y === FLOOR ? '#e0a860' : (x + (y - FLOOR) * (x > m ? 1 : -1)) % 11 === 0 ? '#4a2a1e' : '#7a4a30')
      for (let i = 0; i < 5; i++) c.put(m - 40 + i * 20, FLOOR + 5, '#c89a70', 4, 1)
      // The first row, from behind.
      for (let i = 0; i < Math.ceil(W / 9); i++) { const x = i * 9 + (rand(i, 66) * 3); const y = ROWS - 8 - Math.round(rand(i, 67) * 3); c.disc(Math.round(x), y, 3, '#0a050a'); c.put(x - 5, y + 3, '#0a050a', 11, 9); if (i % 4 === 0) { c.put(x - 3, y - 5, '#0a050a', 1, 3); c.put(x + 3, y - 5, '#0a050a', 1, 3) } }
    },
    alive: W => [0.3, 0.7].map((q, i) => { const x = Math.round(W * q); return `<path class="dz-light" fill="#fff0c0" fill-opacity="0.08" d="M${x - 3} 0h6L${x + (i ? -8 : 26)} ${FLOOR}h-18z"/>` }).join(''),
  },
  well: {
    still: (c, W) => {
      const m = Math.round(W * 0.6)
      wall(c, W, '#0a0f18', ['#121a28', '#172132'])
      stones(c, W, '#0a0f18', ['#1b2638', '#212e44', '#3f5a78'])
      for (let j = 0; j < 17; j++) { const w = Math.round(Math.sqrt(1 - (j / 17) ** 2) * 36); c.put(m - w, j, j > 12 ? '#2f6a9a' : j > 7 ? '#24507e' : '#1a3a62', w * 2) }
      for (let i = 0; i < 14; i++) c.put(m - 26 + rand(i, 76) * 52, 1 + rand(i, 77) * 11, '#fff6c8')
      for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2; c.put(m + a * 37 - 3, 14 - Math.round(Math.abs(a) ** 2 * 13), i % 2 ? '#5a6a80' : '#46566c', 6, 5) }
      c.put(m, 17, '#a08050', 1, 15)
    },
    alive: W => { const m = Math.round(W * 0.6); return at(m - 4, 32, rect(0, 0, 9, 8, '#7a5236') + rect(0, 2, 9, 1, '#9babb2') + rect(0, 6, 9, 1, '#9babb2') + rect(1, 0, 7, 1, '#4a2e24'), 'dz-swing2') + times(6, i => spot('dz-twinkle', m - 24 + rand(i, 78) * 48, 2 + rand(i, 79) * 10, 1, 1, '#ffffff', i * 0.6)) + halo(m, 10, 30, '#7ad0ff', 0.05) },
  },
  home: {
    still: (c, W) => {
      const m = Math.round(W / 2)
      for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) c.put(x, y, x % 10 === 0 ? '#5a3a30' : y > 44 ? (y === 45 ? '#8a5c40' : '#6a4434') : (x + y * 3) % 17 === 0 ? '#a07858' : '#8a6450')
      const w = m + 14
      c.put(w, 10, '#4a2e24', 34, 27); c.put(w + 2, 12, '#7a9ab8', 30, 23); for (let i = 0; i < 9; i++) c.put(w + 2 + i * 3.4, 28 - (i % 3) * 2, '#5a7a94', 4, 7); c.put(w + 16, 12, '#4a2e24', 2, 23); c.put(w + 2, 22, '#4a2e24', 30, 2); c.put(w - 2, 37, '#a87850', 38, 2)
      c.put(w - 4, 8, '#c25a4a', 7, 24); c.put(w + 31, 8, '#c25a4a', 7, 24); c.put(w - 4, 8, '#e07a60', 2, 24); c.put(w + 31, 8, '#e07a60', 2, 24)
      c.put(m - 58, FLOOR - 15, '#a87850', 44, 2); c.put(m - 58, FLOOR - 13, '#7a5236', 44); for (const x of [m - 55, m - 19]) c.put(x, FLOOR - 13, '#6a4430', 3, 13)
      for (const x of [m - 50, m - 26]) { c.put(x, FLOOR - 17, '#e8dcc8', 8, 2); c.put(x + 2, FLOOR - 18, '#d8784a', 4) }
      c.put(m - 39, FLOOR - 21, '#7a9a6a', 5, 6); c.disc(m - 37, FLOOR - 24, 3, '#e8b84a'); c.put(m - 37, FLOOR - 24, '#a85a2a')
      for (let y = FLOOR; y < ROWS; y++) for (let x = 0; x < W; x++) c.put(x, y, y === FLOOR ? '#c8946a' : (y - FLOOR) % 5 === 4 ? '#5a3828' : '#86583e')
      c.put(m - 22, FLOOR + 5, '#a83f42', 66, 8); c.put(m - 20, FLOOR + 6, '#d8784a', 62, 1); c.put(m - 20, FLOOR + 11, '#d8784a', 62)
    },
    alive: W => { const w = Math.round(W / 2) + 16; return times(8, i => spot('dz-rain', w + 1 + i * 3.6, 12 + (i % 3) * 3, 1, 3, '#c8e0f0', i * 0.2, ';--fall:12px;animation-timing-function:steps(4);animation-duration:0.8s')) + halo(w + 15, 24, 32, '#fff0d0', 0.05) },
  },
}

// ---------- who stands there ----------

type Drawn = { svg: string; w: number; h: number; fly: number }
const people = (key: string, f: Figure, grade: Grade): Drawn => ({ svg: once(`who ${key}`, () => figure(f, grade)), w: f.w, h: f.h, fly: 0 })
// Among people a gun is put away: nobody talks with one in the face.
function heroSvg(up: Levels, grade: Grade, key: string, isCalm = false): Drawn {
  const [armor, arm] = [tierOf(up.armor), tierOf(up.blade)]
  const look = heroLook(armor)
  const held = look.style === 'gun' ? shotgun(arm) : look.style === 'fist' ? fists(arm) : blade(arm)
  const tint = (art: string) => (grade === plain ? art : art.replace(/#[0-9a-f]{6}/gi, m => grade(m)))
  return { w: 16, h: 21, fly: 0, svg: once(`hero ${armor} ${arm} ${key} ${isCalm && look.style === 'gun'}`, () => {
    const weapon = `<g transform="translate(${look.hand[0]} ${look.hand[1]})">${held}</g>`
    const arms = figure(heroArms(armor))
    if (isCalm && look.style === 'gun') return tint(`${figure(heroFigure(armor))}<g class="dz-br">${arms}</g>`)
    return tint(figure(heroFigure(armor)) + `<g class="dz-br">${look.style === 'fist' ? arms + weapon : weapon + arms}</g>`)
  }) }
}
function drawn(a: Actor, up: Levels, isCalm: boolean): Drawn {
  const g: Grade = a.dark === true ? shadowed : plain
  const k = a.dark === true ? 'dark' : 'lit'
  if (a.who === 'foe') { const f = foeSprite(a.foe ?? 'Skeleton'); return { ...f, svg: a.dark === true ? f.svg.replace(/#[0-9a-f]{6}/gi, m => shadowed(m)) : f.svg } }
  if (a.who === 'hero' || a.who === 'voice' || a.who === 'none') return heroSvg(up, g, k, isCalm)
  const { kind, look, hue } = PEOPLE[a.who]
  switch (kind) {
    case 'guide': return people(`${a.who} ${k}`, guideOne(look, hue), g)
    case 'lost': return people(`${a.who} ${k}`, lostOne(Number(look), hue), g)
    case 'keeper': return people(`keeper ${k}`, keeperOne(), g)
    case 'rival': {
      const f = rivalOne(look, hue)
      if (f !== null) return people(`${a.who} ${k}`, f, g)
      // The one with your face: your own gear, in colors that are not yours.
      const turned: Grade = hex => { const [h, s, l] = toHsl(hex); return l < 0.08 || l > 0.95 ? hex : g(toHex([(h + 150) % 360, s * 0.75, l])) }
      return heroSvg({ ...up, blade: up.blade + 3 }, turned, `twin ${k}`, true)
    }
  }
}

function actor(a: Actor, W: number, up: Levels, isBeast: boolean, isCalm: boolean): string {
  const d = drawn(a, up, isCalm)
  const x = Math.round(a.x * W - d.w / 2)
  const y = FLOOR - d.h - Math.round(d.fly * 0.6) - (a.up ?? 0)
  // Monsters are drawn looking to the left already.
  const isFlipped = isBeast ? a.flip === false : a.flip === true
  const art = isFlipped ? `<g transform="translate(${d.w} 0) scale(-1 1)">${d.svg}</g>` : d.svg
  const ground = (a.up ?? 0) !== 0 ? '' : `<path fill="#05030a" fill-opacity="0.45" d="M${x + 1} ${FLOOR}h${d.w - 2}v1h-${d.w - 2}zM${x + 3} ${FLOOR + 1}h${d.w - 6}v1h-${d.w - 6}z"/>`
  return `<g class="${a.motion === undefined || a.motion === 'breathe' ? '' : `s-${a.motion}`}">${ground}${at(x, y, art)}</g>`
}

// ---------- light and weather ----------

const EFFECTS: Record<Effect, (W: number) => { under?: string; over?: string }> = {
  shake: () => ({}),
  flash: W => ({ over: rect(0, 0, W, ROWS, '#fff6e6', 'class="s-flash"') }),
  red: W => ({ over: `<g class="dz-pulse">${rect(0, 0, W, ROWS, '#c01030', 'fill-opacity="0.13"')}</g>` }),
  embers: W => ({ over: times(9, i => spot('dz-rise', W * 0.18 + rand(i, 201) * W * 0.64, FLOOR - 4 - rand(i, 202) * 12, 1, 1, i % 3 ? '#f79617' : '#ffee83', i * 0.6)) }),
  snow: W => ({ over: times(14, i => spot('dz-snow', rand(i, 203) * W, 2, 1, 1, i % 3 ? '#cdd8e8' : '#ffffff', i * 0.9, `;--fall:${FLOOR}px;animation-timing-function:steps(${i % 2 ? 33 : 22});animation-duration:${i % 2 ? '6.6' : '8.8'}s`)) }),
  static: W => ({ over: `<g class="dz-fa" opacity="0.5">${times(7, i => rect(rand(i, 204) * W, 8 + rand(i, 205) * 66, 6 + Math.round(rand(i, 206) * 30), 1, i % 2 ? '#8f7ad0' : '#e8e0ff', 'fill-opacity="0.35"'))}</g><g class="dz-fb" opacity="0.5">${times(7, i => rect(rand(i, 207) * W, 8 + rand(i, 208) * 66, 6 + Math.round(rand(i, 209) * 30), 1, i % 2 ? '#8f7ad0' : '#e8e0ff', 'fill-opacity="0.35"'))}</g>` }),
  stars: W => ({ under: times(12, i => spot('dz-twinkle', rand(i, 210) * W, 8 + rand(i, 211) * 40, 1, 1, i % 2 ? '#fff6c8' : '#b8a8ff', i * 0.4)) }),
  rays: W => ({ under: `<g class="dz-light">${times(5, i => { const x = Math.round(W * (0.1 + i * 0.2)); return `<path fill="#fff0c0" fill-opacity="0.07" d="M${Math.round(W / 2) - 3 + i} ${FLOOR - 24}h4L${x + 14} 0h-16z"/>` })}</g>` }),
  tears: W => ({ over: times(8, i => spot('dz-snow', rand(i, 212) * W, 4, 1, 3, '#9ac0f0', i * 0.3, `;--fall:${FLOOR - 6}px;animation-timing-function:steps(10);animation-duration:2s`)) }),
  rewind: W => ({ over: `<g class="dz-fa dz-slow">${[20, 44].map(y => rect(0, y, W, 2, '#ffffff', 'fill-opacity="0.07"')).join('')}</g><g class="dz-fb dz-slow">${[31, 58].map(y => rect(0, y, W, 2, '#ffffff', 'fill-opacity="0.07"')).join('')}</g>` }),
}

// What comes once starts when the shot does (--a is how long ago that was), so
// a redraw in the middle of it carries on.
const one = (name: string, seconds: number, steps: number, frames: string, wait = 0) => `.s-${name}{animation:s-${name} ${seconds}s steps(${steps}) calc(${wait}s - var(--a)) both}@keyframes s-${name}{${frames}}`
const CSS = [
  one('left', 1.2, 12, 'from{transform:translateX(-36px)}to{transform:none}'), one('right', 1.2, 12, 'from{transform:translateX(36px)}to{transform:none}'),
  one('rise', 1.6, 12, 'from{transform:translateY(24px)}to{transform:none}'), one('fall', 0.6, 6, 'from{transform:translateY(-48px)}to{transform:none}'),
  one('fade', 1.6, 5, 'from{opacity:0}to{opacity:1}', 0.4), one('gone', 2.4, 6, 'from{opacity:1}to{opacity:0;transform:translateX(12px)}', 0.8),
  one('flash', 0.6, 4, 'from{opacity:1}to{opacity:0}'), one('quake', 0.8, 1, '0%{transform:translate(2px,1px)}15%{transform:translate(-2px,0)}30%{transform:translate(1px,-1px)}45%{transform:translate(-1px,1px)}60%{transform:translate(1px,0)}80%{transform:translate(0,1px)}100%{transform:none}'),
  one('open', 0.8, 4, 'from{opacity:1}to{opacity:0}'), one('bar', 0.8, 6, 'from{transform:scaleY(5)}to{transform:none}'),
  '.s-float{animation:s-float 2.4s steps(1) var(--t) infinite}@keyframes s-float{0%{transform:none}25%{transform:translateY(-1px)}50%{transform:translateY(-2px)}75%{transform:translateY(-1px)}}',
  '.s-shake{animation:s-shake 0.4s steps(1) var(--t) infinite}@keyframes s-shake{0%{transform:none}50%{transform:translateX(1px)}}',
  '.s-look{animation:s-look 8s steps(1) var(--t) infinite}@keyframes s-look{0%{transform:none}20%{transform:translateX(-7px)}42.5%{transform:translateX(-7px)}45%{transform:none}65%{transform:translate(8px,2px)}85%{transform:translate(8px,2px)}87.5%{transform:none}}',
  '.s-blink{animation:s-blink 5s steps(1) var(--t) infinite}@keyframes s-blink{0%{opacity:0}92%{opacity:1}96%{opacity:0}}',
]
const cssOf = (svg: string) => CSS.filter(r => svg.includes(/^\.(s-\w+)/.exec(r)![1]!)).join('')

// ---------- the shot ----------

export type Frame = { cols: number; unit: number; height: number }
export function stageFrame(width: number): Frame {
  const unit = Math.max(2, Math.min(5, Math.round(width / 150)), Math.ceil((width * 1.04) / 200))
  return { cols: Math.max(108, Math.min(200, Math.ceil((width * 1.04) / unit))), unit, height: ROWS * unit }
}

// One shot, `age` milliseconds after it began.
export function stage(shot: Shot, up: Levels, seed: number, now: number, age: number, { cols: W, unit: U }: Frame): string {
  const isRoom = shot.place === 'room'
  let set: string
  if (isRoom) { const b = backdrop(shot.floor, W, ROWS, FLOOR); set = b.still + b.alive } else {
    const s = SETS[shot.place as Exclude<Place, 'room'>]
    set = once(`set ${shot.place} ${W}`, () => { const c = new Pix(W, ROWS); s.still(c, W); return c.svg() }) + (s.alive?.(W, EYES[tierOf(up.eye)] ?? 262) ?? '')
  }
  const fx = shot.fx.map(k => EFFECTS[k](W))
  const isCalm = shot.actors.some(a => a.who in PEOPLE) || !shot.actors.some(a => a.who === 'foe') || shot.lines.some(l => l.who === 'foe')
  const cast = shot.actors.map(a => actor(a, W, up, a.who === 'foe', isCalm)).join('')
  const world = `${set}${fx.map(f => f.under ?? '').join('')}${cast}`
  // Close: the camera stands half as far away, on whoever the shot is of.
  const eyeX = Math.round(clamp((shot.actors[0]?.x ?? 0.5) * W - W / 4, 0, W / 2))
  const seen = shot.isClose === true ? `<g transform="scale(2) translate(${-eyeX} ${-(FLOOR - 32)})">${world}</g>` : world
  let title = ''
  if (shot.title !== undefined) {
    const size = shot.title.length * 4.3 * 2 < W * 0.92 ? 2 : 1
    title = `<g class="s-fade">${rect(W / 2 - 14, 30, 28, 1, '#6e5a9a')}${words(shot.title, W / 2, 42 - 2.5 * size, '#f4ecff', 'middle', [2, W - 2], size)}${rect(W / 2 - 14, 53, 28, 1, '#6e5a9a')}</g>`
  }
  const body = `<g class="${shot.fx.includes('shake') ? 's-quake' : ''}">${seen}</g>${fx.map(f => f.over ?? '').join('')}${title}${rect(0, 0, W, BAR, '#000000')}${rect(0, ROWS - BAR, W, BAR, '#000000')}${rect(0, 0, W, ROWS, '#000000', 'class="s-open"')}`
  const beat = -(Math.round(now / BEAT_MS) * BEAT_MS) % 7_200_000
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * U} ${ROWS * U}" width="${W * U}" height="${ROWS * U}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><style>${cssFor(body)}${cssOf(body)}@media (prefers-reduced-motion:reduce){[class^="s-"]{animation:none!important}.s-flash,.s-open,.s-blink,.s-gone{display:none}}</style><g style="--t:${beat}ms;--a:${Math.round(age)}ms" transform="scale(${U})">${body}</g></svg>`
}
