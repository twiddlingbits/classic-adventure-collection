import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHostControls} from 'universal-adventure-interface'
import {createSession} from './reference-session.mjs'
import {fixture} from '../signal-data.mjs'

test('UAI Undo and Redo restore Signal Loom locations', async () => {
  const bytes = fixture()
  const session = await createSession({entry:'signal.dat', read:async () => bytes}, {seed:99})
  await session.start()
  const controls = createHostControls(session)
  const opening = session.getPlayerView()
  await controls.submit({kind:'line', text:'SHIFT DIAL'})
  const loft = session.getPlayerView()
  assert.equal(loft.location.description, 'Signal loft.')
  await controls.undo()
  assert.deepEqual(session.getPlayerView(), opening)
  await controls.redo()
  assert.deepEqual(session.getPlayerView(), loft)
})
