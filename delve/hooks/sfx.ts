import type { Save } from '../types'

// Delve's own sound effects: which one a change to the save calls for. The
// files are in sfx/. The desktop app plays them only while its window is in
// front and the speaker in the chat's title bar is on.

// The story's own: a page turned, a scene opening, and what each moment weighs.
export type StorySfx = `story-${'page' | 'open' | 'doom' | 'warm' | 'strange' | 'choice' | 'end'}`
export type Sfx = StorySfx | 'fire' | 'gift' | 'hit' | 'crit' | 'hurt' | 'kill' | 'boss' | 'lose' | 'chest' | 'open' | 'buy' | 'ascend'

// A plain hit comes with every tool call, so it is the quietest by far.
const GAIN: Record<Sfx, number> = { hit: 0.28, crit: 0.5, hurt: 0.45, kill: 0.5, boss: 0.8, lose: 0.6, chest: 0.5, open: 0.6, buy: 0.5, ascend: 0.8, fire: 0.85, gift: 0.6, 'story-page': 0.4, 'story-open': 0.7, 'story-doom': 0.8, 'story-warm': 0.6, 'story-strange': 0.65, 'story-choice': 0.6, 'story-end': 0.8 }

export function sfxFor(was: Save, is: Save): Sfx | null {
  if (is.ascensions > was.ascensions) return 'ascend'
  if (is.soul?.firedAt !== undefined && is.soul.firedAt !== was.soul?.firedAt) return 'fire'
  if (is.soul?.giftAt !== undefined && is.soul.giftAt !== was.soul?.giftAt) return 'gift'
  if (is.lastBuy !== undefined && is.lastBuy.at !== was.lastBuy?.at) return 'buy'
  if (was.chest !== null && is.chest === null) return is.gold > was.gold ? 'open' : null
  if (was.chest === null && is.chest !== null) return 'chest'
  if (is.kills > was.kills) return was.monster.isBoss ? 'boss' : 'kill'
  if (is.lastHit === null || is.lastHit === was.lastHit) return null
  if (is.soul?.savedAt !== undefined && is.soul.savedAt !== was.soul?.savedAt) return 'gift'
  if (is.lastHit.isHurt) return is.lastHit.text === 'DEFEATED' ? 'lose' : 'hurt'
  return is.lastHit.isCrit ? 'crit' : 'hit'
}

// Hits closer together than this are heard as one.
export const HIT_GAP_MS = 220

export const fileOf = (sfx: Sfx, turn: number) => `sfx/${sfx === 'hit' ? `hit-${(turn % 3) + 1}` : sfx}.wav`

// How loud, by the session twin's own volume and mute where it is running. The
// volume counts by its root, so that a low one still leaves the hits audible.
export function gainOf(sfx: Sfx, twin: unknown): number {
  const p = (typeof twin === 'object' && twin !== null ? twin : {}) as { volume?: unknown; isMuted?: unknown }
  if (p.isMuted === true) return 0
  const volume = typeof p.volume === 'number' ? Math.min(1, Math.max(0, p.volume)) : 0.6
  return Math.round(GAIN[sfx] * Math.sqrt(volume) * 1000) / 1000
}
