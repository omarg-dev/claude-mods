export type UpgradeId = 'blade' | 'coin' | 'eye' | 'armor' | 'familiar' | 'mine'

export type Monster = {
  name: string
  sprite: number
  hp: number
  max: number
  isBoss: boolean
  // Its own color, where the story has made it someone.
  hue?: number
}

export type Chest = { gold: number; expiresAt: number }

export type GiftId = 'fire' | 'past' | 'life' | 'memory' | 'harvest'
export type VowId = 'none' | 'glass' | 'giants' | 'hunger' | 'fall' | 'steel'

// What outlives a run. `charge` is the soul fire's, 1 a full bar; `paid` the
// deepest boss that has dropped its shards this run; `past` the gear the last
// run ended in.
export type Soul = {
  spent: number
  gifts: Record<GiftId, number>
  charge: number
  hits: number
  lives: number
  paid: number
  vow: VowId
  past?: { armor: number; blade: number }
  echoAt?: number
  firedAt?: number
  savedAt?: number
  giftAt?: number
}

// What the endings so far leave behind, from run to run.
export type Legacy = { ends: string[]; plots: string[]; runs: number; spared: number; struck: number; lastGuide: string }

export type Pick = { tag: string; boon: { dmg?: number; gold?: number; crit?: number; guard?: number; rest?: number } }

// This run's story: all of it follows from the seed and the picks. `seen` is how
// many of its scenes were watched, `peak` the deepest floor of the run.
export type Story = { seed: number; picks: Pick[]; seen: number; peak: number; legacy: Legacy }

// The scene on stage in this chat, with the hero's gear as it was when it began.
export type Show = { story: Story; ascensions: number; up: Record<UpgradeId, number>; scene: number; shot: number; at: number; isReplay: boolean }

export type Save = {
  gold: number
  floor: number
  best: number
  kills: number
  hp: number
  monster: Monster
  up: Record<UpgradeId, number>
  // All the soul shards ever found, spent or not.
  shards: number
  soul?: Soul
  ascensions: number
  lastSeen: number
  log: string[]
  chest: Chest | null
  // How many upgrades the gold covers, counted at each save for the twin's HUD.
  canBuy?: number
  // How many scenes wait to be watched, for the same.
  scenes?: number
  // How many soul gifts the shards cover, and the health the hero can have.
  gifts?: number
  hpMax?: number
  story?: Story
  lastHit: { text: string; isCrit: boolean; isHurt: boolean; at: number } | null
  // Absent in a save from before runs were 100 floors long.
  rules?: number
  // Whether this run's last boss has fallen, so a new run may start.
  isCleared?: boolean
  lastKill?: number
  lastBuy?: { id: UpgradeId; at: number }
}

declare module 'claude-code' {
  interface PluginState {
    delve: { game: Shaped<Save>; isBusy: boolean; isHelpOpen: boolean; tip: number; hasSfx: boolean; show: Show | null; isResetting: boolean }
  }
}
