// The people of Delve's story: SPOILERS from here on. Built like the hero, on
// the same 16 by 21 pixels, looking to the right, with no eyes, as he has none.
import { toHex } from './ink'
import type { Figure, Grid, Pal, Part, Pix } from './ink'

// Five tones of a cloth, from its shadow to its shine.
const cloth = (h: number, s = 0.42, l = 0.4): Pal => ({
  1: toHex([h, s, l * 0.5]), 2: toHex([h, s, l * 0.74]), 3: toHex([h, s, l]), 4: toHex([h, s * 0.95, Math.min(0.9, l * 1.32)]), 5: toHex([h, s * 0.9, Math.min(0.94, l * 1.65)]),
})
const SKINS: readonly Pal[] = [{ b: '#96543a', a: '#d18a5c', f: '#f8b57e' }, { b: '#6b3a2a', a: '#9c5c3c', f: '#c98356' }, { b: '#a8623f', a: '#e4a273', f: '#ffd9ae' }, { b: '#4a2a26', a: '#6f4234', f: '#96604a' }]
const HAIRS: readonly Pal[] = [{ H: '#2a1d24', i: '#54404e' }, { H: '#6e3a28', i: '#a8623a' }, { H: '#b98a3a', i: '#ecc86a' }, { H: '#8b8aa2', i: '#d6d6e4' }, { H: '#7a2430', i: '#c04a44' }, { H: '#22304a', i: '#46628f' }]
const skin = (n: number) => SKINS[n % SKINS.length]!
const hair = (n: number) => HAIRS[n % HAIRS.length]!

const SHORT: Grid = ['', '.....HHHHHH.....', '....HHiiiHHH....', '....HiiHHHHH....', '....HHHHbaaa....', '....HHHbaaaff...', '....HHbbaafff...', '.....Hbbaaaf....', '......bbaaa.....', '.......bb.......']
const LONG: Grid = ['', '.....HHHHHH.....', '...HHHiiiHHH....', '...HHiiHHHHHH...', '...HHiHHbaaaH...', '...HiHHbaaaff...', '...HiHbbaafff...', '...HiHHbaaaf....', '...HHiHHbaa.....', '...HHiHHbb......', '...HHHiH........', '....HHiH........', '.....HH.........']
const BUN: Grid = ['..HHH...........', '.HHiHHHHHHH.....', '.HHHHHiiiHHH....', '..HHHiiHHHHH....', '....HHHHbaaa....', '....HHbbaaaff...', '....HHbbaafff...', '.....Hbbaaaf....', '......bbaaa.....', '.......bb.......']
const CURLS: Grid = ['.....HHiHHH.....', '...HHiHHiHHH....', '...HiHHHHiHHH...', '..HHHHiHHHHHH...', '...HHHHHbaaaH...', '..HHiHHbaaaff...', '...HHHbbaafff...', '...HH.bbaaaf....', '......bbaaa.....', '.......bb.......']
const SCARFED: Grid = ['', '.....HHHHHH.....', '....HHiiiHHH....', '....HiiHHHHH....', '....HHHHbaaa....', '....HHHbaaaff...', '....HHbbaafff...', '....rRRrrrrr....', '...rRrrrrrRR....', '..RR.RRRR.......', '.RR.............', '.R..............']
const BRAID: Grid = ['', '.....HHHHHH.....', '....HHiiiHHH....', '....HiiHHHHH....', '...HHHHHbaaa....', '..HiHHHbaaaff...', '..HH.HbbaaffF...', '..iH.Hbbaaaf....', '..HH..bbaaa.....', '..Hi...bb.......', '...H............', '...Y............']
const HEADS: readonly Grid[] = [SHORT, LONG, BUN, CURLS, SCARFED, BRAID]

const TUNIC: Grid = ['.....2233344....', '....223334445...', '...1223333445...', '...122.3334.45..', '...112.3333.44..', '...bb..BoYB..f..', '......223334....', '......66.77.....', '.....666..77....', '.....66...77....', '.....888..888...']
const COAT: Grid = ['.....2233344....', '....223334445...', '...1223333445...', '...122.3334.45..', '...112.3333.44..', '...bb.22333..f..', '......223334....', '.....2223334....', '.....2223344....', '....22233.344...', '.....888..888...']
const GOWN: Grid = ['.....2233344....', '....223334445...', '...1223yy3445...', '...122.3334.45..', '...bb.2233344f..', '.....223334.....', '....22333344....', '...2223333444...', '..222333334444..', '.22233333344445.', '.12222333334444.']
const TROUSERS: Pal = { 6: '#3a3550', 7: '#54507a', 8: '#3a2430' }

const fig = (parts: readonly Part[], w = 16, h = 21): Figure => ({ w, h, parts })
const still = (draw: (c: Pix) => void): Part => ['', draw]
const breath = (draw: (c: Pix) => void): Part => ['dz-br', draw]
const nod = (draw: (c: Pix) => void): Part => ['dz-hd', draw]

// ---------- whoever is lost ----------

export function lostOne(look: number, hue: number): Figure {
  const pal: Pal = { ...cloth(hue, 0.38, 0.46), ...TROUSERS, ...skin(look + 2), ...hair(look) }
  return fig([
    breath(c => { c.spr(look % 2 ? COAT : TUNIC, 0, 10, pal); for (let i = 0; i < 6; i++) c.put(5 + i, 11 + i, 'B'); c.put(10, 15, 'b', 3, 3); c.put(10, 15, 'B', 3) }),
    nod(c => c.spr(HEADS[look % HEADS.length]!, 0, 0, pal)),
  ])
}

// ---------- the guides, one to each temper ----------

const TALL_HAT: Grid = ['.....11111......', '.....12221......', '.....12231......', '.....12231......', '.....YYYYY......', '...1111222221...']
const KERCHIEF: Grid = ['', '', '.....5555.......', '....445555544...', '...3444444443...', '..323333333333..', '.32.............', '.3..............']
const BRIM: Grid = ['.....22333......', '....2223333.....', '....2222333.....', '....kkkkkkk.....', '..11122222222...', '.1111222222222..']
const CROWN: Grid = ['...Y..Y..Y......', '...Y.YYY.Y......', '...YYYrYYY......', '...oYYYYYo......']
const lamplighter = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.3, 0.36), ...skin(0), ...hair(3), 8: '#241c30' }
  return fig([
    still(c => { for (let j = -8; j < 21; j++) c.put(15, j, j % 5 ? 'n' : 'N'); c.put(13, -9, 'g', 3); c.put(12, -8, 'g', 1, 3); c.put(13, -5, 'p') }),
    breath(c => c.spr(COAT, 0, 10, pal)),
    nod(c => { c.spr(SHORT, 0, 0, pal); c.spr(TALL_HAT, 0, -3, pal) }),
  ])
}
const cook = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.36, 0.42), ...TROUSERS, ...skin(1), ...hair(0) }
  return fig([
    breath(c => { c.spr(COAT, 0, 10, pal); c.put(7, 12, 'W', 4, 7); c.put(7, 12, 'G', 1, 7); c.put(8, 11, 'W', 2) }),
    breath(c => { for (let j = 0; j < 8; j++) c.put(13, 15 - j, 'g'); c.put(12, 6, 'g', 4, 2); c.put(13, 6, 'D', 2) }),
    nod(c => { c.spr(SHORT, 0, 0, pal); c.spr(KERCHIEF, 0, -2, pal) }),
  ])
}
const mapling = (h: number): Figure => {
  const ink = toHex([h, 0.5, 0.36])
  return fig([
    still(c => { c.put(5, 17, 'n', 1, 3); c.put(10, 17, 'n', 1, 3); c.put(4, 20, 'B', 3); c.put(10, 20, 'B', 3) }),
    breath(c => {
      // A sheet folded in three, each fold its own tone, its corners curling.
      for (let j = 0; j < 16; j++) for (let i = 0; i < 13; i++) c.put(2 + i, 2 + j + (i > 3 && i < 9 ? -1 : 0), i < 4 ? '#b79c6c' : i < 9 ? '#ead8a8' : '#cdb684')
      for (const [i, j, w] of [[3, 5, 3], [5, 6, 2], [7, 5, 1], [8, 6, 2], [10, 7, 2], [12, 8, 2], [4, 11, 2], [6, 12, 3]] as const) c.put(i, j, ink, w)
      c.put(11, 4, 'E', 2, 2); c.put(3, 8, 'u', 3); c.put(6, 9, 'u', 3); c.put(9, 10, 'u', 2)
      c.put(11, 13, 'r'); c.put(13, 13, 'r'); c.put(12, 14, 'r'); c.put(11, 15, 'r'); c.put(13, 15, 'r')
      c.put(14, 16, '#b79c6c', 2, 2); c.put(1, 1, '#ead8a8', 2, 2)
    }),
    ['dz-wag', c => { c.put(0, 8, '#cdb684', 2); c.put(15, 9, '#cdb684', 2) }],
  ])
}
const digger = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.22, 0.34), ...TROUSERS, ...skin(2), ...hair(3), k: '#1c1626' }
  return fig([
    still(c => { for (let j = 2; j < 18; j++) c.put(14, j, j % 6 ? 'b' : 'B'); c.put(12, 1, 'B', 5); c.put(12, 17, 'g', 5, 3); c.put(13, 20, 'g', 3); c.put(12, 17, 'G', 1, 3) }),
    breath(c => c.spr(TUNIC, 0, 10, pal)),
    nod(c => { c.spr(SHORT, 0, 0, pal); c.put(6, 7, 'D', 5, 2); c.put(7, 9, 'D', 3); c.spr(BRIM, 0, -2, pal) }),
  ])
}
const queen = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.5, 0.42), ...skin(3), ...hair(0) }
  return fig([
    ['dz-fa dz-slow3', c => { c.put(-1, 12, 'R', 4, 8); c.put(-3, 18, 'R', 5, 3) }], ['dz-fb dz-slow3', c => { c.put(-1, 12, 'R', 4, 8); c.put(-4, 18, 'R', 6, 3) }],
    breath(c => { c.spr(GOWN, 0, 10, pal); c.put(4, 10, 'W', 8); c.put(5, 10, 'k'); c.put(9, 10, 'k') }),
    nod(c => { c.spr(BUN.map(r => r.replace(/^\.HH|^\.HHH|^\.\.HHH/, m => '.'.repeat(m.length))), 0, 0, pal); c.spr(CROWN, 1, -3) }),
  ])
}
const kid = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.5, 0.48), ...TROUSERS, ...skin(2), ...hair(1) }
  return fig([
    breath(c => { c.spr(['.....3344.......', '....223444......', '....2.333.4.....', '....b.333.f.....', '.....66.77......', '.....66.77......', '.....88.888.....'], 0, 14, pal); c.put(10, 11, 'a', 1, 6); c.put(9, 16, 'b', 3) }),
    nod(c => { c.spr(SHORT, -1, 5, pal); c.put(5, 4, 'H', 1, 2); c.put(5, 4, pal.H!); c.put(8, 5, pal.i!, 2) }),
  ])
}
export const guideOne = (temper: string, hue: number): Figure => ({ dry: lamplighter, kind: cook, odd: mapling, grim: digger, proud: queen, young: kid }[temper] ?? lamplighter)(hue)

// ---------- the rivals; the one with your face is drawn from the hero ----------

const HOOD: Grid = ['......2233......', '.....223344.....', '....22233344....', '....2233kkk4....', '....223kkkk4....', '....223kkkk.....', '....2233kkk.....', '.....2233k......', '....2223334.....', '....222333......']
const hunter = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.34, 0.34), k: '#130d1a', b: '#6b3a2a', f: '#c98356', 8: '#1c1626' }
  return fig([
    ['dz-fa dz-slow3', c => { c.put(1, 12, pal[1]!, 4, 8); c.put(0, 17, pal[1]!, 3, 3) }], ['dz-fb dz-slow3', c => { c.put(1, 12, pal[1]!, 4, 8); c.put(-1, 17, pal[1]!, 3, 3) }],
    breath(c => { c.spr(COAT, 0, 10, pal); c.put(10, 13, 'B', 9); c.put(10, 14, 'b', 6); c.put(17, 9, 'g', 1, 9); c.put(18, 10, 'G', 1, 7); c.put(19, 13, 'W', 2) }),
    nod(c => c.spr(HOOD, 0, 0, pal)),
  ])
}
const saint = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.12, 0.6), ...skin(1), ...hair(3) }
  return fig([
    ['dz-pulse', c => { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; c.put(8 + Math.cos(a) * 9, 4 + Math.sin(a) * 9, i % 3 ? 'Y' : 'y') } }],
    breath(c => { c.spr(GOWN, 0, 10, pal); c.put(3, 14, 'r', 3, 2); c.put(12, 14, 'r', 3, 2); c.put(4, 16, 'R', 1, 2); c.put(13, 16, 'R'); c.put(6, 10, 'Y', 1, 8); c.put(9, 10, 'Y', 1, 8) }),
    nod(c => c.spr(LONG, 0, 0, pal)),
  ])
}
const gambler = (h: number): Figure => {
  const pal: Pal = { ...cloth(h, 0.5, 0.38), ...TROUSERS, ...skin(0), ...hair(4), k: '#1c1626' }
  return fig([
    breath(c => { c.spr(TUNIC, 0, 10, pal); c.put(7, 10, 'W', 3, 3); c.put(8, 11, 'r', 1, 2) }),
    ['dz-hop', c => { c.put(13, 9, 'Y', 2, 2); c.put(13, 9, 'y') }],
    nod(c => { c.spr(CURLS, 0, 0, pal); c.spr(BRIM.map(r => r.replace(/k/g, 'r')), 0, -2, pal); c.put(3, -6, 'W', 1, 3); c.put(4, -4, 'G', 1, 3); c.put(2, -5, 'G', 1, 2) }),
  ])
}
const RIVALS: Readonly<Record<string, (h: number) => Figure>> = { hunter, saint, debtor: gambler }
export const rivalOne = (id: string, hue: number): Figure | null => RIVALS[id]?.(hue) ?? null

// ---------- a coat with nobody in it ----------

export const keeperOne = (): Figure => {
  const pal: Pal = { ...cloth(222, 0.34, 0.46), k: '#07040c' }
  return fig([
    breath(c => {
      c.spr(['....445...544...', '...3445kkk5443..', '..33344kkk44333.', '..3233.4k4.3323.', '.223.334Y433.322', '.22..333Y333..22', '.22..223Y322..22', '.kk..222Y222..kk', '....2222.2222...', '...22222.22222..', '...2222...2222..'], 0, 9, pal)
      c.put(1, 16, 'W', 2, 2); c.put(14, 16, 'W', 2, 2)
    }),
    // The hat keeps its place over where a head would be.
    ['dz-float', c => { c.put(5, 1, pal[2]!, 7, 3); c.put(5, 1, pal[4]!, 6); c.put(5, 3, 'r', 7); c.put(2, 4, pal[2]!, 13); c.put(3, 4, pal[4]!, 8) }],
  ])
}
