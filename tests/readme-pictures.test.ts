import { expect, test } from 'claude-code/testing'

import { messageFileName } from '../hooks/core.mjs'
import { REVIEW, SCENES } from '../scripts/readme-scenes.mjs'

// The README's terminal pictures say what the plugin says. The same made-up profiles run here, on
// a disk in memory, and every line of a picture has to be what Crosstalk answers.

const RAN_OK = { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false }
const NOW = new Date(2026, 0, 5, 14, 32).getTime() // 14:32 in any time zone
const ID = '7f3e2c10'
const BOX = 'C:/home/.claude-crosstalk'
const START = { cwd: 'C:\\code\\my-app', surface: 'terminal', isInteractive: true } as const
const INSTALLED = JSON.stringify({ plugins: { 'crosstalk@claude-crosstalk': [{}] } })
const TALK = JSON.stringify({ type: 'user', message: { role: 'user', content: 'fix the login redirect' } })
const slash = (path: string) => path.replace(/\\/g, '/').replace(/^.*?(?=(?<![A-Za-z])[A-Za-z]:\/)/, '')
const settle = () => new Promise((resolve) => setTimeout(resolve, 30))
const say = async ($: any, args = '') => (await $.command.run({ command: 'crosstalk', args, origin: { kind: 'composer' } })).text as string
const said = (scene: keyof typeof SCENES, kind: string) => SCENES[scene].lines.filter(([k]) => k === kind).map(([, text]) => text)

function world(on: any) {
  const env: Record<string, string> = { USERPROFILE: 'C:\\home', CLAUDE_CONFIG_DIR: 'C:\\home\\.claude-work' }
  const files: any = new Map<string, string>()
  files.logs = [] as string[]
  files.asked = [] as any[]
  on('env.get', (_: any, e: any) => ({ value: env[e.name] }))
  on('session.id', () => ({ value: ID }))
  on('session.cwd', () => ({ value: START.cwd }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.measure', (_: any, e: any) => ({ changed: e.changed }))
  on('tool.register', (_: any, e: any) => ({ value: { tool: 'mcp__crosstalk__' + e.name } }))
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text, origin: e.origin }))
  on('tool.call', { tool: 'AskUserQuestion' }, (_: any, e: any) => {
    files.asked.push(e.questions[0])
    return { result: { questions: e.questions, answers: { [e.questions[0].question]: 'Not now' } } }
  })
  on('fs.write', (_: any, e: any) => { files.set(slash(e.path), e.text); return { value: undefined } })
  on('fs.read', (_: any, e: any) => {
    if (!files.has(slash(e.path))) throw new Error('ENOENT')
    return { value: files.get(slash(e.path)) }
  })
  on('fs.list', (_: any, e: any) => {
    const prefix = slash(e.path) + '/'
    const rests = [...files.keys()].filter((k: string) => k.startsWith(prefix)).map((k: string) => k.slice(prefix.length))
    if (rests.length === 0) throw new Error('ENOENT')
    const names = [...new Set(rests.map((r: string) => r.split('/')[0]))]
    return { value: names.map((name) => ({ name, kind: rests.includes(name as string) ? 'file' : 'dir', size: 1, mtimeMs: 1, isLink: false })) }
  })
  on('fs.exists', (_: any, e: any) => ({ value: files.has(slash(e.path)) }))
  on('fs.stat', (_: any, e: any) => {
    if (!files.has(slash(e.path))) throw new Error('ENOENT')
    const size = files.get(slash(e.path)).length
    return { value: { kind: 'file', size, mtimeMs: size, isLink: false } }
  })
  on('process.run', (_: any, e: any) => ({ value: e.argv[0] === 'pwsh' ? { ...RAN_OK, stdout: 'C:\\home\\Documents\\PowerShell\\Microsoft.PowerShell_profile.ps1\r\nRemoteSigned\r\n' } : RAN_OK }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.notify', () => ({ value: { isSent: true, channel: 'terminal_bell' } }))
  on('ui.log', (_: any, e: any) => { files.logs.push(e.text); return { value: undefined } })
  on('clock.now', () => ({ value: NOW }))
  on('clock.sleep', () => ({ value: undefined }))
  on('clock.every', (_: any, e: any) => new Promise<any>((resolve) => { if (e.ms === 3000) files.tick = () => resolve({ value: undefined }) }))
  return files
}

function others(files: any) {
  const running = (id: string, profile: string, title: string, address: string, more = {}) =>
    files.set(BOX + '/sessions/' + id + '.json', JSON.stringify({ id, profile, title, address, cwd: START.cwd, seenAt: NOW, ...more }))
  running('a', 'personal', 'Review the PR', 'personal/review-the-pr-1a2b', { usage: { kind: 'five_hour', percent: 31, stopAt: 93 } })
  running('b', 'glm', 'Write the docs', 'glm/write-the-docs-730f')
}

const measure = ($: any, percentUsed: number) =>
  $.session.measure({ context: { window: 200_000, percent: 41 }, rateLimits: [{ kind: 'five_hour', percentUsed, resetsAt: new Date(NOW + 3_600_000).toISOString() }], changed: ['rateLimits'] })

test('the picture of a message sent and its reply', async ($, on) => {
  const files = world(on)
  await $.session.start(START)
  others(files)
  const [status, sent] = said('send-and-reply', 'out')
  expect((await say($)).split('\n')[0]).toBe(status)
  expect(await say($, said('send-and-reply', 'you')[1].replace('/crosstalk ', ''))).toBe(sent)
  files.set(BOX + '/inbox/' + ID + '/' + messageFileName(NOW, 'a'), JSON.stringify({ from: 'personal/review-the-pr-1a2b', fromTitle: 'Review the PR', sentAt: NOW, text: REVIEW }))
  files.tick()
  await settle()
  expect(files.logs).toEqual(said('send-and-reply', 'in'))
})

test('the picture of setup', async ($, on) => {
  const files = world(on)
  for (const [name, settings, isInstalled] of [['', '{}', true], ['-work', '{}', true], ['-personal', '{}', false], ['-glm', JSON.stringify({ env: { ANTHROPIC_BASE_URL: 'https://api.z.ai/api/anthropic' } }), false]] as const) {
    files.set('C:/home/.claude' + name + '/settings.json', settings)
    if (isInstalled) files.set('C:/home/.claude' + name + '/plugins/installed_plugins.json', INSTALLED)
  }
  await $.session.start(START)
  expect((await say($, 'setup')).split('\n\nNot right?')[0]).toBe(said('setup', 'out')[0])
})

test('the picture of the usage guard', async ($, on) => {
  const files = world(on)
  files.set('C:/home/.claude-work/projects/C--code-my-app/' + ID + '.jsonl', TALK)
  await $.session.start(START)
  others(files)
  await measure($, 72)
  await settle()
  expect(await say($, 'usage')).toBe(said('usage-guard', 'out')[0])
  await measure($, 93)
  for (let i = 0; i < 100 && files.asked.length === 0; i += 1) await settle()
  const handoff = [...files.keys()].find((k: string) => k.startsWith(BOX + '/handoffs/')) as string
  expect(files.logs[0].split(' Handoff: ')[0]).toBe(said('usage-guard', 'in')[0].split(' Handoff: ')[0])
  const unstamped = (path: string) => path.split('/').pop()?.replace(/^\d{4}-\d\d-\d\d-\d{4}-/, '') // the file's stamp is UTC
  expect(unstamped(said('usage-guard', 'in')[0].split(' Handoff: ')[1])).toBe(unstamped(handoff))
  const [{ question, options }] = files.asked
  expect([question, ...options.map((o: any) => o.label)].join('\n')).toBe(said('usage-guard', 'ask')[0])
})
