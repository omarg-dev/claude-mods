// Everyone in the dungeon: heroes, their weapons and pets, the monsters of each
// area and its boss. The same file sits in the delve mod and in session-twin:
// keep them identical.
import { C, Pix, figure } from './ink'
import type { Figure, Grid, Pal, Part } from './ink'

// ---------- people ----------
// One build for all: a big head, a slim body, bent arms, two legs apart. A
// figure stands in 16 by 21 pixels and looks to the right.

const LEGS: Grid = ['.......6676.....', '......667.66....', '......67..67....', '......888.888...']
const CROUCH: Grid = ['.....66666766...', '....667...667...', '....888...888...']
// Arms: one forward with a sword, both forward, one up, both low.
const HOLD: Grid = ['.......nn.......', '.....2133311....', '....21344312....', '....12.34432.hh.', '....12.333.211..', '....hh.5y55.....']
const THRUST: Grid = ['.......nn.......', '......133331....', '.....13443111hh.', '.....1344322.hh.', '......2333......', '.......5y55.....']
const RAISE: Grid = ['.......nn...11..', '.....21333112...', '....2134431.....', '....12.3443.....', '....12.333......', '....hh.5y55.....']
const LOW: Grid = ['.......nn.......', '.....2133311....', '....21344312....', '...12..344.12...', '...hh..333..hh..', '.......5y55.....']

const H_TURBAN: Grid = ['', '......WWWWW.....', '....WWWWWWWWW...', '...WWGWWWWWWWW..', '...WGGWWWGGGWW..', '...GGWWWGGWWWG..', '....GGGGGGGGG...', '.....baaaaaa....', '.....baakaka....', '.....baakaka....', '......baaaa.....']
const PLUME: Grid = ['...YYYYYY...', '.YYYooYYYY..', 'YYoo....YY..', 'Yoo.........', 'YYo.........', '.Y..........', '.Y..........']
const CAPE: readonly [number, number][] = [[2, 5], [1, 5], [1, 5], [0, 6], [0, 6], [-1, 7], [-1, 7], [-2, 7], [-2, 6], [-2, 5]]
const cape = (a: string, b: string, sway: number) => (c: Pix) => {
  CAPE.forEach(([i, w], j) => {
    const x = i - (j > 5 ? sway : 0)
    c.put(x, 11 + j, a, w)
    c.put(x + w - 2, 11 + j, b, 2)
    if (j > 3 && j % 3) c.put(x + 2, 11 + j, b)
  })
}
const swayed = (a: string, b: string): Part[] => [['dz-fa', cape(a, b, 0)], ['dz-fb', cape(a, b, 1)]]

// The wanderer: a blue tunic, a sash, loose trousers.
const WANDERER: Pal = { 1: '#26305e', 2: '#34508f', 3: '#3f74bf', 4: '#5f9fe6', 5: '#9fd0ff', 6: '#484a77', 7: '#6a6ea6', 8: '#4a2f3a', f: '#f8b57e' }
const W_HEAD: Grid = [...H_TURBAN.slice(0, 7), '.....bbbbbbb....', '.....baaafff....', '.....baaffff....', '......baaff.....']
const W_BODY: Grid = ['....2334443322......', '...234454443443.....', '...2343345443343....', '...122.344432.......', '...aab.334432.......', '......YYoYYo........', '.....6677.667.......']
const W_LEGS: Grid = ['.....667...677......', '....667.....677.....', '....667.....667.....', '....8888....8888....']
const W_ARM: Grid = ['.344......', '.2344.....', '..2334aa..', '...22.aab.']

// The knights: one suit of plate, 1 to 5 from its shadow to its shine, 6 to 9
// the same for the shoulders, t and T the cloth.
const K_BODY: Grid = ['...7887.....7887....', '..789987...7899876..', '..6788345543678876..', '..12232345543221....', '..122.2344432.......', '..344.1233321.......', '..233.tYyYTt........', '.....33tTTt443......']
const K_LEGS: Grid = ['.....344tT.2443.....', '....2343....2443....', '....1232....1232....', '....23443...23443...']
const K_ARM: Grid = ['.6788.....', '.23443....', '..223444..', '....34554.', '.....233..']
const K_HELM: Grid = ['.......34445........', '.....3344444455.....', '....233444444455....', '....22334444YYYY....', '....223344kekkek....', '....2233444k4k4k....', '....122333344443....', '.....1223333433.....', '......11222233......']
const R_HELM: Grid = ['.......34445........', '.....3344444455.....', '....233444444455....', '....YYYYYYYYyyyy....', '....2233kkkkkkk4....', '....2233kkkkkkk4....', '....2233kkkkkkk4....', '....1223kkkkkkk3....', '.....YYYYYYYYyy.....', '......11222233......']
const V_HELM: Grid = ['..h...........h.....', '..hh.........hh.....', '...hH.......Hh......', '...hHH34445HHh......', '.....3344444455.....', '....233444444445....', '....2233kkkkkkk4....', '....2233kkkkkkk4....', '....2233kkkkkkk4....', '....1223kkkkkkk3....', '.....122k3k3k33.....', '......11222233......']
const STEEL: Pal = { 1: '#3c4260', 2: '#5d6888', 3: '#8898b0', 4: '#bccbd6', 5: '#ffffff', 6: '#5d6888', 7: '#8898b0', 8: '#c4d3dc', 9: '#ffffff', t: '#9e4539', T: '#f79617', k: '#1c1626', e: '#1c1626' }
const PEARL: Pal = { 1: '#6c6788', 2: '#a19dbc', 3: '#d3d6e4', 4: '#f3f5fa', 5: '#ffffff', 6: '#b0612a', 7: '#e8952e', 8: '#fbc15a', 9: '#fff0a0', t: '#8c1b35', T: '#e83b3b', k: '#1c1626' }
const VOID: Pal = { 1: '#2a1a3c', 2: '#432a60', 3: '#63408c', 4: '#8a5cb8', 5: '#c79cf0', 6: '#432a60', 7: '#7a48b0', 8: '#a874e8', 9: '#ecd8ff', t: '#6e1236', T: '#c22c50', k: '#120a1c', h: '#e0c8ff', H: '#9a6cd8' }

// The soldier: squared up behind his shotgun, boots planted, gold on his cap.
const TROOPER: Pal = { 1: '#1b1c3e', 2: '#2c3064', 3: '#414888', 4: '#626bb4', 5: '#8a94d6', m: '#6e2c4c', a: '#cf8660', b: '#96543a', F: '#ffd0a8', f: '#e8a47c', M: '#8f4a3c', w: '#c9c4dc', e: '#1a1020' }
const T_HEAD: Grid = ['.....3444444........', '....344444445Y......', '....33333333YyY.....', '....222222222Y22....', '....22111111111111..', '....22bb11bb111.....', '....2baaaffFFF......', '....bafFFFFFFF......', '.....bfFFFFFF.......', '......bffFFF........']
const T_BODY: Grid = ['....3443333443......', '...344322345443.....', '...34443222344......', '....2343322334......', '....233222233.......', '.....2233332........', '.....mmmmYym........']
const T_LEGS: Grid = ['.....2332433........', '.....233.334........', '....223...234.......', '....111...111.......', '...1111...11111.....']
const T_REAR: Grid = ['.34.....', '2344....', '.2334WW.', '..223WWw', '.....ww.']
const T_FORE: Grid = ['3.......', '344.....', '.3344WW.', '..233WWw', '.....ww.']

// The athlete: a dark tank top, bare arms, orange pants, hair to his neck.
const ATHLETE: Pal = { 1: '#a8623f', 2: '#d18a5c', 3: '#f0b684', 4: '#ffd9ae', H: '#1d1524', i: '#46344f', j: '#6b5070', t: '#26222f', T: '#3d3848', u: '#5b5468', o: '#e06a1a', O: '#fb8f24', y: '#ffbb52', b: '#a84416', e: '#1d1524', s: '#8f8aa3' }
const A_HEAD: Grid = ['......HHHHHH........', '....HHiijiHHHH......', '...HijiiHHiiHHH.....', '..HHiiHHH3HHi3H.....', '..HHiHHH343H343.....', '..HHiHH22222233.....', '..HHiHH22333444.....', '..HHiHH23344443.....', '..HiHHH.1233432.....', '...HHi...12221......', '...H.H...123........']
const A_BODY: Grid = ['....234TuuT43.......', '...2344TuuT444......', '..24443TTuuT443.....', '..2443tTTTuT32......', '..134.tTTTuT........', '...134.tTTT.........', '...234booOOo........', '....33boOyOOo.......']
const A_LEGS: Grid = ['.....boO..oOy.......', '....boO....oOO......', '....bbo....boO......', '...WWWs....WWWs.....', '..WWWWs....WWWWW....']
const A_ARM: Grid = ['......44..', '.....4433.', '34...3442.', '443.34321.', '.3444432..', '..22332...']

export type Style = 'blade' | 'gun' | 'fist'
type Look = { hand: readonly [number, number]; parts: readonly Part[]; style: Style; front?: readonly Part[]; tall?: number }
const knight = (helm: Grid, y: number, pal: Pal, back: readonly Part[] = []): Look => ({
  hand: [15, 14], style: 'blade', tall: 1,
  parts: [...back, ['', c => c.spr(K_LEGS, -1, 17, pal)], ['dz-br', c => c.spr(K_BODY, -1, 9, pal)], ['dz-hd', c => c.spr(helm, -1, y, pal)]],
  front: [['', c => c.spr(K_ARM, 10, 11, pal)]],
})
const plume = (pal: Pal, x = 0, y = 0): Part[] => [['dz-hd', c => c.spr(PLUME, x, y, pal)], ['dz-wag', c => { c.put(x, y + 5, pal.Y ?? 'Y'); c.put(x, y + 6, pal.Y ?? 'Y'); c.put(x + 1, y + 7, pal.o ?? 'o') }]]

const SIEGE = knight(K_HELM, 1, { 1: '#4a1626', 2: '#7c2233', 3: '#ae2f3a', 4: '#dc4a44', 5: '#ffb08c', 6: '#5d5a72', 7: '#8b8aa2', 8: '#c4c4d4', 9: '#ffffff', t: '#3a2a3a', T: '#5d4a5a', k: '#1c1626', e: '#ffee83' }, plume({ Y: 'g', o: 'p' }, -2, -1))

// The six looks of the hero, as armor levels up.
const HEROES: readonly Look[] = [
  {
    style: 'blade', hand: [15, 14],
    parts: [['', c => c.spr(W_LEGS, -1, 17, WANDERER)], ['dz-br', c => c.spr(W_BODY, -1, 10, WANDERER)], ['dz-hd', c => c.spr(W_HEAD, 0, 0, WANDERER)]],
    front: [['', c => c.spr(W_ARM, 10, 11, WANDERER)]],
  },
  {
    style: 'fist', tall: 1, hand: [17, 10],
    parts: [['', c => c.spr(A_LEGS, -1, 16, ATHLETE)], ['dz-br', c => c.spr(A_BODY, -1, 9, ATHLETE)], ['dz-hd', c => c.spr(A_HEAD, -1, -1, ATHLETE)]],
    front: [['', c => c.spr(A_ARM, 9, 8, ATHLETE)]],
  },
  {
    style: 'gun', tall: 1, hand: [8, 12],
    parts: [['', c => c.spr(T_LEGS, -1, 16, TROOPER)], ['dz-br', c => c.spr(T_BODY, -1, 9, TROOPER)], ['dz-hd', c => c.spr(T_HEAD, -1, -1, TROOPER)]],
    front: [['', c => { c.spr(T_REAR, 2, 10, TROOPER); c.spr(T_FORE, 10, 10, TROOPER) }]],
  },
  knight(K_HELM, 1, STEEL, plume({}, -2, -1)),
  knight(R_HELM, 0, PEARL, [...swayed('r', 'R'), ...plume({ Y: 'r', o: 'R' }, -2, -2)]),
  knight(V_HELM, -2, VOID, swayed('R', 'm')),
]
export const heroLook = (tier: number) => HEROES[tier] ?? HEROES[0]!
export const heroFigure = (tier: number): Figure => ({ w: 16, h: 21, parts: heroLook(tier).parts })
// The arms that go over what he holds, for the two who hold no blade.
export const heroArms = (tier: number): Figure => ({ w: 16, h: 21, parts: heroLook(tier).front ?? [] })

// ---------- weapons ----------
// Held up and to the right; 0 0 is the hand.

function sword(c: Pix, x: number, y: number, len: number, [edge, mid, dark]: readonly [string, string, string], guard: string, grip: string, isWide = false) {
  for (let i = 2; i < len; i++) {
    c.put(x + i, y - i, mid)
    if (i < len - 1 || isWide) c.put(x + i, y - i - 1, edge)
    if (i < len - 1) c.put(x + i + 1, y - i, dark)
    if (isWide && i < len - 2 && i > 2) c.put(x + i - 1, y - i - 1, edge)
  }
  for (let i = 0; i < 2; i++) c.put(x + i - 1, y - i + 1, grip)
  for (const [i, j] of [[2, 0], [3, 0], [1, -2], [1, -1], [2, -1]] as const) c.put(x + i, y + j, guard)
}
const BLADES: readonly { draw: (c: Pix) => void; glow?: string }[] = [
  { draw: c => { for (let i = -1; i < 7; i++) { c.put(i, -i, 'b'); c.put(i, -i - 1, 'a') } c.put(6, -8, 'a', 2, 2); c.put(7, -7, 'b') } },
  { draw: c => sword(c, 0, 0, 9, ['W', 'G', 'g'], 'b', 'B') },
  { draw: c => sword(c, 0, 0, 11, ['W', 'G', 'g'], 'Y', 'B', true) },
  { draw: c => { sword(c, 0, 0, 12, ['y', 'o', 'r'], 'D', 'k', true); c.put(12, -13, 'o'); c.put(8, -11, 'O'); c.put(5, -8, 'O') }, glow: '#ff8a3c' },
  { draw: c => { sword(c, 0, 0, 13, ['W', 'i', 'u'], 'G', 'U', true); c.put(4, -7, 'W'); c.put(9, -7, 'U') }, glow: '#7fe0ff' },
  { draw: c => { sword(c, 0, 0, 14, ['W', 'l', 'L'], 'M', 'z', true); c.put(6, -9, 'l'); c.put(10, -13, 'W'); c.put(10, -8, 'M') }, glow: '#c78bff' },
]
export const bladeGlow = (tier: number) => BLADES[tier]?.glow
export function blade(tier: number): string {
  const c = new Pix(24, 24, 4, 18)
  ;(BLADES[tier] ?? BLADES[0]!).draw(c)
  return c.svg()
}

// What the weapon upgrade is in the soldier's hands: a shotgun, better each
// tier. 0 0 is the grip; the muzzle is at MUZZLE.
export const MUZZLE = [20, -1] as const
const GUNS: readonly (readonly [lit: string, steel: string, dark: string, wood: string, grain: string])[] = [
  ['#7f708a', '#4d4460', '#241c30', '#a8623a', '#6e3a28'], ['#c7dcd0', '#7f8aa0', '#3a3a52', '#a8623a', '#6e3a28'], ['#ffee83', '#c98a2e', '#5a3420', '#4a3a56', '#2e222f'],
  ['#ffd27a', '#fb6b1d', '#7a1f24', '#3e2a36', '#241420'], ['#ffffff', '#6ac8f5', '#3a5fb0', '#dfe8ff', '#8fa8d8'], ['#f0d8ff', '#a45cf0', '#4a2378', '#2e1c44', '#180c28'],
]
export function shotgun(tier: number): string {
  const c = new Pix(40, 16, 8, 8)
  const [lit, steel, dark, wood, grain] = GUNS[tier] ?? GUNS[0]!
  c.put(-6, 0, wood, 6, 2); c.put(-6, 2, wood, 4, 1); c.put(-6, 0, grain, 1, 4); c.put(-5, 3, grain, 2); c.put(-2, 2, grain, 2)
  c.put(0, -2, steel, 6, 4); c.put(0, -2, lit, 6); c.put(0, 1, dark, 6); c.put(2, 0, dark, 2)
  c.put(6, -2, lit, 13); c.put(6, -1, steel, 13); c.put(6, 0, dark, 11)
  c.put(9, 0, wood, 6, 2); c.put(9, 1, grain, 6); for (const i of [10, 12, 14]) c.put(i, 0, grain)
  c.put(18, -3, steel); c.put(19, -2, dark, 1, 2)
  if (tier >= 2) { c.put(1, -3, lit, 4); c.put(6, 1, steel, 3) }
  if (tier >= 3) for (const i of [7, 10, 13, 16]) c.put(i, -2, '#ffffff')
  if (tier >= 5) { c.put(17, -3, lit, 2); c.put(3, 0, '#ffffff', 2) }
  return c.svg()
}

// And on the athlete: wraps, then knuckles, then the power showing. 0 0 is the
// middle of his fist.
export function fists(tier: number): string {
  if (tier < 3) {
    const c = new Pix(12, 12, 6, 6)
    const [a, b] = ([['#ead9dd', '#b3a5bb'], ['#e4f2ec', '#8a96a8'], ['#ffee83', '#d98a24']] as const)[tier]!
    c.put(-1, -2, a, 3, 2); c.put(-1, 0, b, 3, 1); if (tier > 0) c.put(2, -2, a, 1, 3); if (tier > 1) { c.put(-2, 1, b, 3); c.put(0, -3, a, 2) }
    return c.svg()
  }
  const pal: Pal = tier === 3 ? {} : tier === 4 ? BLUE : { o: 'L', O: 'M', Y: 'l', y: 'W' }
  return figure({ w: 7, h: 7, parts: [...fire(-3, -6, pal), ['', c => { c.put(-1, -2, tier === 3 ? 'y' : 'W', 3, 3); c.put(0, -1, tier === 3 ? 'Y' : tier === 4 ? 'i' : 'l', 2, 2) }], ...(tier === 5 ? fire(-6, -4, { o: 'M', O: 'z', Y: 'L', y: 'l' }) : [])] })
}

// ---------- pets ----------

const flap = (up: Grid, down: Grid, x: number, y: number, pal: Pal = {}, dy = 0): Part[] => [['dz-wa', c => c.spr(up, x, y, pal)], ['dz-wb', c => c.spr(down, x, y + dy, pal)]]
const WISP_A: Grid = ['...e....', '..qe....', '..qqe...', '.qssqe..', '.qKsKq..', '.eqqqe..', '..eee...']
const WISP_B: Grid = ['....e...', '...qe...', '..qqe...', '.qssqe..', '.qKsKq..', '.eqqqe..', '..eee...']
const PUP: Grid = ['..L...L..', '..LLLLL..', '.LLLLLLL.', '.LyLLLyL.', '.LLLLLLL.', '..LWLWL..', '...LLL...']
const PUP_UP: Grid = ['l...........l', 'Ll.........lL', 'LLl.......lLL', 'MLL.......LLM', 'M.M.......M.M']
const PUP_DOWN: Grid = ['LLL.......LLL', 'MLLL.....LLLM', 'MMl.......lMM', 'Ml.........lM']
const DRAKE: Grid = ['.........T.T....', '.........eeee...', '........eeeKeq..', '........eeeeeeq.', '.......eeeqTT...', '......eeeq......', 'q....eeeqqs.....', 'ee..eeeeqss.....', '.eeeeeeEqs......', '..EEee.Ee.......', '.......oo.......']
const WING_UP: Grid = ['..E.....', '..EE....', '..QEE...', '..QEEE..', '...QEEe.', '....QEEe']
const WING_DOWN: Grid = ['....EEEe', '..EEEEe.', 'QEEEEE..', 'QQEEE...', '.Q.Q....']
const DRAGON: Grid = ['...........T..T.', '..........rrrr..', '.........rrryrr.', '........rrrrrrrr', '.......rrrrTTT..', '......rrrr......', 'r....rrrrYY.....', 'Rr..RrrrrYY.....', '.RrrrrrrRYy.....', '..RRrrr.Rr......', '....oo..oo......']
const starry: Pal = { r: '#e9dcff', R: '#a98be8', m: '#6f58c4', T: 'Y', y: '#5a3fd0', Y: 'W', o: 'Y' }
const bigWing: Pal = { E: 'R', Q: 'm', e: 'r' }
const starWing: Pal = { E: '#a98be8', Q: '#6f58c4', e: '#e9dcff' }
const PETS: readonly (Figure & { glow?: string })[] = [
  { w: 8, h: 7, parts: [['dz-fa', c => c.spr(WISP_A, 0, 0)], ['dz-fb', c => c.spr(WISP_B, 0, 0)]], glow: '#63d6a0' },
  { w: 8, h: 7, parts: [['dz-fa', c => c.spr(WISP_A, 0, 0)], ['dz-fb', c => c.spr(WISP_B, 0, 0)]], glow: '#63d6a0' },
  { w: 13, h: 8, parts: [...flap(PUP_UP, PUP_DOWN, 0, 0, {}, 3), ['', c => c.spr(PUP, 2, 1)]] },
  { w: 16, h: 11, parts: [...flap(WING_UP, WING_DOWN, 0, 0, {}, 4), ['', c => c.spr(DRAKE, 0, 0)]] },
  { w: 16, h: 11, parts: [...flap(WING_UP, WING_DOWN, 0, 0, bigWing, 4), ['', c => c.spr(DRAGON, 0, 0)]], glow: '#ff8a3c' },
  { w: 16, h: 11, parts: [...flap(WING_UP, WING_DOWN, 0, 0, starWing, 4), ['', c => c.spr(DRAGON, 0, 0, starry)]], glow: '#d8c8ff' },
]
export const pet = (tier: number) => PETS[tier] ?? PETS[1]!

// ---------- monsters ----------
// Drawn looking to the left unless they say `isRight`, which turns them round.

export type Beast = Figure & { name: string; isRight?: boolean; fly?: number }

const FLAME_A: Grid = ['...o...', '..oo...', '..oYo..', '.oYYo..', '.oYyYo.', 'OoyyYoO', '.OooooO']
const FLAME_B: Grid = ['....o..', '...oo..', '..oYo..', '..oYYo.', '.oYyYo.', 'OoYyyoO', '.OooooO']
const fire = (x: number, y: number, pal: Pal = {}): Part[] => [['dz-fa', c => c.spr(FLAME_A, x, y, pal)], ['dz-fb', c => c.spr(FLAME_B, x, y, pal)]]
const BLUE: Pal = { o: 'u', O: 'U', Y: 'i', y: 'W' }

type Kit = { head: Grid; out: Pal; arms?: Grid; legs?: Grid; drop?: number; back?: readonly Part[]; hold?: readonly Part[]; front?: readonly Part[]; headPal?: Pal }
// Someone built like the hero, in any pose, on the monsters' side.
function person(name: string, k: Kit): Beast {
  const d = k.drop ?? 0
  const legs = k.legs ?? LEGS
  return {
    name, w: 16, h: 21, isRight: true,
    parts: [
      ...(k.back ?? []),
      ['', c => c.spr(legs, 0, 21 - legs.length, k.out)],
      ...(k.hold ?? []),
      ['dz-br', c => c.spr(k.arms ?? HOLD, 0, 11 + d, k.out)],
      ...(k.front ?? []),
      ['dz-hd', c => c.spr(k.head, 0, d, { ...k.out, ...k.headPal })],
    ],
  }
}

// What they carry; 0 0 is the hand, pointing right.
const at = (x: number, y: number, draw: (c: Pix, x: number, y: number) => void, cls = 'dz-br'): Part => [cls, c => draw(c, x, y)]
const iron = (c: Pix, x: number, y: number) => sword(c, x, y, 9, ['W', 'G', 'g'], 'b', 'B')
const scimitar = (c: Pix, x: number, y: number) => {
  for (const [i, j] of [[1, -1], [2, -2], [3, -3], [4, -4], [5, -5], [5, -6], [6, -7], [6, -8], [6, -9], [5, -10]] as const) { c.put(x + i, y + j, 'g', 2); c.put(x + i, y + j, 'W') }
  c.put(x - 1, y, 'Y', 3, 2)
}
const dagger = (c: Pix, x: number, y: number) => { c.put(x, y, 'B'); c.put(x + 1, y - 1, 'Y'); c.put(x + 1, y + 1, 'Y'); c.put(x + 1, y, 'o'); c.put(x + 2, y, 'G', 4); c.put(x + 2, y + 1, 'g', 3); c.put(x + 6, y, 'W') }
const spear = (c: Pix, x: number, y: number) => { c.put(x - 11, y, 'B', 21); c.put(x - 11, y, 'b', 6); c.put(x + 9, y - 1, 'g', 2, 3); c.put(x + 11, y, 'W', 3); c.put(x + 11, y - 1, 'G', 1, 1) }
const bow = (c: Pix, x: number, y: number) => {
  for (const [i, j] of [[0, -7], [1, -6], [2, -5], [3, -4], [3, -3], [4, -2], [4, -1], [4, 0], [4, 1], [4, 2], [3, 3], [3, 4], [2, 5], [1, 6], [0, 7]] as const) c.put(x + i, y + j, Math.abs(j) < 3 ? 'a' : 'b')
  for (let j = -6; j < 7; j++) c.put(x - Math.round((6 - Math.abs(j)) / 2), y + j, 'T')
  c.put(x - 3, y, 'T', 11); c.put(x + 8, y - 1, 'G', 1, 3); c.put(x + 9, y, 'W')
}
const axe = (c: Pix, x: number, y: number) => { for (let i = -3; i < 9; i++) c.put(x + (i >> 1), y - i, i % 3 ? 'b' : 'B'); c.put(x + 5, y - 10, 'G', 4, 6); c.put(x + 9, y - 11, 'W', 1, 8); c.put(x + 4, y - 8, 'g', 1, 3); c.put(x + 1, y - 8, 'g', 2, 2) }
const pick = (c: Pix, x: number, y: number) => { for (let i = -3; i < 8; i++) c.put(x + (i >> 1), y - i, 'b'); c.put(x - 1, y - 8, 'g', 9); c.put(x + 7, y - 7, 'G', 2); c.put(x + 9, y - 6, 'W'); c.put(x - 2, y - 7, 'g', 2) }
const raygun = (c: Pix, x: number, y: number) => { c.put(x - 1, y - 1, 'D', 6, 2); c.put(x, y + 1, 'd', 2, 2); c.put(x + 1, y - 2, 'e', 3); c.put(x + 5, y - 2, 'G', 1, 4); c.put(x + 6, y - 1, 'q', 1, 2) }
const scythe = (c: Pix, x: number, y: number) => { for (let i = -7; i < 13; i++) c.put(x + (i > 6 ? 1 : 0), y - i, i % 4 ? 'N' : 'n'); for (const [i, j, w] of [[1, -14, 7], [4, -13, 7], [8, -12, 4], [10, -11, 3], [11, -10, 2], [12, -9, 1]] as const) { c.put(x + i, y + j, 'l', w); c.put(x + i, y + j, 'W', Math.max(1, w - 3)) } }
const torch = (x: number, y: number): Part[] => [at(x, y, (c, a, b) => { for (let i = -2; i < 6; i++) c.put(a + (i > 2 ? 1 : 0), b - i, 'b'); c.put(a, b - 6, 'g', 3) }), ...fire(x - 2, y - 13)]
const ring = (c: Pix, x: number, y: number) => { for (let j = -5; j <= 5; j++) for (let i = -4; i <= 4; i++) { const q = (i * i) / 18 + (j * j) / 28; if (q <= 1) c.put(x + i, y + j, q > 0.62 ? (i < 0 ? 'b' : 'O') : (i + j) % 4 === 0 ? 'z' : '#2c1622') } c.put(x - 1, y - 1, 'Y', 2, 2) }
const tower = (c: Pix, x: number, y: number, [a, b, d, e]: readonly [string, string, string, string] = ['r', 'R', 'm', 'Y']) => { c.put(x - 3, y - 7, d, 8, 15); c.put(x - 2, y - 8, d, 6, 17); c.put(x - 2, y - 7, b, 6, 15); c.put(x - 1, y - 6, a, 4, 13); c.put(x, y - 6, e, 2, 13); c.put(x - 2, y - 1, e, 6, 2); c.put(x + 4, y - 6, 'W', 1, 5) }
const shieldField = (x: number, y: number): Part => ['dz-pulse', c => { for (let j = -9; j <= 9; j++) { const w = Math.round(Math.sqrt(Math.max(0, 81 - j * j)) * 0.45); c.put(x + w, y + j, 'i', 1); c.put(x + w - 1, y + j, 'u', 1); if (j % 3 === 0) c.put(x + 1, y + j, 'U', Math.max(1, w - 2)) } }]

const SKULL: Grid = ['..hhhhh..', '.HhhhhhhW', 'Hhhhhhhhh', 'HhhhphhpH', 'HhhhphhpH', '.Hhhhhhhh', '..HHhHhH.']
const BONES: Grid = ['.......Hh.......', '.....Hhhhhh.....', '....hHphppHh....', '....h.Hhhh.hh...', '...Hh.phpp..hhh.', '...h...Hh.......', '...hH.Hhhhh.....', '......Hhh.......']
const BONES_AIM: Grid = ['.......Hh.......', '.....Hhhhhh.....', '....hHphpphhhhh.', '....h.Hhhh......', '...Hh.phpp......', '..hh...Hh.......', '......Hhhhh.....', '......Hhh.......']
const BONE_LEGS: Grid = ['.....Hh..Hh.....', '.....h....h.....', '.....H....H.....', '.....hh...hh....']
const bony = (name: string, body: Grid, hold: readonly Part[], front: readonly Part[] = [], over: readonly Part[] = []): Beast => ({
  name, w: 16, h: 19, isRight: true,
  parts: [...hold, ['', c => c.spr(BONE_LEGS, 0, 15)], ['dz-br', c => c.spr(body, 0, 7)], ...front, ['dz-hd', c => c.spr(SKULL, 3, 0)], ...over],
})
const rusty = (c: Pix, x: number, y: number) => { for (let i = 0; i < 10; i++) { c.put(x + i, y - 1 - i, 'B', 2); c.put(x + i, y - 2 - i, i > 7 ? 'a' : 'b') } c.put(x + 1, y - 1, 'o'); c.put(x - 1, y - 2, 'o'); c.put(x, y - 1, 'o') }

const BAT_BODY: Grid = ['.X...X.', '.XXXXX.', 'XXXXXXX', 'XyXXyXX', 'XXXXXXX', 'SXWXWXS', '.SXXXS.', '..S.S..']
const BAT_UP: Grid = ['S...............S', 'XS.............SX', 'XXS...........SXX', 'XXXS.........SXXX', 'SXXXX.......XXXXS', '.SXSX.......XSXS.']
const BAT_DOWN: Grid = ['...XXX.....XXX...', '.XXXXX.....XXXXX.', 'XXXXXX.....XXXXXX', 'XXS.S.......S.SXX', 'XS.............SX', 'S...............S']
const bat = (name: string, pal: Pal = {}): Beast => ({ name, w: 17, h: 11, fly: 11, parts: [...flap(BAT_UP, BAT_DOWN, 0, 0, pal, 4), ['', c => c.spr(BAT_BODY, 5, 1, pal)]] })

const ZOMBIE_TOP: Grid = ['......xxxAA....', '.....xxxxAAA...', '....xxxxAAAAA..', '....xxxFFFAFF..', '....xxxFkFxFk..', '....xxxFFFxFF..', '....Zxxxxxxxx..', '....ZxxkxkxkA..', '.....Zxxxxxx...']
const ZOMBIE_BODY: Grid = ['...ZxxZxxx.....', '..Zxxxxxxxx....', '..ZxxxxxxAAAAA.', '..ZxxZxxxxxxAAA', '..ZxxZZZxxx..A.', '..ZZxxxxAAAAA..', '...Zxxxxxx.AA..', '...ZNNBNNb.....', '...NNNNNNb.....']
const ZOMBIE_LEGS: Grid = ['...NNN..NNb....', '..NNN....NNb...', '..Zx......xA...', '..ZxA.....xAA..']
const walker = (name: string, pal: Pal = {}, over: readonly Part[] = [], head: Grid = ZOMBIE_TOP): Beast => ({
  name, w: 15, h: 21, isRight: true,
  parts: [['', c => c.spr(ZOMBIE_LEGS, 0, 17, pal)], ['dz-br', c => c.spr(ZOMBIE_BODY, 0, 8, pal)], ['dz-hd', c => c.spr(head, 0, 0, pal)], ...over],
})
const CRAWL: Grid = ['.............xxAA....', '............xxxAAA...', '...........xxxFFAFF..', '..NNNxxxx..xxxFkxFk..', '.NNNNxxxxxxxxxxxxxx..', 'NNb.NZxxxxxxxxxkxkA..', 'xN...ZZxxxxxxZxxxx...', 'xA....ZZxA.xxA..xAA..', '.........xA.xAA..xAAA']

const SLIME_A: Grid = ['......qqqq......', '....qqsssqqq....', '...qsssqqqqqq...', '..qssqqqqqqqqe..', '.qqqkqqqkqqqqee.', '.qqqkqqqkqqqqee.', '.qqqqqqqqqhHqee.', 'qqhhqkkkqqHhqeeE', 'qqqqhqqqqqqqeeeE', 'eeeeeeeeeeeeeeEE', '.EEEEEEEEEEEEEE.']
const SLIME_B: Grid = ['................', '................', '.....qqqqqq.....', '...qqsssqqqqq...', '..qssssqqqqqqe..', '.qqqkqqqkqqqqee.', '.qqqkqqqkqqqqee.', 'qqqqqqqqqqhHqeeE', 'qqhhqkkkqqHhqeeE', 'eeeehqqqqqqeeeEE', 'EEEEEEEEEEEEEEEE']
const RAT: Grid = ['...nn.................', '..nRRn....NNNNNN......', '..nRRnnNNNnnnnnnNN....', '..nnnnnnnnnnnnnnnNN...', '.nnknnnnnnnnnnnnnnNN..', 'annnnnnnnnnnnnnnnnnN..', '.WWnnnfffnnnnnnnnnnN..', '...nnffffffnnnnnNNN...', '....nn.nnf...nnn.NN...', '...aa.aa....aaa.aa....']
const TAIL: Grid = ['.....a', '....aa', '...aa.', 'aaaa..', 'aa....']

const ONION: Grid = ['........jjj.....', '.......jJ.js....', '.......jJ.......', '.....WWWWWW.....', '...WWWWWWWWWc...', '..WWWWrrrWWWWc..', '..WWWrrrrrWWWc..', '..WWrKKrrRWWWc..', '..WWrKKRRRWWWc..', '..cWWRRRRWWWcc..', '...cWWRRWWWcc...', '..GgccWWWcccgG..']
const ROOT_A: Grid = ['.GgGGgccccGGgGG.', '.Gg.GgGGgGg.gG.G', 'G...g.Gg.G..g...', '....G..g..g.....']
const ROOT_B: Grid = ['.GgGGgccccGGgGG.', 'G.gGg.GgGgG.gGg.', '.G..g.GgG...g..G', '...G..g...g.....']
// The same wings, for a wider body.
const apart = (r: string) => `${r.slice(0, 8)}.....${r.slice(9)}`
const EYEBALL: Grid = ['...WWWW...', '.WWWWWWWc.', '.WWrrrWWc.', 'WWrKKrrWWc', 'WWrKKRrWcc', 'WWrrRRrWcc', '.WWRRRWcc.', '.cWWWWccc.', '...cccc...']
const CARROT: Grid = ['...e.e.q...', '..eqe.eqe..', '...eqeqe...', '....EeE....', '..oooooYY..', '.ooookokYY.', '.ooookokoY.', '.OooooooYY.', '.OookkooYo.', '..OoooooY..', '..OOooooo..', '..OOoooo...', '...OOooo...', '...OOoo....', '....OO.....']
const WOLF: Grid = ['...g..g.................', '...gg.gG................', '...gGGGGg...............', '..gGGGGGGgg.....gggg....', '.gGGrGGGGGGggggGGGGGgg..', 'GGGGGGGGGGGGGGGGGGGGGgg.', 'kGWGWGGWWGGGGGGGGGGGGgpp', '.WGWGWWWWGGGGGGWGGGGGg.p', '..WWWWW.WWGGGWWWWGGGgg.p', '.........WGGgWWW.gGGGg..', '.........gG.gG...gGg.gg.', '.........gG..gg..gg...gg', '........GGp.GGp.GGp.GGp.']
const PUMPKIN: Grid = ['.......EE.......', '......EE........', '...oooOoooOoo...', '..oYooOYooOooO..', '.oYoooOooooOooO.', '.oYyyoOooyyOooO.', '.oYyyyOoyyyOooO.', '.oooooOooooOooO.', '.ooyooyooyoOooO.', '.OoyyyyyyyyOoOO.', '..OoyoyyoyoOOO..', '...OOOOOOOOOO...']

const H_BANDIT: Pal = { W: '#c8404f', G: '#7f2740', a: '#b9683a', b: '#8a4530' }
const MASK: Part = ['dz-hd', c => { c.put(5, 10, 'k', 7); c.put(6, 9, 'k', 6) }]
const RAGS: Pal = { 1: 'd', 2: 'k', 3: 'D', 4: 'p', 5: 'Y', y: 'o', 6: 'n', 7: 'N', 8: 'B', h: '#b9683a', n: 'k' }
const H_HOOD: Grid = ['', '', '......3333......', '....23333344....', '....2333333444..', '....23kkkkkk3...', '....23kkykyk3...', '....23kkkkkk3...', '....223kkkk33...', '.....223333.....', '......2222......']
const NIGHT: Pal = { 1: '#6a4a3a', 2: '#3a2430', 3: '#523444', 4: '#7d5560', 5: 'R', y: 'Y', 6: '#523444', 7: '#3a2430', 8: 'B', h: 'a', n: 'k' }
const SCARAB: Grid = ['..Y......Y..', '...Y....Y...', '....kYYk....', '...YYYYYY...', '..YyYooYYo..', '..YyYooYYo..', '.YyYYooYYYo.', '.YYYYooYYoo.', '..YYYooYoo..', '..oYYooYoo..', '...ooooooo..', '..B.B..B.B..']
const SCARAB_UP: Grid = ['.ii..........ii.', 'iWii........iiWi', 'iiWi........iWii', '.iiii......iiii.', '...ii......ii...']
const SCARAB_DOWN: Grid = ['...ii......ii...', '.iiii......iiii.', 'iWWi........iWWi', 'iii..........iii']

const GOLEM_TOP: Grid = ['......s.jj........', '.....tjjtttt......', '....tnnnknnnt.....', '....nNNNNNNNn.....', '....nuiNuiNNd.....', '....nNNNNNNNd.....', '.....dNNNNdd......']
const GOLEM_BODY: Grid = ['..tttnnNNnnntttt..', '.tnnnnnNNNNnnnkNt.', '.nNNdNNNNNNNdnNNd.', 'tnNd.NNuuNNNd.nNNd', 'nNNd.NuiiuNd..nNNd', 'nNd..dNuuNdd..dNNd', 'nNd...dNNNd...dNNd', 'tnnt..NNNNNd..nnnt', 'nnnd.nNNddNNd.nnnd', '.nd..........d.nd.']
const GOLEM_LEGS: Grid = ['.....nNd..nNd.....', '.....nNd..nNd.....', '....tnnd.tnnd.....']
const golem = (name: string, pal: Pal = {}, over: readonly Part[] = []): Beast => ({ name, w: 18, h: 19, parts: [['', c => c.spr(GOLEM_LEGS, 0, 16, pal)], ['dz-br', c => c.spr(GOLEM_BODY, 0, 7, pal)], ['dz-hd', c => c.spr(GOLEM_TOP, 0, 0, pal)], ...over] })
const HAWK: Grid = ['....TTT.......', '..TTWWWT......', '.oWkWWWTT.....', 'oooWWWWTtt....', '..YWWTTTtttt..', '...TTTTttttnn.', '....TTttttnnnn', '.....tttt.....', '.....Y.Y......', '....YY.YY.....']
const HAWK_UP: Grid = ['.....tt...', '....tTtt..', '...tTTtt.n', '...tTttnn.', '..tTTttn..', '..tTttn...', '...ttn....']
const HAWK_DOWN: Grid = ['..tttt....', '..tTTttt..', '..tTTttnn.', '...tTttnn.', '...tttnn..', '....ttn...', '.....n....']
const H_CLIMB: Grid = ['', '', '......WWWWW.....', '....WWGGGGWWW...', '....WUUUUUUUW...', '....WUUuuuuuW...', '....WkiiWiiWk...', '....WkiiWiiWk...', '....WUbbbbbUW...', '.....WUUUUUW....', '......WWWWW.....']
const FUR: Pal = { 1: 'W', 2: 'G', 3: 'U', 4: 'u', 5: 'B', y: 'Y', 6: 'v', 7: 'V', 8: 'n', h: 'b', n: 'W' }

const REDS: Pal = { 1: 'R', 2: 'm', 3: 'R', 4: '#ff9a94', 5: 'k', y: 'Y', 6: 'm', 7: 'z', 8: 'R', h: 'r', n: 'k' }
const REDPLUME: Pal = { Y: 'O', o: 'R' }
const H_KETTLE: Grid = ['', '', '......rrrr......', '.....Rrrrr#.....', '....RRrrrrr#....', '..RRRRRrrrrrrr..', '....kaaaaaa.....', '....kaakaka.....', '....kaakaka.....', '....mmaaaa......', '.....mmmm.......']
const kettle: Pal = { '#': '#ff9a94' }

const CRAB: Grid = ['.....W....W.........', '.....k....k.........', '.....r....r.........', '...rrrrrrrrrrr......', '..rrOOrrrrrrrrR.....', '.rrOrrrrrrrrrrRR....', '.rrrrrrrrrrrrrRR....', '.RrrWkWkWkrrrRRR....', '..RRRRRRRRRRRRR.....', '..R.R.R...R.R.R.....', '.R.R..R...R..R.R....']
const CLAW_A: Grid = ['..rr.rr.', '.rrr.rrr', '.rOr..rr', '.rrrrrrr', '..rrrrr.', '...RRR..', '....RR..']
const CLAW_B: Grid = ['..rrrr..', '.rrrrrr.', '.rOrrrr.', '.rrrrrrr', '..rrrrr.', '...RRR..', '....RR..']
const JELLY: Grid = ['.....llll.....', '...llWWlllL...', '..lWWlllllLL..', '..lWllllllLL..', '.lllklllklLLL.', '.lllklllklLLL.', '.LlllllllLLLM.', '.MLMLMLMLMLMM.']
const TENT_A: Grid = ['..L..l..L..l..', '..L..l..L..l..', '...L..l..L..l.', '...L..l..L..l.', '..L..l..L..l..', '..L.....L.....']
const TENT_B: Grid = ['..L..l..L..l..', '..L..l..L..l..', '.L..l..L..l...', '.L..l..L..l...', '..L..l..L..l..', '.....l.....l..']
const H_PIRATE: Grid = ['', '', '', '......RRRRR.....', '....RRRRrRRR....', '....RRRRRRRRR...', '..RR11111111....', '.R.RR1kk1111....', '....11kky1y1....', '....21111111....', '.....2WkWkW.....']
const DROWNED: Pal = { 1: '#7fb8ae', 2: '#3f6f78', 3: '#d0ccb0', 4: 'T', 5: 'B', y: 'Y', 6: 'V', 7: 'P', 8: 'B', h: '#a8d8cc', n: '#3f6f78' }
const DROWNED_BODY: Pal = { ...DROWNED, 1: 'V', 2: 'P', 3: 'T', 4: 'W' }
const ANGLER: Grid = ['.........SSSS.......', '......SSXXXXXSS.....', '....SXXXXXXXXXXS..S.', '...XXWWXXXXXXXXXSSXS', '..XXXWkXXXXXXXXXXXS.', 'WXWXWXXXXXXSXXXXXS..', '.kkkkkkXXXXSSXXXXXS.', 'WkWkWkXXXXXSXXXXS.XS', '..XXXXXXXXXXXXXS...S', '....SSXXXXXSSS......', '.......SS.SS........']

const H_GREY: Grid = ['', '......qqqqq.....', '....qqqqqsqqq...', '...qqqqqqsssqq..', '...qqqqqqqqqqq..', '...eqqqkkqqqkk..', '...eqqkkkqqkkk..', '....eqqkkqqkk...', '....eeqqqqqq....', '.....eeqqqq.....', '.......eqq......']
const SUIT: Pal = { 1: 'p', 2: 'D', 3: 'g', 4: 'G', 5: 'd', y: 'q', 6: 'D', 7: 'd', 8: 'p', h: 'q', n: 'e' }
const TRIPOD: Grid = ['.....pppp.....', '...ppgGGGpp...', '..pgGGGGGGgp..', '.pgkkkkkkkkgp.', '.pgkrrkrrkkgp.', '.pggkkkkkkggp.', '..ppggggggpp..', '...dpppppd....']
const LEG3_A: Grid = ['..p...p...p...', '..p...p...p...', '.p....p....p..', '.p....p....p..', '.p....p....p..', 'p.....p.....p.', 'p.....p.....p.', 'pp...pp....pp.']
const LEG3_B: Grid = ['..p...p...p...', '..p...p...p...', '..p..p.....p..', '..p..p.....p..', '..p.p......p..', '..p.p.......p.', '..p.p.......p.', '.pp.pp.....pp.']
const BRAIN: Grid = ['....ffFFff....', '..fFFfFFFfFf..', '.FFfFFfFFfFFf.', '.FfFFFFfFFFfFn', 'FFFfFFfFFfFFfn', 'FfFFFfFFFFfFnn', '.FFfFFFfFFfnn.', '..nyyknnyyknn.', '..nyyknnyykn..', '....nnnnnn....', '.....n..n.....']
const PINK: Pal = { f: '#d8709c', F: '#f7a8c4', n: '#9a4478' }

const CRAWLER: Grid = ['...HH.......HH.......', '..HHpHDDD..HHpHDDD...', '.HHpRrDDDDHHpRrDDDp..', '.HpRrRrDDDHpRrRrDDHp.', 'HHRrhRrRDDHRrhRrRDHHp', '.HRhhRrR.HHRhhRrR.HpH', '..RRhRR...HRRhRR...HH']
const FEET_A: Grid = ['...p.H......p.H......', '..H..p.....H..p......']
const FEET_B: Grid = ['....pH.......pH......', '....H.p......H.p.....']
const IMP: Grid = ['..Y.......Y..', '..YY.....YY..', '...rrrrrrr...', '..rrrrrrrrR..', '..ryyrryyrR..', '..rykrrykrR..', '..rrrrrrrrR..', '..RrWrWrWR...', '...RRRRRR....', '....rrrR.....', '...rrOOrR....', '..r.rOOR.R...', '..r.rrrR.R...', '....r..R.....', '...rr.RR.....']
const IMP_UP: Grid = ['m...............m', 'mm.............mm', 'mRm...........mRm', 'mRRm.........mRRm', '.mRRm.......mRRm.', '..mRm.......mRm..']
const IMP_DOWN: Grid = ['..mm.........mm..', '.mRRm.......mRRm.', 'mRRRm.......mRRRm', 'mRRm.........mRRm', 'mRm...........mRm', 'm...............m']
const BOT: Grid = ['.....rr......', '......D......', '..DDDDDDDDD..', '.DggggggggGD.', '.DgkkkkkkkGD.', '.DgkrrkrrkGD.', '.DgkkkkkkkGD.', '.DggggggggGD.', '.DDDDDDDDDDD.', '..dYkYkYkYd..', '..DDDDDDDDD..', '.kDkkDkkDkkD.', '.kkgkkkgkkgk.', '..kkkkkkkkk..']

const SPIRIT_A: Grid = ['.......u.......', '....u..uu......', '...uu.uuu..u...', '...uuuuiuuuu...', '..uuuiiiiiuu...', '..uuiihhhiiuu..', '.uuiihhhhhiiu..', '.uuihWUhWUhiu..', '.uuihUUhUUhiuu.', '..uihhhhhhhiu..', '..uuihUUUhiiu..', '...uuihhhiiu...', '....uuiiiuu....', '......uuu......']
const SPIRIT_B: Grid = ['......u........', '.....uu..u.....', '..u..uuu.uu....', '..uuuuiuuuuu...', '...uuiiiiiuuu..', '..uuiihhhiiuu..', '.uuiihhhhhiiu..', '.uuihWUhWUhiu..', '.uuihUUhUUhiuu.', '..uihhhhhhhiu..', '..uuihUUUhiiu..', '...uuihhhiiu...', '....uuiiiuu....', '......uuu......']
const REAPER: Pal = { 1: '#8a5bb0', 2: '#4a2f6e', 3: '#6a4494', 4: '#a884f3', 5: '#3a2458', y: '#8ff0ff', 6: '#6a4494', 7: '#4a2f6e', 8: '#8a5bb0', h: 'h', n: '#4a2f6e', k: 'K' }
const SHARD: Grid = ['..W..', '.Wil.', '.Wil.', 'WiilL', 'WiilL', 'WillL', '.ilL.', '.ilL.', '..L..']

const skullBig = (c: Pix, x: number, y: number, isTop: boolean) => {
  c.ball(x + 9, y + 4, 8, 5.2, ['W', 'h', 'H', 'p'], 0.3)
  c.put(x + 2, y + 4, 'k', 4, 3); c.put(x + 9, y + 4, 'k', 4, 3); c.put(x + 3, y + 5, isTop ? 'r' : 'o', 2, 2); c.put(x + 10, y + 5, isTop ? 'r' : 'o', 2, 2)
  c.put(x + 7, y + 7, 'p'); c.put(x + 3, y + 8, 'h', 11, 2)
  for (let i = 0; i < 5; i++) c.put(x + 4 + i * 2, y + 8, 'k', 1, 2)
}
const neck = (c: Pix, x: number, y: number, pts: readonly (readonly [number, number])[]) => { for (const [i, j] of pts) c.ball(x + i, y + j, 2.4, 2, ['q', 'e', 'E', 'Q'], 0.6) }
const HYDRA: Grid = ['..Q..Q.....', '..eeeee....', '.eeyeeee...', 'eeekeeeee..', 'eeeeeeeeE..', 'WeWeWeeE...', '.rrr.eE....', 'eWeWeE.....', '.eeee......']
const sea: Pal = { q: '#7fe0d8', e: '#3fa8b8', E: '#2c6f98', Q: '#23407a' }
const DRAGON_HEAD: Grid = ['..........T..T....', '.........TT.TT....', '......LLLLLLT.....', '...LLLLLLLLLLL....', '.LLLLLLyyLLLLLM...', 'LLLLLLLykLLLLLMM..', 'kLLLLLLLLLLLLLMM..', 'LLLLLLLLLLMMLLMM..', 'WLWLWLWLMM.LLLLM..', '.rrrrrrrM..lLLLMM.', 'WMWMWMMM...llLLLM.', '.MMMMMM....llLLLMM']
const WINGBIG_UP: Grid = ['..............MM..', '...........MMMLM..', '........MMMLLLLM..', '......MMLLLILLLM..', '....MMLLILLILLLM..', '...MLLLILLILLLM...', '..MLLILLILLLLLM...', '.MLLILLLILLLLM....', '.MLILLLILLLLM.....', 'MLIMMLLILLLLM.....', 'MIM..MMLLLLM......', 'MM.....MLLM.......', 'M.......MM........']
const WINGBIG_DOWN: Grid = ['.......MMMMMM.....', '....MMMLLLLLLM....', '..MMLLLLILLLLLM...', '.MLLLLILLILLLLLM..', 'MLLLILLLILLLLLLM..', 'MLILLLILLLMMLLM...', 'MIMMLILLMM..MM....', 'MM..MILM..........', 'M....MM...........']
const cursor = (c: Pix, x: number, y: number) => { for (let j = 0; j < 9; j++) { c.put(x, y + j, 'k', Math.min(8, j + 2)); if (j > 0 && j < 8) c.put(x + 1, y + j, 'W', Math.max(0, Math.min(6, j))) } c.put(x + 3, y + 8, 'k', 4, 4); c.put(x + 4, y + 8, 'W', 2, 3) }

const BOSSES: readonly Beast[] = [
  // A tower of skulls, each nodding in its own time.
  { name: 'Stack Overflow', w: 19, h: 30, parts: [['', c => skullBig(c, 0, 20, false)], ['dz-br', c => skullBig(c, 2, 11, false)], ['dz-hd', c => { skullBig(c, 0, 2, true); c.put(4, -1, 'Y', 10, 2); for (const i of [4, 8, 12]) c.put(i, -3, 'Y', 2, 2); c.put(5, 0, 'r', 2); c.put(8, 0, 'i', 2); c.put(11, 0, 'r', 2); c.put(4, 1, 'o', 10) }]] },
  { name: 'Memory Leak', w: 34, h: 25, parts: [
    ['dz-br', c => { c.ball(17, 14, 16, 12, ['s', 'q', 'e', 'E'], 0.35); c.put(1, 20, 'e', 32, 5); c.put(0, 22, 'E', 34, 3); c.put(8, 5, 'W', 5, 2); c.put(6, 7, 'W', 2, 3); for (const [x, y] of [[8, 11], [19, 11]] as const) { c.put(x, y, 'k', 5, 5); c.put(x + 1, y + 1, 'W', 2, 2) } c.put(10, 18, 'k', 13, 3); for (let i = 0; i < 6; i++) c.put(11 + i * 2, 18, 'W'); c.spr(SKULL, 23, 14); c.put(5, 16, 'h', 4, 2) }],
    ['dz-drip', c => { c.put(3, 13, 'q', 2, 3); c.put(30, 14, 'e', 2, 4) }],
  ] },
  { name: 'Kernel Panic', w: 28, h: 27, parts: [
    ...fire(6, -4, { Y: 'q', y: 's', o: 'e', O: 'E' }), ...fire(15, -4, { Y: 'q', y: 's', o: 'e', O: 'E' }),
    ['', c => { for (const x of [5, 10, 17, 22]) { c.put(x, 24, 'E', 2, 3); c.put(x - 1, 26, 'e', 3) } }],
    ['dz-br', c => {
      c.ball(14, 13, 13, 11, ['Y', 'o', 'O', 'B'], 0.35)
      for (const x of [5, 10, 18, 23]) for (let j = 3; j < 24; j++) if (Math.abs(x - 14) < 13 * Math.sqrt(Math.max(0, 1 - ((j - 13) / 11) ** 2)) - 1) c.put(x + Math.round(Math.abs(j - 13) * (x < 14 ? 0.25 : -0.25)), j, x > 14 ? 'B' : 'O')
      c.put(11, 0, 'E', 5, 3); c.put(12, -3, 'e', 2, 4)
      for (const [x, d] of [[5, 1], [15, -1]] as const) for (let j = 0; j < 5; j++) c.put(x + (d > 0 ? j : 0), 8 + j, 'y', 8 - j)
      c.put(7, 11, 'K', 2, 2); c.put(17, 11, 'K', 2, 2)
      for (let i = 0; i < 18; i++) c.put(5 + i, 16 + (i % 4 < 2 ? 0 : 1), 'y', 1, i % 4 < 2 ? 5 : 3)
    }],
  ] },
  { name: 'Heisenbug', w: 32, h: 28, parts: [
    ['dz-wa', c => { c.ball(3, 6, 6, 8, ['W', 'i', 'u', 'U']); c.ball(29, 6, 6, 8, ['W', 'i', 'u', 'U']) }], ['dz-wb', c => { c.ball(2, 13, 7, 5, ['W', 'i', 'u', 'U']); c.ball(30, 13, 7, 5, ['W', 'i', 'u', 'U']) }],
    ['', c => { for (const d of [-1, 1]) for (const [j, reach] of [[15, 5], [19, 6], [23, 5]] as const) { const x = 16 + d * 10; for (let i = 0; i <= reach; i++) c.put(x + d * i, j - Math.round(i * 0.6), 'k', 2, 2); for (let i = 0; i < 28 - j; i++) c.put(x + d * (reach + 1 + (i >> 2)), j - 2 + i, i > 25 - j ? 'Y' : 'k', 1) } }],
    ['dz-br', c => { c.ball(16, 17, 11, 10, ['y', 'Y', 'o', 'b'], 0.4); c.put(15, 8, 'B', 2, 19); for (const [x, y] of [[9, 14], [21, 14], [10, 20], [20, 20]] as const) c.put(x, y, 'R', 3, 3); c.ball(16, 6, 7, 5, ['v', 'V', 'k', 'K']); c.put(10, 5, 'r', 3, 3); c.put(19, 5, 'r', 3, 3); c.put(10, 5, 'y'); c.put(19, 5, 'y'); for (let i = 0; i < 4; i++) { c.put(11 - i, 1 - i, 'Y', 2); c.put(20 + i, 1 - i, 'Y', 2) } c.put(12, 10, 'T', 2, 3); c.put(18, 10, 'T', 2, 3) }],
  ] },
  { name: 'Null Dragon', w: 36, h: 31, parts: [
        ['', c => { for (const [x, y] of [[29, 26], [32, 27], [35, 26], [37, 24]] as const) c.ball(x, y, 2.6, 1.8, ['l', 'L', 'M', 'I']); c.put(13, 27, 'M', 4, 4); c.put(23, 27, 'M', 4, 4); c.put(11, 30, 'T', 5); c.put(21, 30, 'T', 5) }],
    ['dz-br', c => { c.ball(20, 21, 9, 7.5, ['l', 'L', 'M', 'I']); for (let j = 16; j < 28; j++) c.put(11 + Math.abs(j - 22) / 3, j, j % 2 ? 'Y' : 'a', 5); c.ball(14, 14, 4, 4.5, ['l', 'L', 'M', 'I']) }],
    ['dz-hd', c => c.spr(DRAGON_HEAD, 0, 2)],
    ...flap(WINGBIG_UP, WINGBIG_DOWN, 18, 4, {}, 6),
  ] },
  { name: 'Fork Bomb', w: 30, h: 27, parts: [
    ...fire(17, -7),
    ['dz-br', c => { c.put(20, 0, 'T', 2, 3); c.put(18, 2, 'g', 6, 3); c.ball(15, 14, 12, 10.5, ['p', 'd', 'k', 'K'], 0.55); c.put(6, 6, 'G', 4, 2); c.put(5, 8, 'G', 2, 3); for (const x of [5, 15]) { c.put(x, 11, 'r', 6, 4); c.put(x + 1, 12, 'y', 3, 2) } c.put(4, 9, 'r', 5); c.put(16, 9, 'r', 5); for (let i = 0; i < 8; i++) c.put(5 + i * 2, 19, i % 2 ? 'W' : 'G', 2, 3) }],
    ['', c => { c.put(8, 24, 'R', 4, 3); c.put(17, 24, 'R', 4, 3); c.put(6, 26, 'r', 6); c.put(15, 26, 'r', 6) }],
    ['dz-wag', c => { for (const x of [-3, 30]) { c.put(x, 9, 'b', 2, 18); c.put(x - 2, 7, 'G', 6, 2); for (const i of [-2, 0, 3]) c.put(x + i, 2, 'W', 1, 5) } }],
  ] },
  { name: 'Deadlock Hydra', w: 36, h: 31, parts: [
    ['dz-hd', c => { neck(c, 0, 0, [[27, 22], [28, 18], [28, 14], [27, 10], [25, 7]].map(p => p as [number, number])); c.spr(HYDRA, 15, 0) }],
    ['', c => { c.ball(24, 25, 11, 6, ['q', 'e', 'E', 'Q']); for (let i = 0; i < 5; i++) c.put(13 + i * 5, 29, 'Q', 3, 2); for (let i = 0; i < 8; i++) c.put(15 + i, 23 + (i % 3), 's', 1) }],
    ['dz-br', c => { neck(c, 0, 0, [[20, 23], [17, 21], [14, 19], [11, 17]].map(p => p as [number, number])); c.spr(HYDRA, 0, 13) }],
    ['dz-wag', c => { neck(c, 0, 0, [[22, 21], [20, 17], [17, 13], [14, 10]].map(p => p as [number, number])); c.spr(HYDRA, 4, 4) }],
  ] },
  { name: 'Dangling Pointer', w: 34, h: 31, parts: [
    ['dz-pulse', c => { for (let j = 0; j < 15; j++) { const w = 8 + Math.floor(j * 0.9); c.put(17 - w / 2, 16 + j, j % 3 === 0 ? 'q' : j % 3 === 1 ? 'E' : 'Q', w) } }],
    ['dz-swing2', c => { c.put(17, 15, 'g', 1, 4); cursor(c, 14, 18) }],
    ['dz-float', c => { c.ball(17, 5, 8, 6, ['W', 'i', 'u', 'U']); c.spr(['.qqqq.', 'qqqqqq', 'qkqqkq', '.qqqq.', '..qq..'], 14, 3); c.ball(17, 12, 17, 4.4, ['G', 'g', 'p', 'D'], 0.2); for (let i = 0; i < 6; i++) c.put(4 + i * 5, 12, i % 2 ? 'r' : 'y', 2, 2); c.put(8, 16, 'd', 18) }],
  ] },
  { name: 'Merge Conflict', w: 32, h: 28, parts: [
    ...fire(3, -6), ...fire(22, -6, BLUE),
    ['', c => { for (const x of [6, 20]) { c.put(x, 23, x < 16 ? 'm' : 'V', 6, 5); c.put(x - 1, 26, x < 16 ? 'R' : 'U', 8, 2) } }],
    ['dz-br', c => {
      for (let j = 0; j < 23; j++) { const w = j < 3 ? 12 + j : 15; c.put(16 - w, 1 + j, j % 9 === 8 ? 'm' : j < 4 ? 'r' : 'R', w); c.put(16, 1 + j, j % 9 === 8 ? 'V' : j < 4 ? 'u' : 'U', w) }
      for (let j = 1; j < 24; j++) c.put(15 + (j % 4 < 2 ? 0 : 1), j, 'y', 2)
      c.put(4, 5, 'K', 8, 6); c.put(20, 5, 'K', 8, 6); c.put(5, 7, 'y', 4, 3); c.put(21, 7, 'i', 4, 3)
      c.put(4, 14, 'K', 24, 6); for (let i = 0; i < 6; i++) { c.put(5 + i * 4, 14, i < 3 ? 'O' : 'i', 2, 3); c.put(7 + i * 4, 17, i < 3 ? 'Y' : 'W', 2, 3) }
      c.put(-3, 8, 'm', 4, 10); c.put(31, 8, 'V', 4, 10); c.put(-5, 17, 'R', 7, 5); c.put(30, 17, 'U', 7, 5)
    }],
  ] },
  { name: 'Infinite Loop', w: 28, h: 28, fly: 2, parts: [
    ['dz-pulse', c => { c.ball(14, 14, 5, 5, ['W', 'l', 'L', 'M']); c.put(13, 12, 'K', 2, 5) }],
    // Its scales run round and round; the head never gets there.
    ...[0, 1, 2, 3].map((k): Part => [`dz-q${k}`, c => {
      for (let i = 0; i < 26; i++) { const a = -0.35 - (i / 26) * 5.5; const r = 10.8; const s = 3.3 - i * 0.085; c.ball(14 + Math.cos(a) * r, 14 + Math.sin(a) * r, s, s, (i + k) % 4 === 0 ? ['y', 'Y', 'o', 'B'] : ['F', 'l', 'L', 'M']) }
      const x = 14 + Math.cos(-0.35) * 10.8; const y = 14 + Math.sin(-0.35) * 10.8
      c.ball(x, y + 1, 4.6, 4.4, ['F', 'l', 'L', 'M']); c.put(x - 3, y, 'y', 2, 2); c.put(x + 2, y, 'y', 2, 2); c.put(x - 2, y + 4, 'W', 1, 2); c.put(x + 2, y + 4, 'W', 1, 2)
    }]),
  ] },
]

// The four monsters of each area, in the order of AREAS.
const FOES: readonly (readonly Beast[])[] = [
  [ // Castle dungeon
    bony('Skeleton', BONES, [at(13, 12, rusty)]),
    bony('Shield skeleton', BONES, [at(13, 11, dagger)], [at(9, 12, ring, 'dz-br')]),
    bony('Bone archer', BONES_AIM, [at(14, 9, bow)], [], [['dz-hd', c => { c.put(4, 0, 'R', 7); c.put(3, 1, 'R', 9); c.put(2, 2, 'm', 2); c.put(1, 3, 'm', 2, 3) }]]),
    bat('Dungeon bat'),
  ],
  [ // Sewers
    walker('Zombie'),
    { name: 'Crawler', w: 21, h: 9, isRight: true, parts: [['dz-crawl', c => c.spr(CRAWL, 0, 0)]] },
    { name: 'Sewer slime', w: 16, h: 11, parts: [['dz-fa dz-slow', c => c.spr(SLIME_A, 0, 0)], ['dz-fb dz-slow', c => c.spr(SLIME_B, 0, 0)]] },
    { name: 'Giant rat', w: 26, h: 10, parts: [['dz-wag', c => c.spr(TAIL, 20, 0)], ['dz-br', c => c.spr(RAT.slice(0, 8), 0, 0)], ['', c => c.spr(RAT.slice(8), 0, 8)]] },
  ],
  [ // Green Revolt
    { name: 'Eye onion', w: 16, h: 16, parts: [['dz-fa dz-slow', c => c.spr(ROOT_A, 0, 12)], ['dz-fb dz-slow', c => c.spr(ROOT_B, 0, 12)], ['dz-br', c => c.spr(ONION, 0, 0)]] },
    { name: 'Winged eye', w: 20, h: 12, fly: 10, parts: [...flap(BAT_UP.map(apart), BAT_DOWN.map(apart), 0, 0, { X: 'R', S: 'm' }, 4), ['', c => c.spr(EYEBALL, 5, 1)]] },
    { name: 'Carrot lancer', w: 11, h: 19, parts: [['', c => { c.put(3, 15, 'e', 1, 3); c.put(7, 15, 'e', 1, 3); c.put(1, 18, 'E', 3); c.put(6, 18, 'E', 3) }], ['dz-br', c => c.spr(CARROT, 0, 1)], ['dz-poke', c => { c.put(-12, 11, 'b', 18); c.put(-14, 11, 'W', 2); c.put(-12, 10, 'G', 2, 3); c.put(1, 10, 'e', 2, 2); c.put(5, 11, 'e', 2, 2) }]] },
    { name: 'Lantern pumpkin', w: 16, h: 15, parts: [...fire(4, -6), ['', c => { for (const x of [3, 6, 9, 12]) { c.put(x, 12, 'E', 1, 3); c.put(x - 1, 14, 'e', 2) } }], ['dz-br', c => c.spr(PUMPKIN, 0, 1)]] },
  ],
  [ // Al-Zahra temple
    person('Bandit', { head: H_TURBAN, out: RAGS, headPal: H_BANDIT, hold: [at(14, 14, scimitar)], }),
    person('Knife dancer', { head: H_HOOD, out: NIGHT, arms: LOW, legs: CROUCH, drop: 2, front: [at(14, 17, dagger), at(5, 17, dagger)] }),
    walker('Mummy', { x: 'T', A: '#efe9d2', Z: 'f', F: 'd', k: 'y', N: 'T', B: 'f', b: '#efe9d2' }, [['dz-br', c => { for (const [x, y, w] of [[3, 9, 6], [4, 12, 5], [10, 10, 1], [12, 11, 1], [4, 15, 5]] as const) c.put(x, y, 'f', w) }], ['dz-wag', c => { c.put(1, 10, 'T', 1, 6); c.put(0, 14, 'T', 1, 4) }], ['dz-hd', c => { c.put(5, 1, 'f', 7); c.put(5, 7, 'T', 8); c.put(5, 8, 'f', 7) }]]),
    { name: 'Winged scarab', w: 16, h: 13, fly: 8, parts: [...flap(SCARAB_UP, SCARAB_DOWN, 0, 0, {}, 4), ['', c => c.spr(SCARAB, 2, 1)]] },
  ],
  [ // The Summit
    golem('Stone golem'),
    { name: 'Cliff hawk', w: 15, h: 11, fly: 12, parts: [['', c => c.spr(HAWK, 0, 1)], ...flap(HAWK_UP, HAWK_DOWN, 4, -4, {}, 8)] },
    { name: 'Mountain wolf', w: 24, h: 13, parts: [['', c => c.spr(WOLF.slice(9), 0, 9)], ['dz-br', c => c.spr(WOLF.slice(0, 9), 0, 0)]] },
    person('Mad climber', { head: H_CLIMB, out: FUR, arms: RAISE, hold: [at(13, 10, pick)] }),
  ],
  [ // Last Siege
    { name: 'Siege knight', w: 16, h: 21, isRight: true, parts: [...SIEGE.parts, at(15, 14, iron), ...(SIEGE.front ?? [])] },
    person('Shield guard', { head: H_KETTLE, out: { ...REDS, ...kettle }, hold: [at(12, 13, spear)], front: [at(12, 13, (c, x, y) => tower(c, x, y))] }),
    person('Fire archer', { head: H_HOOD, out: { ...REDS, k: 'K' }, arms: THRUST, hold: [at(14, 13, bow), ...fire(20, 7)] }),
    person('Torch raider', { head: H_KETTLE, out: { ...REDS, ...kettle }, arms: RAISE, hold: torch(13, 10) }),
  ],
  [ // Night shore
    { name: 'Shore crab', w: 20, h: 13, parts: [['', c => c.spr(CRAB.slice(9), 3, 11)], ['dz-br', c => c.spr(CRAB.slice(0, 9), 3, 2)], ['dz-fa dz-slow', c => { c.spr(CLAW_A, -2, 1); c.spr(CLAW_A, 16, 1, {}, true) }], ['dz-fb dz-slow', c => { c.spr(CLAW_B, -2, 1); c.spr(CLAW_B, 16, 1, {}, true) }]] },
    { name: 'Moon jelly', w: 14, h: 15, fly: 8, parts: [['dz-fa dz-slow', c => c.spr(TENT_A, 0, 8)], ['dz-fb dz-slow', c => c.spr(TENT_B, 0, 8)], ['dz-br', c => c.spr(JELLY, 0, 0)]] },
    person('Drowned pirate', { head: H_PIRATE, out: DROWNED_BODY, headPal: DROWNED, hold: [at(14, 14, scimitar)] }),
    { name: 'Angler', w: 20, h: 12, fly: 9, parts: [['', c => c.spr(ANGLER, 0, 1)], ['dz-br', c => { c.put(8, -1, 'S', 1, 3); c.put(4, -3, 'S', 4); c.put(3, -2, 'S') }], ['dz-pulse', c => { c.put(1, -2, 'y', 3, 3); c.put(2, -1, 'W') }]] },
  ],
  [ // Alien planet
    person('Grey gunner', { head: H_GREY, out: SUIT, arms: THRUST, hold: [at(15, 13, raygun)] }),
    { name: 'Tripod', w: 14, h: 20, parts: [['dz-fa dz-slow', c => c.spr(LEG3_A, 0, 12)], ['dz-fb dz-slow', c => c.spr(LEG3_B, 0, 12)], ['dz-br', c => { c.put(7, 0, 'p', 1, 4); c.put(6, -1, 'q', 3, 2); c.spr(TRIPOD, 0, 4) }]] },
    { name: 'Mind eater', w: 14, h: 17, fly: 6, parts: [['dz-fa dz-slow', c => c.spr(TENT_A, 0, 10, { l: PINK.f!, L: PINK.n! })], ['dz-fb dz-slow', c => c.spr(TENT_B, 0, 10, { l: PINK.f!, L: PINK.n! })], ['dz-br', c => c.spr(BRAIN, 0, 0, PINK)]] },
    person('Grey guard', { head: H_GREY, out: { ...SUIT, 1: 'U', 2: 'v', 3: 'u', 4: 'i' }, hold: [at(13, 14, (c, x, y) => { c.put(x, y - 8, 'W', 1, 7); c.put(x + 1, y - 8, 'i', 1, 7); c.put(x, y - 1, 'd', 2, 4) })], front: [shieldField(14, 11)] }),
  ],
  [ // Crimson works
    { name: 'Eye crawler', w: 21, h: 9, parts: [['dz-fa dz-slow', c => c.spr(FEET_A, 0, 7)], ['dz-fb dz-slow', c => c.spr(FEET_B, 0, 7)], ['dz-br', c => c.spr(CRAWLER, 0, 0)]] },
    { name: 'Furnace imp', w: 17, h: 16, fly: 5, parts: [...flap(IMP_UP, IMP_DOWN, 0, 1, {}, 4), ...fire(5, -5), ['', c => c.spr(IMP, 2, 1)]] },
    { name: 'Saw bot', w: 13, h: 14, parts: [['dz-br', c => c.spr(BOT, 0, 0)], ['', c => { c.put(-4, 8, 'D', 6, 2) }], ...[0, 1, 2].map((k): Part => [`dz-r${k}`, c => { for (let i = 0; i < 8; i++) { const a = ((i + k / 3) / 8) * Math.PI * 2; c.put(-6 + Math.cos(a) * 4.6, 8 + Math.sin(a) * 4.6, 'W', 1, 1) } c.disc(-6, 8, 3, (i, j) => (Math.abs(i) + Math.abs(j) < 2 ? 'd' : (i + j + k + 9) % 3 === 0 ? 'g' : 'G')) }])] },
    golem('Magma golem', { t: 'B', n: 'm', N: '#4a1c2c', d: '#2c1220', u: 'O', i: 'y', s: 'o', j: 'O', k: 'o' }, [['dz-pulse', c => { for (const [x, y, w] of [[4, 9, 2], [6, 10, 1], [12, 8, 1], [13, 9, 2], [1, 13, 1], [16, 12, 1], [6, 17, 1], [11, 17, 1]] as const) c.put(x, y, 'O', w) }]]),
  ],
  [ // Asteroid field
    { name: 'Lost spirit', w: 15, h: 14, fly: 6, parts: [['dz-fa', c => c.spr(SPIRIT_A, 0, 0)], ['dz-fb', c => c.spr(SPIRIT_B, 0, 0)]] },
    person('Void reaper', { head: H_HOOD, out: REAPER, arms: THRUST, back: swayed('#6a4494', '#4a2f6e'), hold: [at(14, 14, scythe)] }),
    { name: 'Star watcher', w: 16, h: 17, fly: 5, parts: [...[0, 1, 2, 3].map((k): Part => [`dz-q${k}`, c => { for (let i = 0; i < 6; i++) { const a = ((i + k / 2) / 6) * Math.PI * 2; c.disc(8 + Math.round(Math.cos(a) * 9), 8 + Math.round(Math.sin(a) * 9), 1, (i + (k >> 1)) % 2 ? '#ff9cf0' : 'l') } }]), ['dz-br', c => { c.ball(8, 8, 6.4, 6.4, ['#ff9cf0', '#d8468f', '#8a2560', '#5a1b46']); c.put(3, 6, 'W', 8, 5); c.put(4, 5, 'W', 6, 7); c.put(4, 7, 'U', 3, 3); c.put(4, 7, 'K', 2, 2) }]] },
    { name: 'Crystal shard', w: 15, h: 17, fly: 4, parts: [['dz-float', c => c.spr(SHARD, 0, 5)], ['dz-hd', c => c.spr(SHARD, 10, 3)], ['dz-br', c => { for (let j = 0; j < 17; j++) { const w = j < 6 ? 1 + j : j < 10 ? 7 : 17 - j; c.put(7.5 - w / 2, j, 'l', w); c.put(7.5 - w / 2, j, 'W', Math.max(1, Math.floor(w / 3))); c.put(7.5 + w / 2 - Math.ceil(w / 4), j, 'L', Math.ceil(w / 4)) } c.put(5, 7, 'K', 2, 2); c.put(8, 7, 'K', 2, 2) }]] },
  ],
]

export const FOE_COUNT = FOES.reduce((n, f) => n + f.length, 0)
export const beast = (area: number, i: number): Beast => { const l = FOES[area] ?? FOES[0]!; return l[i % l.length]! }
export const boss = (area: number): Beast => BOSSES[area] ?? BOSSES[0]!
export const color = (k: string) => C[k] ?? k
