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

// What outlives a run of the story: how each act ended ('1:home'), what was
// picked for good, which finds were found, and how many acts are over. The other
// fields are for a chat still on the version before this one.
export type Legacy = { ends: string[]; marks: string[]; found: string[]; acts: number; runs: number; plots: string[]; spared: number; struck: number; lastGuide: string }

export type Pick = { tag: string; boon: { dmg?: number; gold?: number; crit?: number; guard?: number; rest?: number } }

// This run's story. `act` is which part of the whole it tells (-1: none), `from`
// the floor it began on, `step` how many of the act's scenes were watched,
// `finds` how many others. `at` and `lastAt` are the floor and time of the last
// one. While one is `due`, the game stands still.
export type Story = {
  v: 2
  seed: number
  act: number
  from: number
  step: number
  at: number
  lastAt: number
  finds: number
  due: { key: string; floor: number; since: number } | null
  last: { key: string; floor: number; picks: number } | null
  picks: Pick[]
  // The deepest floor, how often the hero fell, whether a second life was
  // spent, and the longest time away.
  peak: number
  falls: number
  saved: boolean
  awayHours: number
  // For a chat still on the version before this one: nothing waits there.
  seen: number
  legacy: Legacy
}

// The scene on stage in this chat, with the hero's gear as it was when it began.
export type Show = { story: Story; ascensions: number; up: Record<UpgradeId, number>; soul?: Soul; key: string; floor: number; picks: number; shot: number; at: number; isReplay: boolean }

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
  // Whether a scene waits to be watched, with the game paused: 0 or 1.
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
    delve: { game: Shaped<Save>; isBusy: boolean; beat: number; isHelpOpen: boolean; tip: number; hasSfx: boolean; show: Show | null; isResetting: boolean }
  }
}
