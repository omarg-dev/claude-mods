import { expect, mock, test } from 'claude-code/testing'

const SPAWN = {
  tool_use_id: 'toolu_1',
  prompt: 'look',
  description: 'Write the flight log',
  subagentType: 'general-purpose',
  provider: { plugin: 'engine', tier: 'core' },
  parentModel: 'm',
  background: false,
  fork: false,
} as const

const agent = (id: string, startTime: number) => ({
  id, description: id === 'a1' ? 'Write the flight log' : 'Review the flight log', type: 'general-purpose',
  status: 'running' as const, taskStatus: 'running' as const, kind: 'local_agent' as const,
  label: 'x', startTime, cwd: '/', tokenCount: 23_000, tokenSamples: [23_000], hasRow: true,
})

test('agents get flight strips in the agent list, conflicts included, and nothing opens', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'atc' } }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.spawn', () => ({ model: 'm', agentId: 'a1' }))
  on('agent.list', () => ({ value: [agent('a1', 1), agent('a2', 2)] }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  await $.tool.call({ tool: 'Write', file_path: '/w/atc-demo/flight-log.md', content: 'x', agentId: 'a1' })
  await $.tool.call({ tool: 'Edit', file_path: '/w/atc-demo/flight-log.md', old_string: 'a', new_string: 'b', agentId: 'a2' })
  expect(opened).toEqual([])

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'atc',
      surface,
      component: 'AgentRow',
      requestId: 'a1',
      props: { ...agent('a1', 1), rowIds: ['a1', 'a2'], isHidden: false },
    })
    expect(await ui.find({ type: 'Text', text: 'GEN-1' })).toBeDefined()
    // The task whole, then what it is doing, with no path.
    expect(await ui.find({ type: 'Text', text: 'Write the flight log' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Writing flight-log\.md/ })).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /⚠/ }))?.text).toContain('GEN-2')
    await ui.unmount()
  }
})

test('a failed look at the agents lands nobody', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  let isDown = false
  let statuses: string[] = []
  on('command.register', () => ({ value: { command: 'atc' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.spawn', () => ({ model: 'm', agentId: 'a1' }))
  on('agent.list', () => {
    if (isDown) throw new Error('down')
    return { value: [agent('a1', 1)] }
  })
  on('state.set', (_, e, next) => {
    if (String(e.key) === 'flights') statuses = JSON.stringify(e.value).match(/"status":"\w+"/g) ?? []
    return next(e)
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn(SPAWN)
  await clock.advance(6_000)
  isDown = true
  await clock.advance(6_000)
  expect(statuses).toEqual(['"status":"running"'])
})

// Stands in for the twin's HUD: its command does what a press on a card does.
const hud = {
  name: 'session-twin',
  register: ((on: any) => {
    on('command.run', { command: 'press-card' }, async ($: any, e: { args?: string }) => {
      await $.state.set({ plugin: 'session-twin', key: 'ask' }, { kind: e.args, n: 1 })
      return { text: '' }
    })
  }) as never,
}

// A card's press waits on the clock for the panels it closed: moves it on until
// the press is through.
async function through(clock: { advance: (ms: number) => Promise<unknown> }, press: Promise<unknown>): Promise<void> {
  let isDone = false
  void press.then(() => (isDone = true))
  for (let i = 0; i < 60 && !isDone; i++) await clock.advance(20)
  await press
}

test('a press on this card in the HUD opens the panel, a press on another does not', { plugins: [hud] }, async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'x' } }))
  on('agent.list', () => ({ value: [] }))
  on('ui.close', (_, e) => {
    opened.push(`-${e.id}`)
    return { value: undefined }
  })
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: null, isInteractive: true })
  opened.length = 0
  // Another card: this panel only makes way for that one.
  await through(clock, $.command.run({ command: 'press-card', args: 'twin' } as never))
  expect(opened).toEqual(['-atc'])
  opened.length = 0
  await through(clock, $.command.run({ command: 'press-card', args: 'atc' } as never))
  expect(opened).toEqual(['-atc', 'atc'])
})

// Where a chat can run: Cowork on Claude's servers, Cowork on this computer, and
// Claude Code in the cloud, which keeps the mod.
const PLACES = [
  { name: 'a Cowork chat', env: { CLAUDE_CODE_REMOTE: 'true', CLAUDE_CODE_ENTRYPOINT: 'remote_cowork' }, isHidden: true },
  { name: 'a Cowork chat on this computer', env: { CLAUDE_CODE_IS_COWORK: '1' }, isHidden: true },
  { name: 'Claude Code in the cloud', env: { CLAUDE_CODE_REMOTE: 'true', CLAUDE_CODE_ENTRYPOINT: 'remote_desktop' }, isHidden: false },
] as const
for (const place of PLACES)
  test(`${place.name} ${place.isHidden ? 'is left alone' : 'has the mod'}`, async ($, on) => {
    const clock = mock.clock(on, { now: 1_000_000 })
    mock.env(on, place.env)
    const did: string[] = []
    on('command.register', (_, e) => {
      did.push(`command ${e.name}`)
      return { value: { command: e.name } }
    })
    on('ui.open', (_, e) => {
      did.push(`open ${e.id}`)
      return { value: { isPlaced: true } }
    })
    const held = new Map<string, unknown>()
    on('store.get', (_, e) => ({ value: held.get(e.key), version: 1 }) as never)
    on('store.set', (_, e) => {
      did.push(`store ${e.key}`)
      held.set(e.key, e.value)
      return { value: { isSet: true, version: 1 } } as never
    })
    on('ui.status', () => ({ value: undefined }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('tool.call', () => ({ result: {} }))

    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(70_000)
    expect(did).toEqual(place.isHidden ? [] : ['command atc'])
  })
