export type Subsystem = 'fs' | 'edit' | 'shell' | 'web' | 'agents' | 'mcp' | 'sys'

export type SubStat = {
  calls: number
  errors: number
  totalMs: number
  lastAt: number
  lastError: boolean
  lastLabel: string
}

export type Twin = {
  subs: Record<Subsystem, SubStat>
  status: 'busy' | 'waiting' | 'idle'
  startedAt: number
  contextPct: number | null
  turns: number
  pulse: number[]
  // The calls running this moment, newest last. Absent in an older session.
  active?: { id: number; label: string; sub: Subsystem; isAgent: boolean }[]
  // The files touched this session, newest first.
  files?: { path: string; isEdit: boolean; at: number }[]
}

export type HudMode = 'auto' | 'pinned' | 'hidden'

export type SoundStyle = 'felt' | 'rain' | 'arcade' | 'delve'

// `style` is absent in preferences kept by an earlier version.
export type SoundPrefs = { volume: number; isMuted: boolean; hasAmbience: boolean; style?: SoundStyle }

declare module 'claude-code' {
  interface PluginState {
    'session-twin': { twin: Shaped<Twin>; tick: number; sound: Shaped<SoundPrefs>; hudHidden: boolean; ask: { kind: 'twin' | 'atc' | 'delve'; n: number }; modes: Partial<Record<'twin' | 'atc' | 'delve', HudMode>> }
  }
}
