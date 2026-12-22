import { expect, test } from 'claude-code/testing'

import { fileName, say, shortCommand } from './say'

test('steps read as plain words, with no full path in them', () => {
  expect(fileName('C:\\Users\\someone\\dev\\radar.ts')).toBe('radar.ts')
  expect(fileName('/home/someone/delve/hooks/register.tsx')).toBe('register.tsx in delve')
  expect(shortCommand('cd C:/Users/someone/p && FOO=1 "C:/Program Files/x/claude.exe" plugin test C:/Users/someone/delve')).toBe('claude plugin test delve')
  expect(shortCommand('B=C:/Users/someone/x; cat $B/a.ts | head')).toBe('cat a.ts')
  expect(shortCommand('npm run build -- --filter @acme/web')).toBe('npm run build -- --filter @acme/web')
  expect(say('Bash', { command: 'ls C:/Users', description: 'List the files' })).toBe('List the files')
  expect(say('Agent', { description: 'Review the log' })).toBe('Starting an agent: Review the log')
  expect(say('WebFetch', { url: 'https://www.docs.rs/tokio?q=1' })).toBe('Reading docs.rs')
})
