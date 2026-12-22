export type FileTouch = { path: string; mode: 'r' | 'w'; at: number }

export type Flight = {
  id: string
  callsign: string
  type: string
  description: string
  status: 'pending' | 'running' | 'waiting' | 'idle' | 'completed' | 'failed' | 'killed'
  startedAt: number
  endedAt: number | null
  tools: number
  errors: number
  lastOp: string
  lastAt: number
  tokens: number
  contextWindow: number | null
  files: FileTouch[]
}

declare module 'claude-code' {
  interface PluginState {
    atc: { flights: Shaped<Flight[]>; tick: number }
  }
}
