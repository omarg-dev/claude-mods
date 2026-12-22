import type { GiftId, Save, Soul, VowId } from '../types'

import { heroFigure } from './cast'
import { Pix, figure, once, rand, toHex, toHsl } from './ink'
import type { Grid, Pal } from './ink'

// Souls: what outlives a run. Bosses drop shards all the way down. Each one
// makes the hero stronger for good, spent or not, and buys gifts that change how
// a run plays. A fresh start is made under a vow: a price, for more shards.
// Pure rules, like the rest of the game's.

export type Gift = { id: GiftId; name: string; base: number; most: number; what: string }
export const GIFTS: readonly Gift[] = [
  { id: 'fire', name: 'Soul fire', base: 2, most: 8, what: 'Fills as you fight. You choose when to let it go' },
  { id: 'past', name: 'Past self', base: 3, most: 8, what: 'The hero of your last run joins every fifth hit' },
  { id: 'life', name: 'Second life', base: 4, most: 3, what: 'Survive a deadly blow. Each boss you beat gives one back' },
  { id: 'memory', name: 'Memory', base: 5, most: 5, what: 'Keep part of your gear when you start over' },
  { id: 'harvest', name: 'Harvest', base: 5, most: 3, what: 'Bosses drop more shards' },
]

export type Vow = { id: VowId; name: string; text: string; shards: number; dmg?: number; hp?: number; foe?: number; gold?: number; charge?: number; hurt?: number; fall?: number; isDull?: boolean }
export const VOWS: Readonly<Record<VowId, Vow>> = {
  none: { id: 'none', name: 'No vow', text: 'An ordinary run.', shards: 1 },
  glass: { id: 'glass', name: 'Vow of glass', text: 'Half your health, 40% more damage.', shards: 1.5, hp: 0.5, dmg: 1.4 },
  giants: { id: 'giants', name: 'Vow of giants', text: 'Monsters have twice the health.', shards: 2, foe: 2 },
  hunger: { id: 'hunger', name: 'Vow of hunger', text: 'Half the gold, but soul fire fills twice as fast.', shards: 1.25, gold: 0.5, charge: 2 },
  fall: { id: 'fall', name: 'Vow of the fall', text: 'A defeat costs 10 floors. 25% more damage.', shards: 1.25, fall: 10, dmg: 1.25 },
  steel: { id: 'steel', name: 'Vow of steel', text: 'No critical hits, but blows hurt half as much.', shards: 1.25, isDull: true, hurt: 0.5 },
}

const NO_GIFTS: Record<GiftId, number> = { fire: 0, past: 0, life: 0, memory: 0, harvest: 0 }
export const freshSoul = (): Soul => ({ spent: 0, gifts: { ...NO_GIFTS }, charge: 0, hits: 0, lives: 0, paid: 0, vow: 'none' })
export const soulOf = (s: Pick<Save, 'soul'>): Soul => s.soul ?? freshSoul()
export const vowOf = (s: Pick<Save, 'soul'>): Vow => VOWS[soulOf(s).vow] ?? VOWS.none

export const giftCost = (g: Gift, level: number) => Math.round(g.base * 1.7 ** level)
export const toSpend = (s: Save) => Math.max(0, s.shards - soulOf(s).spent)
export const giftsReady = (s: Save) => GIFTS.filter(g => soulOf(s).gifts[g.id] < g.most && toSpend(s) >= giftCost(g, soulOf(s).gifts[g.id])).length

// ---------- what each gift does at a level ----------

export const HITS_TO_FILL = 30
export const MOST_CHARGE = 2
// A full bar, in plain hits.
export const firePower = (level: number) => (level === 0 ? 0 : 6 + level * 6)
export const FIRE_FLOORS = 5
export const PAST_EVERY = 5
export const pastPower = (level: number) => (level === 0 ? 0 : 0.5 + level * 0.5)
export const memoryShare = (level: number) => level * 0.12
export const bossShards = (s: Save, floor: number) => Math.round((2 + Math.floor(floor / 100) + soulOf(s).gifts.harvest) * vowOf(s).shards)

export function giftEffect(id: GiftId, level: number): string {
  switch (id) {
    case 'fire':
      return level === 0 ? 'nothing yet' : `a full bar hits like ${firePower(level)} blows`
    case 'past':
      return level === 0 ? 'you fight alone' : `${pastPower(level)}× damage`
    case 'life':
      return level === 0 ? 'none' : `${level} ${level > 1 ? 'lives' : 'life'}`
    case 'memory':
      return `keep ${Math.round(memoryShare(level) * 100)}%`
    case 'harvest':
      return `+${level} a boss`
  }
}

export function giveGift(s: Save, id: GiftId, now: number): Save | string {
  const gift = GIFTS.find(g => g.id === id)
  if (gift === undefined) return 'No such gift.'
  const soul = soulOf(s)
  const level = soul.gifts[id]
  if (level >= gift.most) return `${gift.name} is as strong as it gets.`
  const price = giftCost(gift, level)
  if (toSpend(s) < price) return `${gift.name} needs ${price} shards.`
  return {
    ...s,
    soul: { ...soul, spent: soul.spent + price, gifts: { ...soul.gifts, [id]: level + 1 }, lives: id === 'life' ? soul.lives + 1 : soul.lives, giftAt: now },
    log: [...s.log, `${gift.name} grew to level ${level + 1}.`].slice(-6),
  }
}

// The vows on offer for the next run: the same three however often one looks.
export function vowsFor(s: Save): readonly Vow[] {
  const left = (Object.keys(VOWS) as VowId[]).filter(v => v !== 'none' && v !== soulOf(s).vow && (v !== 'hunger' || soulOf(s).gifts.fire > 0))
  const seed = s.story?.seed ?? s.ascensions
  const picked = Array.from({ length: 3 }, (_, i) => left.splice(Math.floor(rand(seed % 9973, i + 5) * left.length), 1)[0]).filter(v => v !== undefined)
  return [...picked, 'none' as const].map(v => VOWS[v])
}

// ---------- the gifts' pictures ----------

const SOUL: Pal = { 1: '#2c1d4a', 2: '#553a8c', 3: '#8b63d6', 4: '#bfa0f5', 5: '#f1e8ff' }
const ART: Record<Exclude<GiftId, 'past'>, Grid> = {
  fire: ['......2.......', '......22......', '..2...332.....', '..22.23332....', '...3223432....', '..233.34432...', '.2333344432.2.', '.23344445332..', '2334445544332.', '2344455554332.', '2344555554432.', '.234555554332.', '.23445554432..', '..2344444332..', '...22333322...'],
  life: ['..222....222..', '.23332..23332.', '2344332233332.', '24543333333332', '24433333333332', '23433333333322', '.2333333333321', '..23333333321.', '...233333321..', '....2333321...', '.....23321....', '......221.....'],
  memory: ['.1111111111111', '12333333333332', '12344444444332', '12345555544332', '12344444444332', '12345555554332', '12344444444332', '12345554444332', '12344444444332', '12344444444332', '12333333333332', '15555555555551', '14444444444441', '.1111111111111'],
  harvest: ['......5.......', '.....454......', '.....4543..5..', '....24543.454.', '.5..24443.4532', '4542244432443.', '45324444324432', '44322444324432', '24322444324332', '24332344323322', '.2332333222321', '..222322222211', '...2222222111.', '.....111111...'],
}
export function ghostGrade(hex: string): string {
  const l = toHsl(hex)[2]
  return toHex([262, 0.62, Math.min(0.95, 0.22 + l * 0.78)])
}
export function giftIcon(id: GiftId, isLit: boolean): string {
  const art = once(`gift ${id}`, () => {
    if (id === 'past') return `<g transform="translate(4 2)">${figure(heroFigure(1), ghostGrade)}</g>`
    const g = ART[id]
    const c = new Pix(14, g.length)
    c.spr(g, 0, 0, SOUL)
    return `<g transform="translate(5 ${Math.round((24 - g.length) / 2)})">${c.svg()}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" shape-rendering="crispEdges"><rect width="48" height="48" rx="8" fill="#16111f" shape-rendering="auto"/><g transform="scale(2)" opacity="${isLit ? 1 : 0.4}">${art}</g></svg>`
}
