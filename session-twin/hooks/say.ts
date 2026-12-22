// What a tool call is doing, in plain words: "Editing hud.ts", "Searching for
// 'atom'". The twin and ATC each carry this same file, so both say it alike.

// Names that say little without the folder they are in.
const VAGUE = /^(index|main|register|mod|lib|readme|package|plugin|hooks|skill|page|route|config|types?|cargo)(\.|$)/i
// Folders that say little themselves.
const PLUMBING = /^(src|lib|dist|build|app|hooks|types|\.claude-plugin|[a-z]:)$/i

const MAX = 110
const flat = (s: string) => s.replace(/\s+/g, ' ').trim()
const cap = (s: string) => (s.length > MAX ? `${s.slice(0, MAX - 1)}…` : s)

// A path as a person would say it: the file's name, and its project folder
// only when the name alone could be any of many ("register.tsx in delve").
export function fileName(path: string): string {
  const parts = path.split(/[\\/]+/).filter(Boolean)
  const name = parts.pop()
  if (name === undefined) return path
  if (!VAGUE.test(name)) return name
  const home = parts.reverse().find(p => !PLUMBING.test(p))
  return home === undefined ? name : `${name} in ${home}`
}

const hostOf = (url: string) => /^[a-z]+:\/\/([^/?#]+)/i.exec(url)?.[1]?.replace(/^www\./, '') ?? url

// Steps of a command line that only set the stage for the one that matters.
const SETUP = /^(cd|pushd|popd|export|set|source|true|echo|printf|mkdir|sleep|Set-Location|Write-Output|Write-Host)(\s|$)/i
const ASSIGN = /^\$?[\w:]+\s*=/

// The part of a command line worth reading, its paths cut to their last piece.
export function shortCommand(command: string): string {
  const steps = command
    .split(/\n|&&|\|\||[;|]/)
    .map(s => flat(s).replace(/^(?:[A-Za-z_]\w*=\S*\s+)+(?=\S)/, '').replace(/^&\s*/, ''))
    .filter(s => s !== '' && !s.startsWith('#'))
  const step = steps.find(s => !SETUP.test(s) && !ASSIGN.test(s)) ?? steps[0] ?? ''
  const words = step.match(/"[^"]*"|'[^']*'|\S+/g) ?? []
  return words
    .map(w => w.replace(/^["']|["']$/g, ''))
    .map(w => {
      if (/^[a-z]+:\/\//i.test(w)) return hostOf(w)
      if (!/[\\/]/.test(w) || w.startsWith('@') || w.length <= 3) return w
      return w.split(/[\\/]+/).filter(Boolean).pop() ?? w
    })
    .join(' ')
    .replace(/\.exe\b/gi, '')
}

const words = (s: string) => s.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim()

export function say(tool: string, input: Record<string, unknown>): string {
  const get = (k: string) => (typeof input[k] === 'string' ? flat(input[k] as string) : '')
  const path = get('file_path') || get('notebook_path') || get('path')
  const quoted = (s: string) => `“${s}”`
  const line = (() => {
    switch (tool) {
      case 'Read':
      case 'NotebookRead':
        return `Reading ${fileName(path)}`
      case 'Edit':
      case 'MultiEdit':
      case 'NotebookEdit':
        return `Editing ${fileName(path)}`
      case 'Write':
        return `Writing ${fileName(path)}`
      case 'LS':
        return `Looking in ${fileName(path)}`
      case 'Grep':
        return `Searching ${path ? `${fileName(path)} ` : ''}for ${quoted(get('pattern'))}`
      case 'Glob':
        return `Finding files like ${get('pattern').split(/[\\/]/).pop() ?? ''}`
      case 'Bash':
      case 'PowerShell':
        // Claude says what a command is for; that reads better than the command.
        return get('description') || `Running ${shortCommand(typeof input.command === 'string' ? input.command : '')}`
      case 'WebFetch':
        return `Reading ${hostOf(get('url'))}`
      case 'WebSearch':
        return `Searching the web for ${quoted(get('query'))}`
      case 'Agent':
      case 'Task':
        return `Starting an agent: ${get('description') || 'a new task'}`
      case 'Workflow':
        return 'Running a team of agents'
      case 'SendMessage':
        return 'Messaging an agent'
      case 'Skill':
        return `Using the ${(get('skill').split(':').pop() ?? '').trim()} skill`
      case 'ToolSearch':
        return 'Loading more tools'
      case 'AskUserQuestion':
        return 'Asking you a question'
      case 'TodoWrite':
        return 'Updating the task list'
    }
    const mcp = /^mcp__(.+?)__(.+)$/.exec(tool)
    if (mcp === null) return `Using ${words(tool)}`
    const [, server = '', name = ''] = mcp
    if (name === 'update_plan') return 'Updating the task list'
    if (name === 'wrap_up') return 'Wrapping up'
    if (/browser|chrome/i.test(server)) return get('url') ? `Opening ${hostOf(get('url'))}` : `Browser: ${words(name)}`
    // A connector may go by a bare id, which says nothing.
    return /^[0-9a-f]{8}-/i.test(server) ? `Using ${words(name)}` : `${words(server)}: ${words(name)}`
  })()
  return cap(flat(line))
}
