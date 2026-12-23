import type { Monster, Save, Soul, Story, UpgradeId, VowId } from '../types'

import { blowText, cssFor, foe, gearArt, healthBar, scene, soulBar, textScale, words } from './pixels'
import { FIRE_FLOORS, HITS_TO_FILL, MOST_CHARGE, PAST_EVERY, VOWS, bossShards, firePower, freshSoul, memoryShare, pastPower, soulOf, vowOf } from './soul'
import { boonOf, dueOn, finalOf, freshStory, isPaused, renew } from './story'

// Delve: the rules. Pure functions only, so they can be tested and previewed
// outside the engine.

export type Move = { name: string; mult: number; bonusGold: number }

export function moveFor(tool: string): Move {
  if (/^(Bash|PowerShell)$/.test(tool)) return { name: 'Fireball', mult: 1.5, bonusGold: 0 }
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) return { name: 'Slash', mult: 1.2, bonusGold: 0 }
  if (/^(Read|Glob|Grep|LS)$/.test(tool)) return { name: 'Scout', mult: 0.6, bonusGold: 1 }
  if (/^(Agent|Task|Workflow)$/.test(tool)) return { name: 'Summon', mult: 4, bonusGold: 0 }
  if (/^(WebFetch|WebSearch)$/.test(tool) || /browser|chrome/i.test(tool)) return { name: 'Arcane bolt', mult: 1.3, bonusGold: 0 }
  if (tool.startsWith('mcp__')) return { name: 'Rune', mult: 1, bonusGold: 0 }
  return { name: 'Jab', mult: 0.8, bonusGold: 0 }
}

export type UpgradeSpec = { id: UpgradeId; name: string; base: number; what: string }

export const UPGRADES: readonly UpgradeSpec[] = [
  { id: 'blade', name: 'Blade', base: 10, what: 'Every hit does more damage' },
  { id: 'armor', name: 'Armor', base: 20, what: 'More health, and hits hurt less' },
  { id: 'coin', name: 'Lucky coin', base: 15, what: 'Monsters drop more gold' },
  { id: 'eye', name: 'Keen eye', base: 25, what: 'More critical hits, which do triple damage' },
  { id: 'familiar', name: 'Familiar', base: 60, what: 'A pet that attacks by itself while Claude works' },
  { id: 'mine', name: 'Gold mine', base: 100, what: 'Earns gold while you are away' },
]

// How deep this run goes: 100 floors, and 100 more after every fresh start.
export const lastFloor = (s: Save) => 100 * (s.ascensions + 1)

export const cost = (spec: UpgradeSpec, level: number) => Math.round(spec.base * 1.6 ** level)
// Every shard ever found counts, also once it is spent.
export const SHARD_WORTH = 0.04
export const soulMult = (s: Save) => 1 + s.shards * SHARD_WORTH
export const maxHp = (s: Save) => Math.round((20 + s.up.armor * 10) * (vowOf(s).hp ?? 1))
// What was picked in the story counts in the fight too.
export const baseDamage = (s: Save) => (2 + s.up.blade * 2) * soulMult(s) * (1 + boonOf(s.story).dmg) * (vowOf(s).dmg ?? 1)
export const critChance = (s: Save) => vowOf(s).isDull === true ? 0 : Math.max(0, Math.min(0.7, 0.05 + s.up.eye * 0.03 + boonOf(s.story).crit))

const minePerHour = (s: Save) => 0.5 * s.up.mine * s.floor * 60 * soulMult(s)

// What an upgrade gives at the level the save holds, in figures.
function effectAt(s: Save, id: UpgradeId): string {
  switch (id) {
    case 'blade':
      return `${fmt(baseDamage(s))} damage`
    case 'armor':
      return `${maxHp(s)} health`
    case 'coin':
      return `+${s.up.coin * 15}% gold`
    case 'eye':
      return `${Math.round(critChance(s) * 100)}% chance`
    case 'familiar':
      return s.up.familiar === 0 ? 'no pet' : `${fmt(Math.max(1, baseDamage(s) * 0.5 * s.up.familiar))} damage`
    case 'mine':
      return `${fmt(minePerHour(s))} gold an hour`
  }
}

// Now, and after buying one more level.
export const effect = (s: Save, id: UpgradeId) => ({
  now: effectAt(s, id),
  then: effectAt({ ...s, up: { ...s.up, [id]: s.up[id] + 1 } }, id),
})

export const affordable = (s: Save) => UPGRADES.filter(u => s.gold >= cost(u, s.up[u.id])).length

// Health grows with the square of the floor: about as fast as upgrades and soul
// shards grow the hero, so the last floor of every run can be reached.
export function monsterFor(floor: number): Monster {
  const { name, sprite, isBoss } = foe(floor)
  const hp = Math.round((8 + floor * 2 + floor * floor * 0.16) * (isBoss ? 6 : 1))
  return { name, sprite, hp, max: hp, isBoss }
}

// The same, with whoever this run's story has waiting on its last floor.
export function foeOn(s: Save, floor: number): Monster {
  const plain = monsterFor(floor)
  const hp = Math.round(plain.max * (vowOf(s).foe ?? 1))
  const m = { ...plain, hp, max: hp }
  const final = s.story === undefined || floor < lastFloor(s) ? null : finalOf(s.story)
  return final === null ? m : { ...m, ...final }
}

// A story's seed, from when its run began and what came before it.
const seedOf = (now: number, s?: Save) => ((Math.floor(now) ^ Math.imul((s?.kills ?? 0) + 11, 2654435761) ^ Math.imul((s?.gold ?? 0) + 7, 40503)) >>> 0) % 1_000_000_007

// The rules' version. A save from the 20-floor game, or from before the ten
// areas, keeps all it earned; only its monster is replaced, by the one that now
// lives on that floor.
const RULES = 3
export function migrate(s: Save): Save {
  const isNew = s.story?.v === 2
  const story = isNew ? s.story! : renew(s.story, seedOf(s.lastSeen, s), s.floor, lastFloor(s), s.isCleared === true)
  if (s.rules === RULES) return isNew ? s : { ...s, story }
  const m = monsterFor(s.floor)
  const left = s.monster.max > 0 ? s.monster.hp / s.monster.max : 1
  return { ...s, story, rules: RULES, monster: { ...m, hp: Math.max(1, Math.round(m.max * left)) } }
}

export function newSave(now: number): Save {
  return {
    story: freshStory(seedOf(now)),
    rules: RULES,
    gold: 0,
    floor: 1,
    best: 1,
    kills: 0,
    hp: 20,
    monster: monsterFor(1),
    up: { blade: 0, coin: 0, eye: 0, armor: 0, familiar: 0, mine: 0 },
    shards: 0,
    soul: freshSoul(),
    ascensions: 0,
    lastSeen: now,
    log: ['You enter the dungeon.'],
    chest: null,
    lastHit: null,
  }
}

const say = (s: Save, line: string): string[] => [...s.log, line].slice(-6)
const fmt = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))
export { fmt }

export function killGold(s: Save, m: Monster): number {
  return Math.round((3 + s.floor * 1.5) * (1 + s.up.coin * 0.15) * (m.isBoss ? 5 : 1) * soulMult(s) * (1 + boonOf(s.story).gold) * (vowOf(s).gold ?? 1))
}

// `dmg` lands on the monster. If it falls, its gold and, from a boss not beaten
// in this run before, its soul shards are the hero's, and the next steps up.
function land(s: Save, dmg: number, now: number): Save {
  const left = s.monster.hp - dmg
  if (left > 0) return { ...s, monster: { ...s.monster, hp: left } }
  const gold = killGold(s, s.monster)
  // The last boss stands up again: its floor is where a run waits to restart.
  const isEnd = s.floor >= lastFloor(s)
  const floor = isEnd ? s.floor : s.floor + 1
  const soul = soulOf(s)
  const isPaid = s.monster.isBoss && s.floor > soul.paid
  const shards = isPaid ? bossShards(s, s.floor) : 0
  return {
    ...s,
    gold: s.gold + gold,
    shards: s.shards + shards,
    ...(isPaid ? { soul: { ...soul, paid: s.floor, lives: Math.min(soul.gifts.life, soul.lives + 1) } } : {}),
    kills: s.kills + 1,
    floor,
    best: Math.max(s.best, floor),
    isCleared: s.isCleared === true || isEnd,
    monster: foeOn(s, floor),
    ...(s.story === undefined ? {} : { story: { ...s.story, peak: Math.max(s.story.peak, floor) } }),
    lastKill: now,
    log: say(s, `${s.monster.isBoss ? 'BOSS ' : ''}${s.monster.name} falls (+${fmt(gold)}g${shards > 0 ? `, +${shards} soul shards` : ''}). ${isEnd ? 'The dungeon is cleared!' : `Floor ${floor}.`}`),
  }
}

// One hit by the hero. `roll` is a number in [0, 1).
export function strike(s: Save, move: Move, roll: number, now: number, who = 'You'): Save {
  if (isPaused(s)) return s
  const isYou = who === 'You'
  const was = soulOf(s)
  const hits = was.hits + (isYou ? 1 : 0)
  // Every fifth of the hero's own hits, the one from the last run hits as well.
  const isEcho = isYou && was.gifts.past > 0 && hits % PAST_EVERY === 0
  const isCrit = roll < critChance(s)
  const blow = move.mult * (isCrit ? 3 : 1) + (isEcho ? pastPower(was.gifts.past) : 0)
  const dmg = Math.max(1, Math.round(baseDamage(s) * blow))
  const fill = was.gifts.fire === 0 ? 0 : ((isYou ? 1 : 0.4) * (vowOf(s).charge ?? 1)) / HITS_TO_FILL
  const soul: Soul = { ...was, hits, charge: Math.min(MOST_CHARGE, was.charge + fill), ...(isEcho ? { echoAt: now } : {}) }
  const text = `${isYou ? move.name : who} -${dmg}${isCrit ? ' CRIT' : ''}`
  return land({ ...s, soul, gold: s.gold + move.bonusGold, lastHit: { text, isCrit, isHurt: false, at: now } }, dmg, now)
}

// All the soul fire there is, at once. What one monster does not take burns on
// into the next, a few floors deep.
export function unleash(s: Save, now: number): Save | string {
  if (isPaused(s)) return 'Watch the scene first: the game is paused.'
  const was = soulOf(s)
  if (was.charge < 1) return 'The soul fire is not full yet.'
  const dmg = Math.max(1, Math.round(baseDamage(s) * firePower(was.gifts.fire) * was.charge))
  let out: Save = { ...s, soul: { ...was, charge: 0, firedAt: now }, lastHit: { text: `Soul fire -${dmg}`, isCrit: true, isHurt: false, at: now } }
  let left = dmg
  let fell = 0
  while (left > 0 && fell < FIRE_FLOORS) {
    const hp = out.monster.hp
    const isDown = left >= hp
    const isLast = out.floor >= lastFloor(out)
    out = land(out, left, now)
    if (!isDown) break
    left -= hp
    fell += 1
    // It stops where the story has something to show.
    if (isLast || dueOn(out, now) !== null) break
  }
  return fell > 1 ? { ...out, log: say(out, `Soul fire burned through ${fell} floors.`) } : out
}

// A failed tool call: the monster lands a hit.
export function hurt(s: Save, now: number): Save {
  if (isPaused(s)) return s
  // Deep monsters hit hard enough that armor counts, but no one blow takes more
  // than three fifths of all the health there can be.
  const dmg = Math.min(Math.ceil(maxHp(s) * 0.6), Math.max(1, Math.round(((3 + s.floor * 0.35 + s.floor * s.floor * 0.003) * (s.monster.isBoss ? 1.6 : 1) * 10 * (1 - boonOf(s.story).guard) * (vowOf(s).hurt ?? 1)) / (10 + s.up.armor))))
  const hp = s.hp - dmg
  if (hp > 0) {
    return { ...s, hp, lastHit: { text: `${s.monster.name} hits -${dmg}`, isCrit: false, isHurt: true, at: now } }
  }
  const soul = soulOf(s)
  if (soul.lives > 0) {
    return {
      ...s,
      hp: Math.ceil(maxHp(s) / 2),
      soul: { ...soul, lives: soul.lives - 1, savedAt: now },
      ...(s.story === undefined ? {} : { story: { ...s.story, saved: true } }),
      lastHit: { text: 'Second life', isCrit: false, isHurt: true, at: now },
      log: say(s, `${s.monster.name} should have finished you. Your second life did not agree.`),
    }
  }
  const floor = Math.max(1, s.floor - (vowOf(s).fall ?? 3))
  return {
    ...s,
    hp: maxHp(s),
    floor,
    monster: foeOn(s, floor),
    ...(s.story === undefined ? {} : { story: { ...s.story, falls: s.story.falls + 1 } }),
    lastHit: { text: 'DEFEATED', isCrit: false, isHurt: true, at: now },
    log: say(s, `Defeated by ${s.monster.name}! You retreat to floor ${floor}.`),
  }
}

// A finished turn: the party camps, and sometimes finds a chest.
export function camp(s: Save, roll: number, now: number): Save {
  if (isPaused(s)) return s
  const healed = Math.min(maxHp(s), s.hp + Math.ceil(maxHp(s) * 0.4 * (1 + boonOf(s.story).rest)))
  const next = { ...s, hp: healed }
  if (roll < 0.35 && s.chest === null) {
    const gold = killGold(s, s.monster) * 3
    return { ...next, chest: { gold, expiresAt: now + 10 * 60_000 }, log: say(s, 'A treasure chest appears!') }
  }
  return next
}

export function openChest(s: Save, now: number): Save {
  if (s.chest === null) return s
  if (now > s.chest.expiresAt) return { ...s, chest: null, log: say(s, 'The chest crumbles to dust.') }
  return { ...s, gold: s.gold + s.chest.gold, chest: null, log: say(s, `Chest opened: +${fmt(s.chest.gold)}g`) }
}

export function buy(s: Save, id: UpgradeId, now = 0): Save | string {
  const spec = UPGRADES.find(u => u.id === id)
  if (spec === undefined) return 'No such upgrade.'
  const price = cost(spec, s.up[id])
  if (s.gold < price) return `${spec.name} needs ${fmt(price)}g.`
  const up = { ...s.up, [id]: s.up[id] + 1 }
  const next = { ...s, gold: s.gold - price, up }
  return { ...next, lastBuy: { id, at: now }, hp: id === 'armor' ? s.hp + 10 : s.hp, log: say(s, `${spec.name} upgraded to level ${up[id]}.`) }
}

// What clearing the last floor is worth, on top of what the bosses dropped.
export const shardsFor = (s: Save) => Math.round((lastFloor(s) / 5) * vowOf(s).shards)

export function ascend(s: Save, now: number, vow: VowId = 'none'): Save | string {
  if (s.isCleared !== true) return `Beat the boss of floor ${lastFloor(s)} first.`
  const gained = shardsFor(s)
  const fresh = newSave(now)
  const story: Story = freshStory(seedOf(now, s), s.story?.legacy)
  const was = soulOf(s)
  const kept = memoryShare(was.gifts.memory)
  const up = Object.fromEntries((Object.keys(s.up) as UpgradeId[]).map(k => [k, Math.floor(s.up[k] * kept)])) as Save['up']
  const soul: Soul = { ...freshSoul(), spent: was.spent, gifts: was.gifts, lives: was.gifts.life, vow, past: { armor: s.up.armor, blade: s.up.blade } }
  const made: Save = {
    ...fresh,
    story,
    up,
    soul,
    shards: s.shards + gained,
    ascensions: s.ascensions + 1,
    best: s.best,
    log: [`A new run, ${lastFloor(s) + 100} floors deep. +${gained} soul shards.${vow === 'none' ? '' : ` ${VOWS[vow].name}: ${VOWS[vow].text}`}`],
  }
  return { ...made, hp: maxHp(made), monster: foeOn(made, 1) }
}

// Gold the mine made while the person was away, capped at 8 hours.
export function offline(was: Save, now: number): { save: Save; gold: number } {
  // The longest time away in this run: the story may ask about it.
  const hours = was.lastSeen === 0 ? 0 : (now - was.lastSeen) / 3_600_000
  const s = was.story === undefined || hours <= was.story.awayHours ? was : { ...was, story: { ...was.story, awayHours: hours } }
  const minutes = Math.min(480, Math.max(0, (now - s.lastSeen) / 60_000))
  const gold = Math.round(s.up.mine * 0.5 * s.floor * minutes * soulMult(s))
  if (gold <= 0) return { save: { ...s, lastSeen: now }, gold: 0 }
  return { save: { ...s, gold: s.gold + gold, lastSeen: now, log: say(s, `Your mine produced ${fmt(gold)}g while you were away.`) }, gold }
}

// ---------- art ----------

const ago = (at: number | undefined, now: number, within: number) => (at !== undefined && now - at < within ? Math.max(0, now - at) : null)

// The picture for a panel `width` points wide: every art pixel a whole number of
// points, and more room on a wider panel instead of larger people. It is drawn a
// little too wide, and the panel cuts its sides, so it is never stretched.
const ROWS = 60
const GROUND = 49
export function frameFor(width: number): { cols: number; height: number; unit: number } {
  const unit = Math.max(3, Math.min(5, Math.round(width / 140)), Math.ceil((width * 1.05) / 200))
  return { cols: Math.max(108, Math.min(200, Math.ceil((width * 1.05) / unit))), height: ROWS * unit, unit }
}

// What of the hero's soul shows in the fight.
export const soulView = (s: Save, now: number) => {
  const soul = soulOf(s)
  return { past: soul.gifts.past > 0 ? (soul.past ?? { armor: s.up.armor, blade: s.up.blade }) : null, isEcho: soul.echoAt !== undefined && soul.echoAt === s.lastHit?.at, fireAge: ago(soul.firedAt, now, 1600) }
}

// The number in the words of a blow: "Slash -1.2k CRIT".
const taken = (text: string) => {
  const [, n = '0', by = ''] = /-([\d.]+)([kMB]?)/.exec(text) ?? []
  return Number(n) * ({ k: 1e3, M: 1e6, B: 1e9 }[by] ?? 1)
}

// The fight, `COLS` art pixels wide, with the health bars and the damage written
// in the same pixels.
export function arena(s: Save, now: number, isBusy = true, COLS = 128, U = 3): string {
  const m = s.monster
  const hitAge = ago(s.lastHit?.at, now, 4000)
  const hit = s.lastHit !== null && hitAge !== null ? { ...s.lastHit, age: hitAge } : null
  const boughtAge = ago(s.lastBuy?.at, now, 2600)
  const drawn = scene(
    {
      floor: s.floor,
      hue: m.hue,
      isBusy,
      now,
      up: s.up,
      hasChest: s.chest !== null && now < s.chest.expiresAt,
      hit,
      killAge: ago(s.lastKill, now, 1600),
      soul: soulView(s, now),
      bought: s.lastBuy != null && boughtAge !== null ? { id: s.lastBuy.id, age: boughtAge } : null,
    },
    COLS,
    ROWS,
    GROUND,
  )
  // What the last blow took, as a share of the whole.
  const cost = hit === null || hit.age > 1500 ? 0 : taken(hit.text)
  const lost = { you: hit?.isHurt ? cost / maxHp(s) : 0, foe: hit !== null && !hit.isHurt && s.lastKill !== s.lastHit?.at ? Math.min(1, cost / m.max) : 0 }
  // In from the sides by what the panel may cut off.
  const pad = 4 + Math.ceil(COLS * 0.03)
  const BAR = 36
  const bars = healthBar(pad, 5, BAR, s.hp / maxHp(s), lost.you, 'you') + healthBar(COLS - pad - BAR, 5, BAR, m.hp / m.max, lost.foe, m.isBoss ? 'boss' : 'foe') + (soulOf(s).gifts.fire > 0 ? soulBar(pad, 11, BAR, soulOf(s).charge) : '')
  const k = textScale(U)
  const name = words(m.name, drawn.foeX, GROUND + (ROWS - GROUND - 5 * k) / 2, m.isBoss ? '#ffc9a8' : '#e4e0f0', 'middle', [pad, COLS - pad], k)
  const floor = words(String(s.floor), COLS / 2, 7.5 - 2.5 * k, '#e4e0f0', 'middle', undefined, k)
  const blow = hit === null ? '' : `<g class="hit">${words(blowText(hit.text, hit.isCrit), hit.isHurt ? drawn.heroX + 8 : drawn.foeX, Math.max(hit.isHurt && soulOf(s).gifts.fire > 0 ? 17 : 12, (hit.isHurt ? GROUND - 34 : drawn.foeTop) - 4 - 6 * k), hit.isHurt ? '#ff8f8f' : hit.isCrit ? '#ffd23f' : '#ffffff', 'middle', [pad, COLS - pad], k)}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * U} ${ROWS * U}" width="${COLS * U}" height="${ROWS * U}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
<style>${cssFor(drawn.svg + bars)}
.hit{animation:pop 1.4s steps(1) -${Math.round(hit?.age ?? 0)}ms both}
@keyframes pop{0%{opacity:0;transform:translateY(4px)}5%{opacity:1;transform:translateY(2px)}10%{transform:translateY(0)}15%{transform:translateY(-2px)}22%{transform:translateY(-1px)}60%{transform:translateY(-2px)}85%{opacity:0.6;transform:translateY(-3px)}100%{opacity:0;transform:translateY(-3px)}}
</style>
<g transform="scale(${U})">${drawn.svg}<g style="--a:${Math.round(hit?.age ?? 9000)}ms">${bars}</g>${floor}${name}${blow}</g>
</svg>`
}

const tileOf = (art: string, isLit: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" shape-rendering="crispEdges"><rect width="48" height="48" rx="8" fill="#14121c" shape-rendering="auto"/><g transform="scale(2)" opacity="${isLit ? 1 : 0.45}">${art}</g></svg>`

// One upgrade's picture, on a dark tile: what is worn now, or the first of its
// looks while it is not owned. Dim until it is owned or in reach.
export function upgradeIcon(id: UpgradeId, level: number, isLit: boolean): string {
  const shown = level === 0 && (id === 'familiar' || id === 'mine' || id === 'coin' || id === 'eye') ? 1 : level
  return tileOf(gearArt(id, shown, 24), isLit)
}

// ---------- tips ----------

export type Tip = { title: string; text: string; art: UpgradeId; level: number }

// One at a time, each short enough to read at a glance.
export const TIPS: readonly Tip[] = [
  { title: 'Claude fights, you shop', text: 'Every step Claude takes is a hit.', art: 'blade', level: 1 },
  { title: 'Some hits are bigger', text: 'Agents hit hardest, then commands, then edits.', art: 'blade', level: 8 },
  { title: 'Failures hurt', text: 'When a step fails, the monster hits you.', art: 'armor', level: 4 },
  { title: 'Scenes stop the game', text: 'Nothing moves until you have watched. Take your time.', art: 'eye', level: 4 },
  { title: 'Your picks count', text: 'They change the fight now, and people remember them.', art: 'eye', level: 8 },
  { title: 'Some scenes hide', text: 'What you wear, own and do can open them.', art: 'armor', level: 8 },
  { title: 'No health left?', text: 'You fall back 3 floors and carry on.', art: 'armor', level: 0 },
  { title: 'Chests crumble', text: 'They show up after replies and last 10 minutes.', art: 'coin', level: 8 },
  { title: 'Gear changes your look', text: 'Watch for it at levels 1, 4, 8, 13 and 20.', art: 'armor', level: 20 },
  { title: 'Pets never rest', text: 'They attack on their own while Claude works.', art: 'familiar', level: 13 },
  { title: 'Mines pay while you sleep', text: 'Up to 8 hours of gold.', art: 'mine', level: 8 },
  { title: 'A boss every 10 floors', text: 'Six times the health, five times the gold.', art: 'eye', level: 13 },
  { title: 'Bosses drop soul shards', text: 'Spend them on gifts you keep in every run.', art: 'eye', level: 13 },
  { title: 'Save your soul fire', text: 'It holds two full bars. Bosses hate it.', art: 'blade', level: 20 },
  { title: 'Clear the last floor', text: 'Then start over under a vow, 100 floors deeper.', art: 'eye', level: 20 },
]

export const tipIcon = (tip: Tip) => tileOf(gearArt(tip.art, tip.level, 24), true)
