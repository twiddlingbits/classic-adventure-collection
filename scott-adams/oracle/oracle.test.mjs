import assert from 'node:assert/strict'
import test from 'node:test'
import {play} from './play.mjs'
import {labels, opening, routes} from './routes.mjs'

for (const [name, steps] of Object.entries(routes)) {
  test('ScottFree 1.14 • ' + name, async () => {
    const {frames, saves} = await play(name)
    let turn = 0
    for (const [i, [command, expected, pattern]] of [['(open)', opening], ...steps].entries()) {
      const {result, view} = frames[i]
      const text = result.parts.map(part => part.text ?? '').join(' ').replace(/\s+/g, ' ')
      const context = name + ' ' + i + ' ' + command + '\n' + text
      assert.equal(labels(text), expected, context)
      if (pattern) assert.match(text, pattern, context)
      const ended = i === steps.length
      assert.equal(result.status === 'ended', ended, context)
      assert.equal(view.input.kind, ended ? 'none' : 'line', context)
      assert.equal(view.screen, ended ? 'end' : 'play', context)
      if (i) {
        const advanced = command !== 'BLURP'
        assert.equal(result.turnsSpent, Number(advanced), context)
        assert.equal(result.createsUndoPoint, advanced, context)
        if (advanced) turn++
      }
      assert.equal(view.turn, turn, context)
      if (name === 'treasure' && ended) assert.equal(view.outcome, 'victory')
    }
    const replay = await play(name, JSON.parse(JSON.stringify(saves)))
    assert.deepEqual(replay.restored, frames.map(frame => frame.view))
    assert.deepEqual(replay.frames, frames)
  })
}
