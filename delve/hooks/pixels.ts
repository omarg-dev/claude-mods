// The dungeon's scene: who stands where, what they wear, and what is happening,
// drawn from the save alone. Every upgrade changes the picture. The same file
// sits in the delve mod and in session-twin: keep the two copies identical.
import { AREAS, areaOf, backdrop, depthOf, weather } from './areas'
import { MUZZLE, beast, blade, bladeGlow, boss, fists, heroArms, heroFigure, heroLook, pet, shotgun } from './cast'
import type { Beast } from './cast'
import { DEPTHS, Pix, clamp, dyeGrade, figure, foeGrade, lit, once, rand, toHex, toHsl } from './ink'
import type { Grid, Pal } from './ink'

export { rand } from './ink'

export type Gear = 'blade' | 'coin' | 'eye' | 'armor' | 'familiar' | 'mine'
export type Levels = Record<Gear, number>

// The levels at which an upgrade's look changes.
export const TIERS = [1, 4, 8, 13, 20] as const
export const tierOf = (level: number) => TIERS.filter(t => level >= t).length
export const nextLook = (level: number): number | null => TIERS.find(t => t > level) ?? null

export const LOOKS: Record<Gear, readonly string[]> = {
  blade: ['Wooden club', 'Iron sword', 'Broadsword', 'Flame blade', 'Crystal greatsword', 'Soulreaver'],
  armor: ['Desert wanderer', 'Powered athlete', 'Special forces', 'Plumed knight', 'Royal guard', 'Void knight'],
  coin: ['Empty purse', 'Loose change', 'Coin pile', 'Gold heap', 'Hoard', 'Dragon hoard'],
  eye: ['Closed eye', 'Amber eye', 'Jade eye', 'Sapphire eye', 'Ruby eye', 'All-seeing eye'],
  familiar: ['No pet', 'Wisp', 'Bat pup', 'Drake', 'Dragon', 'Star dragon'],
  mine: ['No mine', 'Gold scrape', 'Timber mine', 'Cart mine', 'Rich vein', 'Crystal mine'],
}

// ---------- who waits where ----------

export type Foe = { name: string; sprite: number; isBoss: boolean; turn: number }

const MONSTERS_EACH = 4
const whichOf = (floor: number) => {
  const area = AREAS.indexOf(areaOf(floor))
  // Each visit starts from another of the area's four, and meets them all.
  return { area, i: (((floor - 1) % 10) + depthOf(floor)) % MONSTERS_EACH }
}
const beastOn = (floor: number): Beast => {
  const { area, i } = whichOf(floor)
  return floor % 10 === 0 ? boss(area) : beast(area, i)
}

// Any floor, however deep, always gives the same answer.
export function foe(floor: number): Foe {
  const { area, i } = whichOf(floor)
  const depth = depthOf(floor)
  const isBoss = floor % 10 === 0
  const prefix = depth === 0 ? '' : `${DEPTHS[((depth - 1) % (DEPTHS.length - 1)) + 1]} `
  return { name: `${prefix}${beastOn(floor).name}`, sprite: isBoss ? area : area * MONSTERS_EACH + i, isBoss, turn: depth }
}

export const biome = (floor: number): { name: string } => ({ name: areaOf(floor).name })

// A monster by its name, as the story calls them on stage.
export function foeSprite(name: string): { svg: string; w: number; h: number; fly: number } {
  let b = beast(0, 0)
  for (let area = 0; area < AREAS.length; area++) {
    for (let i = 0; i < MONSTERS_EACH; i++) if (beast(area, i).name === name) b = beast(area, i)
    if (boss(area).name === name) b = boss(area)
  }
  return { w: b.w, h: b.h, fly: b.fly ?? 0, svg: once(`foe ${b.name} 0 false`, () => figure(b, lit(b, foeGrade(0)), b.isRight === true)) }
}

const foeArt = (floor: number, hue?: number) => {
  const b = beastOn(floor)
  const depth = depthOf(floor)
  if (hue !== undefined) return { w: b.w, h: b.h, fly: b.fly ?? 0, svg: once(`foe ${b.name} hue ${hue}`, () => figure(b, lit(b, dyeGrade(hue)), b.isRight === true)) }
  return { w: b.w, h: b.h, fly: b.fly ?? 0, svg: once(`foe ${b.name} ${depth % 10} ${floor % 10 === 0}`, () => figure(b, lit(b, foeGrade(depth)), b.isRight === true)) }
}

// ---------- eye, coins, mine, props ----------

const sprite = (g: Grid, pal: Pal = {}) => {
  const c = new Pix(Math.max(...g.map(r => r.length)), g.length)
  c.spr(g, 0, 0, pal)
  return c.svg()
}

const EYE: Grid = ['...aaaaa...', '.aaWWWWWaa.', 'aWWWiiiWWWa', 'aWWiiKiiWGa', '.aGWiiiWGa.', '..aaGGGaa..', '....aaa....']
const SHUT: Grid = ['...........', '...aaaaa...', '.aaaaaaaaa.', 'aaaaaaaaaaa', '.aKaaaaaKa.', '..K.K.K.K..', '...........']
const IRIS = ['#7f708a', '#f79617', '#1ebc73', '#4d9be6', '#e83b3b', '#a884f3']
const eyeArt = (tier: number) => once(`eye ${tier}`, () => sprite(tier === 0 ? SHUT : EYE, { a: tier >= 5 ? 'Y' : tier === 0 ? 'n' : 'm', i: IRIS[tier] ?? 'u' }))

const PILE: Grid = ['......yY......', '....YyYYY.....', '...YYYoYyYo...', '..yYYoYYYYoo..', '.YYoYYYyYYooo.', 'YYYYoYYYYoYoob']
// Coins heaped higher with every tier, then with gems and a crown in them.
function heapGrid(tier: number): Grid {
  if (tier === 0) return ['..B..', '.bab.', 'bbabB', 'bbbbB', '.BBB.']
  if (tier === 1) return ['..Yy.....', '.YYYo..Y.', 'YoYYooYYo']
  if (tier === 2) return PILE
  const w = [0, 0, 0, 16, 19, 23][tier] ?? 16
  const h = [0, 0, 0, 8, 10, 12][tier] ?? 8
  return Array.from({ length: h }, (_, y) => {
    const half = (w / 2) * ((y + 1) / h) ** 0.75
    return Array.from({ length: w }, (_, x) => {
      const q = x - (w - 1) / 2
      if (Math.abs(q) >= half) return '.'
      const r = rand(x * 7 + y, tier)
      if (tier >= 4 && r < 0.06) return 'r'
      if (tier >= 5 && r > 0.95) return 'i'
      return q > half * 0.55 ? (r < 0.35 ? 'b' : 'o') : r < 0.2 ? 'y' : r < 0.42 ? 'o' : 'Y'
    }).join('')
  })
}
const heap = (tier: number) => {
  const g = heapGrid(tier)
  const w = Math.max(...g.map(r => r.length))
  const shine = tier === 0 ? '' : [0.3, 0.6, 0.8].map((k, i) => `<rect class="dz-twinkle" style="animation-delay:calc(var(--t) - ${(i * 0.7).toFixed(1)}s)" x="${Math.round(w * k)}" y="${Math.round(g.length * (0.35 + i * 0.2))}" width="1" height="1" fill="#ffffff"/>`).join('')
  return { w, h: g.length, svg: once(`heap ${tier}`, () => sprite(g)) + shine }
}

const CART: Grid = ['..yYoYyYo..', 'gGGGGGGGGGp', '.gggggggpp.', '.gggggggpp.', '..pppppDD..', '..kk...kk..']
// The mine's mouth, from a scrape in the rock to a timbered hall with rails, a
// running cart and crystals.
function mine(tier: number, most = 99): { svg: string; w: number; h: number } {
  const w = Math.min(most, [0, 14, 19, 23, 27, 31][tier] ?? 0)
  const h = [0, 9, 14, 17, 19, 22][tier] ?? 0
  if (tier === 0) return { svg: '', w: 0, h: 0 }
  const still = once(`mine ${tier} ${w}`, () => {
    const c = new Pix(w, h)
    const m = (w - 1) / 2
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const arch = Math.hypot((x - m) / (w / 2), y < h * 0.45 ? (h * 0.45 - y) / (h * 0.45) : 0) + (rand(x >> 1, y >> 1) - 0.5) * 0.1
        const ore = rand(x * 13 + y * 5, tier)
        if (arch > 1.02) continue
        c.put(x, y, arch <= 0.68 ? 'K' : ore < 0.06 + tier * 0.03 ? 'Y' : tier >= 5 && ore > 0.9 ? 'i' : y < h * 0.35 ? 'n' : x > m ? 'z' : 'N')
      }
    }
    if (tier >= 2) {
      const [l, r] = [Math.round(w * 0.16), Math.round(w * 0.84) - 2]
      for (const x of [l, r]) { c.put(x, 3, 'b', 2, h - 3); c.put(x + 1, 3, 'B', 1, h - 3) }
      c.put(l - 1, 2, 'a', r - l + 4); c.put(l - 1, 3, 'B', r - l + 4)
      c.put(l + 2, h - 2, 'g', r - l - 2)
      for (let i = l + 2; i < r; i += 3) c.put(i, h - 1, 'B', 2)
    }
    if (tier >= 5) for (const x of [0, w - 5]) c.spr(['..W..', '.Wiu.', '.WiuU', 'WiiuU', '.iuU.'], x, h - 5)
    return c.svg()
  })
  const lamp = tier >= 2 ? `<path class="dz-pulse" fill="#ffee83" d="M${Math.floor(w / 2)} 4h1v2h-1z"/><path class="dz-light" fill="#fbb954" fill-opacity="0.14" d="M${Math.floor(w / 2) - 3} 4h7v5h-7z"/>` : ''
  const cart = tier >= 3 ? `<g transform="translate(${Math.floor(w / 2) - 5} ${h - 7})"><g class="dz-cart">${once('cart', () => sprite(CART))}</g></g>` : ''
  return { svg: still + lamp + cart, w, h }
}

const CHEST: Grid = ['..bbbbbbbb..', '.baaaaaaaab.', 'BbbbbbbbbbbB', 'BbbbbbbbbbbB', 'YoYYYyyYYYoY', 'BBBBoyyoBBBB', 'BbbbBooBbbbB', 'BbbbbbbbbbbB', 'BBBBBBBBBBBB']
const CAMP_A: Grid = ['....o....', '...oo....', '...oYo...', '..oYYoo..', '..oYyYo..', '.ooyyYoO.', '.OoyyyoO.']
const CAMP_B: Grid = ['.....o...', '....oo...', '..ooYo...', '..oYYo...', '.ooYyYo..', '.OoYyyoo.', '.OoyyyoO.']
const LOGS: Grid = ['.Bb...bB.', 'bBBbbbBBb', '.BBBBBBB.']

// ---------- health ----------

const BANDS = {
  you: ['#a6f0b0', '#45c07a', '#237a52'],
  foe: ['#ffc08a', '#ea6a3f', '#a33a30'],
  boss: ['#ff9d94', '#dc3345', '#8c1b35'],
} as const

// The soul fire, a thinner bar: one share fills it, a second lies over the first
// in a paler color. It breathes once it is ready.
export function soulBar(x: number, y: number, w: number, charge: number): string {
  const len = w - 2
  const c = new Pix(w, 4)
  c.put(1, 0, '#120d1a', len, 4); c.put(0, 1, '#120d1a', w, 2); c.put(1, 1, '#271c3a', len, 2)
  const fill = (share: number, top: string, low: string) => { const n = Math.round(len * clamp(share, 0, 1)); if (n > 0) { c.put(1, 1, top, n); c.put(1, 2, low, n) } }
  fill(charge, '#a884f3', '#6b46b8')
  fill(charge - 1, '#f1e8ff', '#cdb2ff')
  const ready = charge < 1 ? '' : `<path class="dz-pulse" fill="#ffffff" fill-opacity="0.4" d="M1 1h${len}v1h-${len}z"/>`
  return `<g transform="translate(${x} ${y})">${c.svg()}${ready}</g>`
}

// A slim bar, `w` art pixels long with its frame. `lost` is what the last blow
// took: it shows pale, then goes.
export function healthBar(x: number, y: number, w: number, share: number, lost: number, who: keyof typeof BANDS): string {
  const len = w - 2
  const isLeft = who === 'you'
  const of = (s: number) => Math.round(len * clamp(s, 0, 1))
  const full = share > 0 ? Math.max(1, of(share)) : 0
  const gone = Math.max(0, of(share + lost) - full)
  const c = new Pix(w, 5)
  c.put(1, 0, '#120d1a', len, 5); c.put(0, 1, '#120d1a', w, 3)
  c.put(1, 1, '#1f1829', len); c.put(1, 2, '#2f2640', len, 2)
  const at = isLeft ? 1 : 1 + len - full
  BANDS[who].forEach((color, j) => c.put(at, 1 + j, color, full))
  const trail = gone === 0 ? '' : `<path class="dz-lost" fill="#fff6e6" d="M${isLeft ? x + 1 + full : x + 1 + len - full - gone} ${y + 1}h${gone}v3h-${gone}z"/>`
  return `<g transform="translate(${x} ${y})">${c.svg()}</g>${trail}`
}

// ---------- letters ----------

const GLYPHS: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71222', 8: '75757', 9: '75716', '-': '00700', '.': '00002', "'": '22000', '!': '22202', '+': '02720', ' ': '00000',
}
const WIDE: Record<string, Grid> = {
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
}
// Small letters for the card above the prompt, one point to a pixel: seven
// high and thin, where the ones above would be ten high and heavy. Rows top to
// bottom, five bits each.
const SMALL: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [7, 2, 2, 2, 2, 2, 7], J: [1, 1, 1, 1, 1, 17, 14], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [2, 6, 2, 2, 2, 2, 7], 2: [14, 17, 1, 6, 8, 16, 31], 3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [14, 16, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 4, 4, 4], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 1, 14],
  '-': [0, 0, 0, 7, 0, 0, 0], '.': [0, 0, 0, 0, 0, 0, 1], "'": [1, 1, 0, 0, 0, 0, 0], '!': [1, 1, 1, 1, 1, 0, 1], '+': [0, 2, 2, 7, 2, 2, 0], ' ': [0, 0, 0, 0, 0, 0, 0],
}
const smallOf = (ch: string): Grid => {
  const rows = SMALL[ch] ?? SMALL['-']!
  const w = ch === ' ' ? 3 : Math.max(1, 32 - Math.clz32(Math.max(...rows)))
  return rows.map(n => n.toString(2).padStart(w, '0').replaceAll('0', '.').replaceAll('1', '#'))
}
const shapeOf = (ch: string): Grid => WIDE[ch] ?? [...(GLYPHS[ch] ?? GLYPHS['-']!)].map(n => [4, 2, 1].map(b => (Number(n) & b ? '#' : '.')).join(''))

// What a blow is written as: the number, and a mark where it was a lucky one.
export const blowText = (text: string, isCrit: boolean) => { const n = /-[\d.]+[kMB]?/.exec(text); return n === null ? text : `${n[0]}${isCrit ? '!' : ''}` }

// How large a letter's pixel is beside an art pixel of `unit` points: about
// half, but a whole number of points, so letters stay small and sharp.
export const textScale = (unit: number) => (unit < 3 ? 1 : Math.max(2, Math.round(unit * 0.55))) / unit
// How tall a line of them is, in art pixels.
export const textHeight = (unit: number) => (unit < 3 ? 7 : 5) * textScale(unit)

// Words five pixels high (seven in the small letters), each pixel `k` art
// pixels, with a dark edge. `at` says which
// end `x` is.
export function words(text: string, x: number, y: number, color: string, at: 'start' | 'middle' | 'end' = 'start', bounds?: readonly [number, number], k = 1, isSmall = false): string {
  const letters = [...text.toUpperCase()].map(isSmall ? smallOf : shapeOf)
  const w = letters.reduce((n, l) => n + l[0]!.length + 1, -1)
  let left = Math.round(at === 'start' ? x / k : at === 'end' ? x / k - w : x / k - w / 2)
  if (bounds !== undefined) left = clamp(left, Math.ceil(bounds[0] / k), Math.max(Math.ceil(bounds[0] / k), Math.floor(bounds[1] / k) - w))
  const art = once(`words ${text} ${color} ${isSmall}`, () => {
    const c = new Pix(w + 2, isSmall ? 9 : 7, 1, 1)
    for (const isEdge of [true, false]) {
      let pen = 0
      for (const l of letters) {
        l.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { if (isEdge) c.put(pen + i - 1, j - 1, '#120d1a', 3, 3); else c.put(pen + i, j, color) } })
        pen += l[0]!.length + 1
      }
    }
    return c.svg()
  })
  return `<g transform="scale(${k}) translate(${left} ${Math.round(y / k)})">${art}</g>`
}

// ---------- the scene ----------

export type SceneView = {
  floor: number
  // The color of a foe the story has made its own.
  hue?: number | undefined
  isBusy: boolean
  up: Levels
  hasChest: boolean
  hit: { isCrit: boolean; isHurt: boolean; age: number } | null
  // How long ago a monster fell, or an upgrade was bought, while it still shows.
  killAge: number | null
  bought: { id: Gear; age: number } | null
  // The hero of the last run, standing by; whether that one struck too; and how
  // long ago the soul fire was let go.
  soul?: { past: { armor: number; blade: number } | null; isEcho: boolean; fireAge: number | null } | undefined
  // The time now, so a redraw carries every motion on from where it was.
  now?: number
}

const place = (x: number, y: number, art: string, cls = '') => `<g transform="translate(${x} ${y})">${cls === '' ? art : `<g class="${cls}">${art}</g>`}</g>`

// Bits that fly outward from a point, one color each, by CSS alone.
function burst(x: number, y: number, n: number, colors: readonly string[], reach: number, seed: number, cls = 'dz-bit'): string {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rand(seed, i)
    const d = reach * (0.55 + rand(i, seed) * 0.45)
    const s = rand(i, seed + 3) > 0.6 ? 2 : 1
    return `<rect class="${cls}" x="${x}" y="${y}" width="${s}" height="${s}" fill="${colors[i % colors.length]}" style="--x:${Math.round((Math.cos(a) * d) / 4) * 4}px;--y:${Math.round((Math.sin(a) * d * 0.8) / 4) * 4}px"/>`
  }).join('')
}
// A circle one pixel wide.
function ringPath(x: number, y: number, r: number): string {
  let d = ''
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = Math.hypot(i, j); if (q <= r + 0.3 && q > r - 0.7) d += `M${x + i} ${y + j}h1v1h-1z` }
  return d
}
const embers = (points: readonly (readonly [number, number])[], color: string) => points.map(([x, y], i) => `<rect class="dz-ember" style="animation-delay:calc(var(--t) - ${(i * 0.45).toFixed(2)}s)" x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`).join('')

const heroArt = (tier: number) => once(`hero ${tier}`, () => figure(heroFigure(tier)))
const bladeArt = (tier: number) => once(`blade ${tier}`, () => blade(tier))
const gunArt = (tier: number) => once(`gun ${tier}`, () => shotgun(tier))
const fistArt = (tier: number) => once(`fist ${tier}`, () => fists(tier))
const armsArt = (tier: number) => once(`arms ${tier}`, () => figure(heroArms(tier)))
// The hero in another run's gear, as a ghost: every color turned to one violet.
const ghostArt = (armor: number, arm: number) =>
  once(`ghost ${armor} ${arm}`, () => {
    const look = heroLook(armor)
    const held = look.style === 'gun' ? gunArt(arm) : look.style === 'fist' ? fistArt(arm) : bladeArt(arm)
    const all = `${heroArt(armor)}<g class="dz-br"><g transform="translate(${look.hand[0]} ${look.hand[1]})">${held}</g>${armsArt(armor)}</g>`
    return all.replace(/#[0-9a-f]{6}/gi, m => toHex([262, 0.62, Math.min(0.95, 0.24 + toHsl(m)[2] * 0.76)]))
  })
const petArt = (tier: number) => {
  const p = pet(tier)
  return { w: p.w, h: p.h, svg: once(`pet ${tier}`, () => figure(p)) + (p.glow === undefined ? '' : embers([[2, p.h], [5, p.h + 1], [8, p.h]], p.glow)) }
}

export type Scene = { svg: string; heroX: number; foeX: number; foeTop: number }

// The room, `cols` by `rows` art pixels, with the floor's top row at `floorY`.
export function scene(v: SceneView, cols: number, rows: number, floorY: number): Scene {
  const tier = Object.fromEntries((Object.keys(v.up) as Gear[]).map(k => [k, tierOf(v.up[k])])) as Record<Gear, number>
  const isFight = v.hit !== null && v.hit.age < 1600
  const isHurt = isFight && v.hit?.isHurt === true
  const isStrike = isFight && !isHurt
  const isCrit = isStrike && v.hit?.isCrit === true
  const isKill = v.killAge !== null && v.killAge < 1600
  const isResting = !v.isBusy && v.hit === null
  const glow = bladeGlow(tier.blade)

  const f = foeArt(v.floor, v.hue)
  const heroX = Math.round(cols * 0.22)
  const heroY = floorY - 21
  const foeX = Math.round(Math.min(cols * 0.76, cols - f.w / 2 - 3))
  const foeTop = floorY - f.h - f.fly
  // Whole fifths of it are whole pixels, so a leap lands on the grid at each step.
  const reach = Math.max(5, Math.round((foeX - f.w / 2 - heroX - 24) / 5) * 5)
  const mid = Math.round(cols * 0.5)
  const room = backdrop(v.floor, cols, rows, floorY)

  // Each motion starts as far in as the moment is old (--a, --k, --b), and the
  // endless ones as far in as the clock is (--t), so a redraw carries them on.
  const ages = `--t:-${(Math.round((v.now ?? 0) / BEAT_MS) * BEAT_MS) % 7200000}ms;--a:${Math.round(v.hit?.age ?? 0)}ms;--k:${Math.round(v.killAge ?? 0)}ms;--b:${Math.round(v.bought?.age ?? 0)}ms`
  let out = `<g style="${ages}"><g class="${isCrit ? 'dz-quake' : ''}">${room.still}${room.alive}`
  if (tier.mine > 0) {
    const m = mine(tier.mine)
    out += place(mid - Math.floor(m.w / 2), floorY - m.h, m.svg)
  }

  const shade = (x: number, w: number) => `<path fill="#0a0512" fill-opacity="0.4" d="M${x} ${floorY}h${w}v1h-${w}zM${x + 2} ${floorY + 1}h${w - 4}v1h-${w - 4}z"/>`
  if (isResting) {
    const fx = mid - 9
    out += `<g class="dz-light" fill="#ff9a3c" fill-opacity="0.09"><path d="M${fx - 8} ${floorY - 9}h25v10h-25z"/><path d="M${fx - 5} ${floorY - 13}h19v14h-19z"/></g>`
    out += place(fx, floorY - 3, once('logs', () => sprite(LOGS)))
    out += place(fx, floorY - 9, `<g class="dz-fa">${once('camp a', () => sprite(CAMP_A))}</g><g class="dz-fb">${once('camp b', () => sprite(CAMP_B))}</g>${embers([[3, 0], [5, -1], [6, 1]], '#fbb954')}`)
  }
  if (v.hasChest) {
    out += shade(mid + 2, 13)
    out += place(mid + 3, floorY - 9, once('chest', () => sprite(CHEST)), 'dz-hop')
    out += [0, 1, 2].map(i => `<rect class="dz-twinkle" style="animation-delay:calc(var(--t) - ${(i * 0.4).toFixed(1)}s)" x="${mid + 4 + i * 4}" y="${floorY - 13 - (i % 2) * 3}" width="1" height="1" fill="#fff6c0"/>`).join('')
  }

  // The gold behind the hero, then the hero with pet, eye and blade.
  if (v.up.coin > 0) {
    const g = heap(tier.coin)
    out += place(Math.max(0, heroX - 4 - g.w), floorY - g.h, g.svg)
  }
  const past = v.soul?.past ?? null
  if (past !== null) {
    const isWith = isStrike && v.soul?.isEcho === true
    out += `<g opacity="${isWith ? 0.85 : 0.42}" style="--d:${reach}px">${place(Math.max(1, heroX - 11), heroY - 2, ghostArt(tierOf(past.armor), tierOf(past.blade)), isWith ? 'dz-lunge' : 'dz-float')}</g>`
  }
  if (tier.familiar > 0) {
    const p = petArt(tier.familiar)
    out += place(Math.max(1, heroX - p.w - 1), heroY - 1 - Math.round(p.h / 3), p.svg, 'dz-float')
  }
  const look = heroLook(tier.armor)
  const [hx, hy] = look.hand
  const spark = glow === undefined ? '' : embers(look.style === 'gun' ? [[8, -3], [13, -3], [17, -3]] : [[4, -6], [7, -9], [10, -12]], glow)
  // A blade swings, a shotgun kicks where it stands, a fist goes out with the arm.
  const arm =
    look.style === 'blade' ? place(hx, hy, `<g class="dz-br">${bladeArt(tier.blade)}${spark}</g>`, isStrike ? 'dz-swing' : '') + `<g class="${isStrike ? 'dz-heft' : 'dz-br'}">${armsArt(tier.armor)}</g>`
    : look.style === 'gun' ? `<g class="${isStrike ? 'dz-kick' : 'dz-br'}">${place(hx, hy, gunArt(tier.blade) + spark)}${armsArt(tier.armor)}</g>`
    : `<g class="${isStrike ? 'dz-jab' : 'dz-br'}">${armsArt(tier.armor)}${place(hx, hy, fistArt(tier.blade))}</g>`
  // Over his head, or in front of it where the health bar leaves no room.
  const isLow = heroY - 9 - (look.tall ?? 0) < 10
  const eye = v.up.eye > 0 ? place(isLow ? 19 : 4, isLow ? -8 : -9 - (look.tall ?? 0), eyeArt(tier.eye), 'dz-float') : ''
  const move = isHurt ? 'dz-hurt' : !isStrike ? '' : look.style === 'gun' ? 'dz-brace' : 'dz-lunge'
  out += `<g style="--d:${reach}px"><g class="${move === 'dz-lunge' ? 'dz-glide' : ''}">${shade(heroX + 2, 14)}</g>${place(heroX, heroY, eye + heroArt(tier.armor) + arm, move)}`
  if (isStrike && look.style === 'gun') {
    const [mx, my] = [heroX + hx + MUZZLE[0] - 3, heroY + hy + MUZZLE[1]]
    const c = glow ?? '#ffb347'
    const far = Math.max(1, Math.round((foeX - f.w / 4 - mx) / 4)) * 4
    out += `<g class="dz-flash"><path fill="${c}" d="M${mx} ${my - 2}h4v1h3v1h4v1h-4v1h-3v1h-4zM${mx + 1} ${my - 5}h2v3h-2zM${mx + 1} ${my + 3}h2v3h-2zM${mx + 5} ${my - 4}h2v2h-2zM${mx + 5} ${my + 3}h2v2h-2z"/><path fill="#fff8dc" d="M${mx} ${my - 1}h5v1h2v1h-2v1h-5z"/></g>`
    out += Array.from({ length: isCrit ? 9 : 6 }, (_, i, all = isCrit ? 9 : 6) => `<rect class="dz-pellet" x="${mx + 3}" y="${my}" width="3" height="1" fill="${i % 2 ? '#fff3c0' : c}" style="--x:${far}px;--y:${Math.round((i - (all - 1) / 2) * 0.6) * 4}px"/>`).join('')
    out += `<rect class="dz-shell" x="${heroX + hx + 2}" y="${heroY + hy - 3}" width="2" height="1" fill="#e83b3b"/>`
  }

  // The monster: struck, striking, or walking in after the last one fell.
  out += shade(Math.round(foeX - f.w / 2) + (f.fly > 0 ? 3 : 0), f.w - (f.fly > 0 ? 6 : 0))
  out += `${place(Math.round(foeX - f.w / 2), foeTop, f.fly > 0 ? `<g class="dz-hover">${f.svg}</g>` : f.svg, isKill ? 'dz-enter' : isHurt ? 'dz-pounce' : isStrike ? 'dz-shake' : '')}</g>`

  const cy = Math.round(foeTop + f.h * 0.5)
  if (isStrike && look.style === 'fist') {
    // The blow lands as a ring of force.
    const c = glow ?? '#fff3c0'
    out += [4, 8, 12].map((r, i) => `<path class="dz-wave" style="--w:${i * 70}ms" fill="${i % 2 ? '#ffffff' : c}" d="${ringPath(foeX - 4, cy, r)}"/>`).join('')
  }
  if (isStrike && look.style === 'blade') {
    const c = glow ?? '#ffffff'
    const r = Math.min(13, Math.max(8, Math.round(f.h * 0.6)))
    out += `<path class="dz-slash" fill="${c}" d="${Array.from({ length: r * 2 }, (_, i) => {
      const y = i - r
      const bow = Math.round(Math.sqrt(Math.max(0, r * r - y * y)) * 0.55)
      const w = Math.max(1, Math.round((bow / r) * 6))
      return `M${foeX - 6 + bow - w} ${cy + y}h${w}v1h-${w}z`
    }).join('')}"/>`
  }
  if (isStrike) {
    out += burst(foeX - 3, cy, isCrit ? 14 : 7, ['#ffffff', glow ?? '#ffee83', '#fbb954'], isCrit ? 20 : 12, v.floor)
  }
  const fireAge = v.soul?.fireAge ?? null
  if (fireAge !== null && isStrike) {
    // A column of soul fire on the monster, its rings, and what it throws off.
    out += `<g style="--b:${Math.round(fireAge)}ms"><path class="dz-pillar" fill="#8b63d6" d="M${foeX - 13} 0h26v${floorY + 1}h-26z"/><path class="dz-pillar" fill="#e6d8ff" d="M${foeX - 6} 0h12v${floorY + 1}h-12z"/></g>`
    out += [6, 11, 16, 21].map((r, i) => `<path class="dz-wave" style="--w:${i * 80}ms" fill="${i % 2 ? '#e6d8ff' : '#a884f3'}" d="${ringPath(foeX, cy, r)}"/>`).join('')
    out += burst(foeX, cy, 22, ['#f1e8ff', '#bfa0f5', '#8b63d6'], 28, v.floor + 7)
  }
  if (isHurt) out += burst(heroX + 8, heroY + 12, 7, ['#ff6b6b', '#ae2334'], 11, v.floor)
  if (isKill) {
    out += burst(foeX, cy, 12, ['#ead9dd', '#b3a5bb', '#7f708a'], 15, v.floor + 1, 'dz-bit dz-k')
    out += burst(foeX, cy, 6 + tier.coin * 3, ['#fbb954', '#ffee83', '#f79617'], 22, v.floor + 2, 'dz-coin')
  }
  if (v.bought !== null && v.bought.age < 2600) {
    out += burst(heroX + 8, heroY + 11, 16, ['#ffffff', '#ffee83', IRIS[tier[v.bought.id]] ?? '#a884f3'], 19, v.up[v.bought.id], 'dz-bit dz-b')
    out += `<path class="dz-pillar" fill="#fff3c0" d="M${heroX} 0h16v${floorY + 1}h-16z"/>`
  }
  out += weather(depthOf(v.floor), cols, floorY)
  return { svg: inGroups(partsOnBeat(`${out}</g></g>`)), heroX, foeX, foeTop }
}

// ---------- motion ----------
// In art pixels, so one set serves every size; and always a whole number of
// them, held and then changed at once, so nothing ever leaves the grid.

type Stop = readonly [at: number, x: number | string, y?: number | string, opacity?: number, more?: string]
export const BEAT_MS = 200
const px = (v: number | string) => (typeof v === 'number' ? `${v}px` : v)
const film = (name: string, stops: readonly Stop[]) => `@keyframes dz-${name}{${stops.map(([at, x, y = 0, o, more = '']) => `${at}%{transform:translate(${px(x)},${px(y)})${more === '' ? '' : ` ${more}`}${o === undefined ? '' : `;opacity:${o}`}}`).join('')}}`
const part = (name: string, k: number) => `calc(var(--${name})*${k})`
const LOOPS: readonly (readonly [cls: string, film: string, time: string])[] = [
  ['br', 'br', '1.3s'], ['hd', 'hd', '1.3s'], ['wag', 'bob', '0.7s'], ['hop', 'bob', '0.9s'], ['float', 'float', '2.4s'], ['hover', 'float', '1.8s'],
  ['fa', 'on', '0.4s'], ['fb', 'off', '0.4s'], ['wa', 'on', '0.4s'], ['wb', 'off', '0.4s'],
  ['light', 'glow', '1.9s'], ['pulse', 'pulse', '2.4s'], ['ember', 'ember', '1.5s'], ['rise', 'rise', '3.6s'], ['dust', 'dust', '8s'], ['twinkle', 'twinkle', '2.8s'], ['glint', 'glint', '2.2s'],
  ['drip', 'drip', '1.8s'], ['steam', 'steam', '3s'], ['eyes', 'eyes', '7s'], ['leaf', 'leaf', '7s'], ['comet', 'comet', '9s'], ['fly2', 'wander', '6s'], ['float2', 'near', '9s'], ['float3', 'away', '12s'],
  ['spark', 'spark', '0.7s'], ['cart', 'cart', '7s'], ['swing2', 'pendulum', '2.4s'], ['poke', 'poke', '1.5s'], ['crawl', 'crawl', '1s'],
]
const RAF = (cls: string, n: number, time: number) => Array.from({ length: n }, (_, k) => `.dz-${cls}${k}{animation:dz-one${n} ${time}s steps(1) calc(var(--t) - ${((time * (n - k)) / n).toFixed(3)}s) infinite}`).join('')
const ONCE: readonly (readonly [cls: string, film: string, time: string, from: string])[] = [
  ['lunge', 'lunge', '0.62s', '0s - var(--a)'], ['glide', 'glide', '0.62s', '0s - var(--a)'], ['swing', 'swing', '0.62s', '0s - var(--a)'], ['heft', 'heft', '0.62s', '0s - var(--a)'], ['pounce', 'pounce', '0.62s', '0s - var(--a)'],
  ['kick', 'kick', '0.5s', '0.17s - var(--a)'], ['brace', 'brace', '0.5s', '0.17s - var(--a)'], ['jab', 'jab', '0.62s', '0s - var(--a)'],
  ['shake', 'shake', '0.5s', '0.2s - var(--a)'], ['hurt', 'hurt', '0.7s', '0.2s - var(--a)'], ['quake', 'quake', '0.36s', '0.22s - var(--a)'], ['enter', 'enter', '0.9s', '0.35s - var(--k)'],
]
const BRIEF: readonly (readonly [cls: string, film: string, time: string, from: string])[] = [
  ['flash', 'blip', '0.16s', '0.12s - var(--a)'], ['pellet', 'pellet', '0.16s', '0.12s - var(--a)'], ['shell', 'shell', '0.6s', '0.24s - var(--a)'], ['wave', 'blip', '0.12s', '0.26s + var(--w) - var(--a)'],
  ['slash', 'slash', '0.4s', '0.18s - var(--a)'], ['bit', 'bit', '0.6s', '0.22s - var(--a)'], ['coin', 'coin', '0.95s', '0.3s - var(--k)'], ['pillar', 'fade', '1.1s', '0s - var(--b)'],
]

// Every endless loop turns its frames over on one shared beat, five times a
// second: a loop's length and each of its frames is a whole number of beats.
// The app then redraws a scene on the beat and sleeps in between. Left each to
// its own time, some forty loops keep it redrawing on every frame of the screen.
const BEAT = 0.2
const beats = (seconds: number, least = 1) => Math.max(least, Math.round(seconds / BEAT))
const time = (n: number) => `${Number((n * BEAT).toFixed(1))}s`
function onBeat(css: string): string {
  const films = new Map([...css.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => [m[1]!, m[2]!]))
  const made = new Map<string, string>()
  let out = css.replace(/animation:([\w-]+) ([\d.]+)s steps\(1\) ([^;}]*) infinite/g, (_, name: string, seconds: string, delay: string) => {
    const n = beats(Number(seconds), 2)
    const frames = new Map<number, string>()
    for (const [, at, look] of films.get(name)!.matchAll(/([\d.]+)%\{([^{}]*)\}/g)) frames.set(Math.min(n - 1, Math.round((Number(at) / 100) * n)), look!)
    made.set(`${name}-${n}`, [...frames].map(([k, look]) => `${Number(((k / n) * 100).toFixed(4))}%{${look}}`).join(''))
    return `animation:${name}-${n} ${time(n)} steps(1) ${delay} infinite`
  })
  for (const name of films.keys()) if (!new RegExp(`animation:${name} `).test(out)) out = out.replace(new RegExp(`@keyframes ${name}\\{(?:[^{}]*\\{[^{}]*\\})*\\}`), '')
  return out + [...made].map(([name, frames]) => `@keyframes ${name}{${frames}}`).join('')
}
// What falls or blows goes `n` pixels in some `seconds`: the number of moves to
// make of it, a beat each, and how far that is, a whole number of pixels a move.
function movesOf(n: number, seconds: number): { k: number; far: number } {
  const want = seconds / BEAT
  const cost = (k: number) => Math.abs(k - want) + 2 * Math.abs(Math.round(n / k) * k - n)
  const k = Array.from({ length: n }, (_, i) => i + 1).reduce((best, at) => (cost(at) < cost(best) ? at : best), 1)
  return { k, far: Math.round(n / k) * k }
}
const PACE: Record<string, number> = { fall: 1.2, snow: 9, rain: 1.2, sand: 3.4 }
// The same for the starts and lengths written on a scene's own parts.
const partsOnBeat = (svg: string) =>
  svg
    .replace(/calc\(var\(--t\) - ([\d.]+)s\)/g, (_, s: string) => `calc(var(--t) - ${time(beats(Number(s), 0))})`)
    .replace(/class="dz-(fall|snow|rain|sand)"([^>]*?) style="([^"]*)"/g, (all, cls: string, place: string, style: string) => {
      const n = Number(/--(?:fall|go):([\d.]+)px/.exec(style)?.[1] ?? 0)
      if (n < 1) return all
      const { k, far } = movesOf(Math.round(n), Number(/animation-duration:([\d.]+)s/.exec(style)?.[1] ?? PACE[cls]))
      const rest = style.replace(/;?animation-(?:duration|timing-function):[^;]*/g, '').replace(/(--(?:fall|go)):[\d.]+px/, `$1:${far}px`)
      return `class="dz-${cls}"${place} style="${rest};animation-timing-function:steps(${k});animation-duration:${time(k)}"`
    })

// Each loop costs a little on every frame however small a thing it moves, so
// drops, sparks and puffs drawn side by side share theirs: they start at one of
// two or three moments, and all that move alike at one moment move as one group.
const LASTS = new Map(LOOPS.map(([cls, , t]) => [cls, Number.parseFloat(t)] as const))
const SPECK = /<rect class="dz-([\w-]+)((?: [\w-]+)*)"([^>]*?) style="animation-delay:calc\(var\(--t\) - ([\d.]+)s\)([^"]*)"\/>/g
const RUN = /(?:<rect class="dz-[^"]*"[^>]*? style="animation-delay:calc\(var\(--t\) - [\d.]+s\)[^"]*"\/>){2,}/g
const inGroups = (svg: string) =>
  svg.replace(RUN, run => {
    const specks = [...run.matchAll(SPECK)]
    const starts = specks.length > 5 ? 3 : 2
    const groups = new Map<string, string>()
    for (const [, cls, more, place, delay, style] of specks) {
      const lasts = Number(/animation-duration:([\d.]+)s/.exec(style!)?.[1] ?? LASTS.get(cls!) ?? 2)
      const at = (Math.floor(((Number(delay) % lasts) / lasts) * starts) * lasts) / starts
      const head = `<g class="dz-${cls}${more}" style="animation-delay:calc(var(--t) - ${time(beats(at, 0))})${style}">`
      groups.set(head, `${groups.get(head) ?? ''}<rect${place}/>`)
    }
    return [...groups].map(([head, rects]) => `${head}${rects}</g>`).join('')
  })

export const SCENE_CSS = onBeat(`
${LOOPS.map(([c, f, t]) => `.dz-${c}{animation:dz-${f} ${t} steps(1) var(--t) infinite}`).join('')}${RAF('r', 3, 0.6)}${RAF('q', 4, 1.6)}
.dz-fall,.dz-snow,.dz-rain{animation:dz-fall 1.2s steps(6) var(--t) infinite}.dz-snow{animation-duration:9s;animation-timing-function:steps(45)}.dz-rain{animation-duration:1.2s}
.dz-sand{animation:dz-sand 3.4s steps(17) var(--t) infinite}.dz-cloud{animation:dz-cloud 64s steps(40) var(--t) infinite alternate}
.dz-slow{animation-duration:0.8s}.dz-slow2{animation-duration:7.2s}.dz-slow3{animation-duration:2.4s}.dz-slow4{animation-duration:4.8s}
${ONCE.map(([c, f, t, at]) => `.dz-${c}{animation:dz-${f} ${t} steps(1) calc(${at}) both}`).join('')}
${BRIEF.map(([c, f, t, at]) => `.dz-${c}{opacity:0;animation:dz-${f} ${t} steps(1) calc(${at}) forwards}`).join('')}
.dz-lost{animation:dz-fade 0.9s steps(1) calc(0.35s - var(--a,9000ms)) both}
.dz-k{animation-delay:calc(0.22s - var(--k))}.dz-b{animation-delay:calc(0.22s - var(--b))}
@keyframes dz-on{0%{opacity:1}50%{opacity:0}}@keyframes dz-off{0%{opacity:0}50%{opacity:1}}@keyframes dz-one3{0%{opacity:1}33.34%{opacity:0}}@keyframes dz-one4{0%{opacity:1}25%{opacity:0}}
@keyframes dz-glow{0%{opacity:0.6}25%{opacity:0.8}50%{opacity:1}75%{opacity:0.8}}@keyframes dz-pulse{0%{opacity:0.5}25%{opacity:0.75}50%{opacity:1}75%{opacity:0.75}}
@keyframes dz-twinkle{0%{opacity:0.15}30%{opacity:0.5}50%{opacity:1}70%{opacity:0.5}}@keyframes dz-eyes{0%{opacity:0}30%{opacity:1}44%{opacity:0}47%{opacity:1}62%{opacity:0}}
@keyframes dz-fade{0%{opacity:1}55%{opacity:0.7}75%{opacity:0.35}100%{opacity:0}}@keyframes dz-blip{0%{opacity:1}60%{opacity:0.6}100%{opacity:0}}
@keyframes dz-fall{to{transform:translateY(var(--fall,12px))}}@keyframes dz-sand{to{transform:translateX(var(--go,120px))}}@keyframes dz-cloud{from{transform:translateX(-14px)}to{transform:translateX(26px)}}
@keyframes dz-swing{0%{transform:none}14%{transform:translate(-2px,-3px)}44%{transform:scale(1,-1)}72%{transform:none}100%{transform:none}}
${[
  film('br', [[0, 0], [50, 0, 1]]), film('hd', [[0, 0], [72, 0, 1]]), film('bob', [[0, 0], [50, 0, -1]]), film('float', [[0, 0], [25, 0, -1], [50, 0, -2], [75, 0, -1]]),
  film('ember', [[0, 0, 0, 0.9], [25, 0, -1, 0.9], [45, 0, -2, 0.7], [62, 0, -3, 0.5], [78, 0, -4, 0.3], [90, 0, -5, 0]]),
  film('rise', Array.from({ length: 16 }, (_, i): Stop => [i * 6.25, [0, 0, 1, 1, 1, 2, 2, 1, 1, 0, 0, -1, -1, 0, 0, 0][i]!, -i, i === 0 ? 0 : i < 9 ? 0.9 : i < 13 ? 0.5 : 0.2])),
  film('dust', Array.from({ length: 10 }, (_, i): Stop => [i * 10, i, -i, i === 0 || i === 9 ? 0 : i < 6 ? 0.4 : 0.2])),
  film('glint', [[0, -1, 0, 0], [30, 0, 0, 0.5], [50, 0, 0, 0.9], [70, 1, 0, 0.5]]),
  film('drip', [[0, 0, 0, 1], [30, 0, 1], [48, 0, 2], [60, 0, 3], [70, 0, 4], [78, 0, 6], [86, 0, 8, 0.5], [94, 0, 9, 0]]),
  film('steam', Array.from({ length: 10 }, (_, i): Stop => [i * 10, i >> 2, -i, i === 0 ? 0 : i < 5 ? 0.35 : i < 8 ? 0.2 : 0.08])),
  film('leaf', Array.from({ length: 25 }, (_, i): Stop => [i * 4, -[0, 1, 3, 5, 8, 10, 11, 12, 12, 12, 11, 11, 12, 13, 15, 17, 20, 22, 23, 24, 24, 24, 25, 26, 28][i]!, Math.round(i * 1.1), i === 0 || i === 24 ? 0 : 1])),
  film('comet', [[0, 0, 0, 0], [80, 0, 0, 1], [82, -8, 3], [84, -16, 6], [86, -24, 9, 0.8], [88, -32, 12, 0.5], [90, -40, 15, 0.3], [92, -48, 18, 0]]),
  film('wander', [[0, 0, 0, 0.2], [12, 1, -1, 0.5], [24, 2, -2, 1], [36, 3, -2], [48, 3, -3, 0.6], [60, 2, -4, 0.3], [72, 1, -4, 0.8], [84, 0, -3, 1], [94, 0, -1, 0.5]]),
  film('near', [[0, 0], [12, 1], [25, 1, -1], [37, 2, -1], [50, 2, -2], [62, 2, -1], [75, 1, -1], [87, 1]]), film('away', [[0, 0], [15, -1], [30, -1, 1], [45, -2, 1], [60, -1, 1], [75, -1], [90, 0, -1]]),
  film('spark', [[0, 0, 0, 1], [25, part('x', 0.25), 1], [50, part('x', 0.5), 3], [75, part('x', 0.75), 6, 0.5], [95, 'var(--x)', 8, 0]]),
  film('cart', [[0, -3], [22, -2], [26, -1], [30, 0], [34, 1], [38, 2], [42, 3], [72, 2], [76, 1], [80, 0], [84, -1], [88, -2], [92, -3]]),
  film('pendulum', [[0, -1], [25, 0], [50, 1], [75, 0]]), film('poke', [[0, 0], [58, 2], [68, -3], [80, -1], [90, 0]]), film('crawl', [[0, 0], [50, 1], [75, 1, -1]]),
  film('lunge', [[0, 0], [8, -2], [18, -3], [28, part('d', 0.2), -3], [33, part('d', 0.6), -5], [38, part('d', 0.8), -3], [43, 'var(--d)'], [64, part('d', 0.8), -2], [72, part('d', 0.6), -3], [80, part('d', 0.4), -3], [88, part('d', 0.2), -1], [96, 0], [100, 0]]),
  film('glide', [[0, 0], [8, -2], [18, -3], [28, part('d', 0.2)], [33, part('d', 0.6)], [38, part('d', 0.8)], [43, 'var(--d)'], [64, part('d', 0.8)], [72, part('d', 0.6)], [80, part('d', 0.4)], [88, part('d', 0.2)], [96, 0], [100, 0]]),
  film('pounce', [[0, 0], [8, 2], [18, 3], [28, part('d', -0.2), -3], [33, part('d', -0.6), -5], [38, part('d', -0.8), -3], [43, part('d', -1)], [62, part('d', -0.8), -2], [70, part('d', -0.6), -3], [79, part('d', -0.4), -3], [88, part('d', -0.2), -1], [96, 0], [100, 0]]),
  film('heft', [[0, 0], [14, -2, -3], [44, 0], [100, 0]]), film('kick', [[0, -3, -1], [22, -2, -1], [44, -1], [68, 0], [100, 0]]), film('brace', [[0, -1], [68, 0], [100, 0]]), film('jab', [[0, 0], [12, -2], [24, -3], [38, 3], [43, 5], [62, 3], [76, 1], [88, 0], [100, 0]]),
  film('quake', [[0, 1, 1], [25, -1], [50, 1, -1], [75, 0, 1], [100, 0]]), film('enter', Array.from({ length: 13 }, (_, i): Stop => [i === 12 ? 100 : i * 8, 12 - i, 0, i === 0 ? 0 : i < 3 ? 0.4 : i < 6 ? 0.7 : 1])),
  film('pellet', [[0, 0, 0, 1], [25, part('x', 0.25), part('y', 0.25)], [50, part('x', 0.5), part('y', 0.5)], [75, part('x', 0.75), part('y', 0.75), 1], [100, 'var(--x)', 'var(--y)', 0]]),
  film('shell', [[0, 0, 0, 1], [12, -1, -3], [24, -2, -5], [36, -4, -6], [48, -5, -5], [60, -7, -2], [72, -8, 3], [84, -9, 8, 1], [100, -10, 11, 0]]),
  film('slash', [[0, -3, 0, 1], [25, -1, 0, 1], [50, 1, 0, 0.7], [75, 2, 0, 0.3], [100, 3, 0, 0]]),
  film('bit', [[0, 0, 0, 1], [10, part('x', 0.25), part('y', 0.25)], [24, part('x', 0.5), part('y', 0.5)], [45, part('x', 0.75), part('y', 0.75), 1], [72, 'var(--x)', 'var(--y)', 0.6], [100, 'var(--x)', 'var(--y)', 0]]),
  film('coin', [[0, 0, 0, 1], [8, part('x', 0.25), -4], [16, part('x', 0.25), -7], [26, part('x', 0.5), -9], [40, part('x', 0.5), -8], [52, part('x', 0.75), -5], [64, part('x', 0.75), 0], [74, 'var(--x)', 5], [84, 'var(--x)', 10, 1], [100, 'var(--x)', 12, 0]]),
].join('')}
@keyframes dz-shake{0%{filter:brightness(3) saturate(0.2);transform:translateX(2px)}25%{filter:none;transform:translateX(-1px)}50%{transform:translateX(1px)}75%{transform:none}100%{transform:none}}
@keyframes dz-hurt{0%{filter:brightness(2.6);transform:translateX(-2px)}30%{filter:none;opacity:0.3}50%{opacity:1}65%{opacity:0.3}80%{opacity:1;transform:none}100%{transform:none}}
@media (prefers-reduced-motion:reduce){[class^="dz-"]{animation:none!important}.dz-slash,.dz-bit,.dz-coin,.dz-pillar,.dz-flash,.dz-pellet,.dz-shell,.dz-wave,.dz-lost,.dz-fb,.dz-wb,.dz-r1,.dz-r2,.dz-q1,.dz-q2,.dz-q3,.dz-rain,.dz-snow,.dz-sand,.dz-leaf,.dz-comet,.dz-eyes{display:none}}
`)

// The part of it that `svg` uses. The app checks and reads a picture's styles
// again each time the picture changes, and most scenes use a third of these.
const RULES = [...SCENE_CSS.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\}/g, '').matchAll(/(@keyframes ([\w-]+)\{(?:[^{}]*\{[^{}]*\})*\})|([^{}@]+)\{([^{}]*)\}/g)]
const REDUCED = /@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\}/.exec(SCENE_CSS)?.[0] ?? ''
export function cssFor(svg: string): string {
  const used = new Set([...svg.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1]!.split(' ')))
  const rules = RULES.filter(r => r[3] !== undefined && [...r[3].matchAll(/\.([\w-]+)/g)].some(c => used.has(c[1]!))).map(r => `${r[3]!.trim()}{${r[4]!}}`)
  const films = new Set(rules.flatMap(r => [...r.matchAll(/animation:([\w-]+)/g)].map(m => m[1]!)))
  return rules.join('') + RULES.filter(r => r[2] !== undefined && films.has(r[2])).map(r => r[1]!).join('') + REDUCED
}

// One upgrade as it looks at a level, centered in a square of `side` art pixels.
export function gearArt(id: Gear, level: number, side: number): string {
  const tier = tierOf(level)
  const mid = (w: number, h: number, art: string, dx = 0, dy = 0) => `<g transform="translate(${Math.floor((side - w) / 2) + dx} ${Math.floor((side - h) / 2) + dy})">${art}</g>`
  switch (id) {
    case 'blade':
      return mid(16, 16, bladeArt(tier), 1, 14)
    case 'armor': {
      const look = heroLook(tier)
      const up = look.tall ?? 0
      const held = look.style === 'gun' ? place(look.hand[0], look.hand[1], gunArt(1)) : ''
      return mid(look.style === 'gun' ? 24 : 19, 21 + up, heroArt(tier) + held + armsArt(tier), look.style === 'blade' ? 2 : 1, up)
    }
    case 'coin': {
      const g = heap(tier)
      return mid(g.w, g.h, g.svg)
    }
    case 'eye':
      return mid(11, 7, eyeArt(tier))
    case 'familiar': {
      const p = petArt(Math.max(1, tier))
      return mid(p.w, p.h, p.svg)
    }
    case 'mine': {
      const m = mine(Math.max(1, tier), side)
      return mid(m.w, m.h, m.svg)
    }
  }
}
