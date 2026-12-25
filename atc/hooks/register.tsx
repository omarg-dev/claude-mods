import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register, Timer } from 'claude-code'

import type { FileTouch, Flight } from '../types'

import { LANDED, callsigns, conflicts, fmtAge, fmtTok, isAirborne, phase, prefixFor, radar, RADAR_SIZE } from './radar'
import { fileName, say } from './say'

// ATC: air traffic control for subagents. It lives in the app's own agent list
// (the session rail's Background tasks): each agent's row becomes a flight
// strip with its callsign, phase, what it is doing and any file conflict.
// /atc opens the full radar on demand; nothing opens by itself.

const PANE = 'atc'

const flights = atom({ plugin: 'atc', key: 'flights' } as const, [], { shape: 'flights-1' })
const tick = atom({ plugin: 'atc', key: 'tick' } as const, 0)

const WRITES = /^(Edit|Write|MultiEdit|NotebookEdit)$/
const READS = /^(Read|Grep|Glob|LS|NotebookRead)$/

function opOf(tool: string, input: Record<string, unknown>): { op: string; file: FileTouch['mode'] | null; path: string } {
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string) : '')
  const path = str('file_path') || str('notebook_path') || (READS.test(tool) ? str('path') : '')
  return { op: say(tool, input), file: path ? (WRITES.test(tool) ? 'w' : 'r') : null, path }
}

// Lives with this copy of the module; a reload starts it over.
const live = {
  stopPoll: null as Timer | null,
  isOpen: false,
  looks: 0,
}


// A task with no name of its own goes by the start of what it was asked.
const firstLine = (prompt: string) => {
  const line = (prompt.trim().split(/[\n.]/)[0] ?? '').trim()
  return line.length > 60 ? `${line.slice(0, 59)}…` : line
}

function flightFrom(info: Pick<AgentInfo, 'id' | 'type' | 'description'>, now: number): Flight {
  return {
    id: info.id,
    callsign: prefixFor(info.type),
    type: info.type,
    description: info.description,
    status: 'pending',
    startedAt: now,
    endedAt: null,
    tools: 0,
    errors: 0,
    lastOp: '',
    lastAt: now,
    tokens: 0,
    contextWindow: null,
    files: [],
  }
}

async function poll($: EngineInterface) {
  const now = await $.clock.now()
  let list: AgentInfo[]
  try {
    list = await $.agent.list()
  } catch {
    // Not knowing is not landing: leave every flight as it is, ask again next time.
    return
  }
  const names = callsigns(list.filter(a => a.kind === 'local_agent'))
  const fs = await read($, flights)
  const fresh = (() => {
    const known = new Set(fs.map(f => f.id))
    const next = fs.map(f => {
      const info = list.find(a => a.id === f.id)
      if (info === undefined) {
        return isAirborne(f) && now - f.startedAt > 5000 ? { ...f, status: 'completed' as const, endedAt: f.endedAt ?? now } : f
      }
      const status = info.status
      return {
        ...f,
        callsign: names.get(f.id) ?? f.callsign,
        status,
        description: info.description || f.description,
        tokens: info.tokenCount,
        contextWindow: info.contextWindowSize ?? f.contextWindow,
        endedAt: LANDED.has(status) ? (f.endedAt ?? now) : null,
      }
    })
    for (const a of list) {
      if (!known.has(a.id) && a.kind === 'local_agent' && !LANDED.has(a.status)) {
        next.push({ ...flightFrom(a, now), callsign: names.get(a.id) ?? prefixFor(a.type), status: a.status, startedAt: a.startTime, tokens: a.tokenCount })
      }
    }
    return next.slice(-40)
  })()
  // Write only on a change: the twin's backdrop redraws on every write.
  if (JSON.stringify(fresh) !== JSON.stringify(fs)) await update($, flights, () => fresh)
  // The poll only runs while something is in the air: a landing is a change of
  // the flights themselves, and a takeoff starts it again.
  const isFlying = fresh.some(isAirborne)
  // Every other look: the radar turns by itself, and each redraw is a new picture.
  live.looks += 1
  if (live.isOpen && isFlying && live.looks % 2 === 0) await update($, tick, x => x + 1)
  if (!isFlying) {
    live.stopPoll?.cancel()
    live.stopPoll = null
  }
}

function startPoll($: EngineInterface) {
  if (live.stopPoll !== null) return
  live.stopPoll = $.clock.every(1500, () => {
    void poll($)
  })
}

function openPanel($: EngineInterface) {
  live.isOpen = true
  startPoll($)
  void $.ui.open({ id: PANE, title: 'Subagents' })
}

// Whether this is a Cowork chat, on Claude's servers or on this computer. Plugins
// of a claude.ai account load there too, and these mods are for Claude Code, so
// every hook that acts by itself steps aside there. Asked once: it never changes.
let cowork: Promise<boolean> | undefined
async function askCowork($: EngineInterface): Promise<boolean> {
  try {
    const from = (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) ?? ''
    return from.startsWith('remote_cowork') || from === 'local-agent' || Boolean(await $.env.get('CLAUDE_CODE_IS_COWORK'))
  } catch {
    return false
  }
}
function isCowork($: EngineInterface): Promise<boolean> {
  return (cowork ??= askCowork($))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    await $.command.register({ name: 'atc', description: 'Open the subagents panel: each agent, its task and what it is doing', immediate: true })
    // Clears a radar pane an older version of this mod opened by itself.
    void $.ui.close({ id: PANE }).catch(() => undefined)
    // Flights left airborne by a reload get checked against the live agents.
    if ((await read($, flights)).some(isAirborne)) startPoll($)
    return next(e)
  })

  on('command.run', { command: 'atc' }, async $ => {
    openPanel($)
    return { text: 'Subagents panel opened.' }
  })

  // A press on ATC's card in the twin's HUD.
  on('state.set', { plugin: 'session-twin', key: 'ask' } as never, (async ($: EngineInterface, e: { value?: unknown }, next: (e: unknown) => Promise<unknown>) => {
    // Every panel closes first, or a hidden side area stays hidden (SETTLE_MS in
    // the twin's module says why). Before `next`, so that all have gone by then.
    await $.ui.close({ id: PANE }).catch(() => undefined)
    const ran = await next(e)
    if ((e.value as { kind?: unknown } | null)?.kind === 'atc') {
      await new Promise<void>(done => void $.clock.after(200, () => done()))
      openPanel($)
    }
    return ran
  }) as never)

  // Closing the radar leaves the poll to stop once the sky is clear.
  on('ui.close', { id: PANE }, async ($, e, next) => {
    live.isOpen = false
    return next(e)
  })

  // An agent takes off: start its flight record. Nothing opens.
  on('agent.spawn', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const ran = await next(e)
    if (ran.agentId === undefined) return ran
    const now = await $.clock.now()
    const id = ran.agentId
    await update($, flights, fs =>
      fs.some(f => f.id === id)
        ? fs
        : [...fs, { ...flightFrom({ id, type: e.subagentType, description: e.description || firstLine(e.prompt) }, now), status: 'running' as const }].slice(-40),
    )
    // Follow it until it lands, for the agent rows and the twin's HUD.
    startPoll($)
    return ran
  })

  // What each agent is doing right now, and which files it touches.
  on('tool.call', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const id = e.agentId
    if (id === undefined) return next(e)
    const tool = String(e.tool)
    const { op, file, path } = opOf(tool, e as unknown as Record<string, unknown>)
    const now = await $.clock.now()
    // An agent ATC did not see launch (started before a reload, say) gets a
    // flight record on its first tool call.
    if (!(await read($, flights)).some(f => f.id === id)) {
      let info: AgentInfo | undefined
      try {
        info = (await $.agent.list()).find(a => a.id === id)
      } catch {
        info = undefined
      }
      const fresh = flightFrom(info ?? { id, type: 'agent', description: '' }, now)
      await update($, flights, fs => (fs.some(f => f.id === id) ? fs : [...fs, { ...fresh, status: 'running' as const }].slice(-40)))
    }
    await update($, flights, fs =>
      fs.map(f => {
        if (f.id !== id) return f
        const files = file === null ? f.files : [...f.files.filter(x => !(x.path === path && x.mode === file)), { path, mode: file, at: now }].slice(-40)
        return { ...f, status: f.status === 'pending' ? 'running' : f.status, lastOp: op, lastAt: now, files }
      }),
    )
    const ran = await next(e)
    const isFault = ran.deny !== undefined || ran.isError === true
    await update($, flights, fs => fs.map(f => (f.id === id ? { ...f, tools: f.tools + 1, errors: f.errors + (isFault ? 1 : 0) } : f)))
    return ran
  })

  // The flight strip, drawn into the app's own agent row.
  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    if (await isCowork($)) return next(e)
    if (e.props.kind !== 'local_agent' || e.props.body !== undefined) return next(e)
    const fs = await read($, flights)
    let list: AgentInfo[] = []
    try {
      list = (await $.agent.list()).filter(a => a.kind === 'local_agent')
    } catch {
      list = []
    }
    const names = callsigns(list.length > 0 ? list : [e.props])
    const now = await $.clock.now()
    const statusOf = new Map(list.map(a => [a.id, a.status] as const))
    const flown = fs.map(f => ({ ...f, status: statusOf.get(f.id) ?? f.status }))
    const me: Flight = flown.find(f => f.id === e.props.id) ?? {
      ...flightFrom(e.props, now),
      status: e.props.status,
      startedAt: e.props.startTime,
    }
    const flight: Flight = { ...me, status: e.props.status, tokens: e.props.tokenCount }
    const ph = phase(flight)
    const clash = conflicts(flown, now).find(k => k.a.id === flight.id || k.b.id === flight.id)
    const other = clash === undefined ? undefined : clash.a.id === flight.id ? clash.b : clash.a
    const callsign = names.get(flight.id) ?? prefixFor(flight.type)
    // While it works, what it is doing says more than the word for working.
    const what = flight.status === 'running' ? flight.lastOp || 'Getting started' : ph.word
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="row" gap="xs">
        <Text bold color={ph.color}>{callsign}</Text>
        <Text>{flight.description}</Text>
        <Text dimColor>· {what}</Text>
        {clash !== undefined && other !== undefined && (
          <Text color="error">
            ⚠ {fileName(clash.path)} also open in {names.get(other.id) ?? other.callsign}
          </Text>
        )}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    await read($, tick)
    const fs = await read($, flights)
    const now = await $.clock.now()
    const { Box, Text, Button } = $.ui.resolve(e)
    const airborne = fs.filter(isAirborne)
    const landed = fs.filter(f => !isAirborne(f))
    const clash = conflicts(fs, now)

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="xs">
          <Text bold color={clash.length > 0 ? 'error' : 'success'}>
            ✈ {airborne.length} working{clash.length > 0 ? ` · ⚠ ${clash.length} file clash` : ''}
          </Text>
          {airborne.slice(0, 3).map(f => (
            <Text dimColor>
              {f.description}: {f.lastOp || phase(f).word}
            </Text>
          ))}
        </Box>
      )
    }

    let scope = null
    if (e.surface !== 'terminal' && fs.length > 0) {
      const { Svg } = $.ui.resolve(e)
      scope = (
        <Box justifyContent="center">
          <Svg source={radar(fs, now)} width={RADAR_SIZE} height={RADAR_SIZE} alt={`Radar: ${airborne.length} agents working, ${clash.length} file clashes`} isInteractive />
        </Box>
      )
    }

    const order = [...airborne.sort((a, b) => a.startedAt - b.startedAt), ...landed.sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0)).slice(0, 8)]

    return (
      <Box flexDirection="column" gap="sm">
        <Text bold>
          {airborne.length} working · {landed.length} done{clash.length > 0 ? ` · ⚠ ${clash.length} file clash${clash.length > 1 ? 'es' : ''}` : ''}
        </Text>
        {scope}
        {clash.map(k => (
          <Text color="error">
            ⚠ {k.a.callsign} and {k.b.callsign} {k.isWriteWrite ? 'are both editing' : 'both use'} {fileName(k.path)}
          </Text>
        ))}
        {fs.length === 0 && <Text dimColor>No agents yet. When Claude sends one off, its task and every step show here.</Text>}
        {order.map(f => {
          const ph = phase(f)
          const age = fmtAge((f.endedAt ?? now) - f.startedAt)
          const isStale = isAirborne(f) && now - f.lastAt > 45_000
          return (
            <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
              <Box flexDirection="column" flexGrow={1}>
                <Text bold dimColor={!isAirborne(f)}>{f.description}</Text>
                {isAirborne(f) && (
                  <Text>
                    {f.lastOp || 'Getting started'}
                    {isStale ? ' (quiet for a while)' : ''}
                  </Text>
                )}
                <Text dimColor>
                  <Text color={ph.color}>
                    {f.callsign} {ph.word}
                  </Text>{' '}
                  · {f.tools} step{f.tools === 1 ? '' : 's'}
                  {f.errors > 0 ? ` · ${f.errors} failed` : ''} · {age} · {fmtTok(f.tokens)} tokens
                </Text>
              </Box>
              <Button key={`watch-${f.id}`} label="Watch" onPress={() => $.ui.view({ agentId: f.id })} />
            </Box>
          )
        })}
      </Box>
    )
  })
}
