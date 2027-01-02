import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {dat} from './relay.mjs'
import {labels, opening, routes} from './routes.mjs'

if (!process.argv[2]) throw Error('Pass the headless ScottFree executable as documented in README.md')
const executable = resolve(process.argv[2])
const directory = mkdtempSync(join(tmpdir(), 'relay-hut-'))
try {
  writeFileSync(join(directory, 'relay.dat'), dat)
  for (const [name, steps] of Object.entries(routes)) {
    const input = steps.map(([command]) => command + '\n').join('')
    const run = spawnSync(executable, ['relay.dat'], {
      cwd: directory, input, timeout: 5000, encoding: 'utf8',
    })
    if (run.error) throw run.error
    assert.equal(run.status, 0, name + ': failed or requested extra input\n' + run.stderr)
    assert.equal(run.stderr, '')
    assert.match(run.stdout, /Release 1\.14\b/)
    const replies = run.stdout.split('\x1e')
    const expected = [['(open)', opening], ...steps]
    assert.equal(replies.length, expected.length, name + ': premature exit')
    for (const [i, [command, markers, pattern]] of expected.entries()) {
      const text = replies[i].replace(/\s+/g, ' ').trim()
      const context = name + ' ' + i + ' ' + command + '\n' + text
      assert.equal(labels(text), markers, context)
      if (pattern) assert.match(text, pattern, context)
      if (process.argv.includes('--verbose')) console.log(context)
    }
    console.log('ScottFree 1.14 passed ' + name + ' (' + steps.length + ' commands)')
  }
} finally {
  rmSync(directory, {recursive: true})
}
