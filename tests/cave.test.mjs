import {test} from 'node:test'
import assert from 'node:assert/strict'
import {openGame} from 'universal-adventure-interface/node'
import {createHostControls} from 'universal-adventure-interface'

const play=game=>openGame('colossal-cave-1977',{game})
const line=text=>({kind:'line',text})
for(const edition of ['march-31','woods-350'])test(edition+' restores the question, undo, redo and independent VM',async()=>{
  const createSession=()=>play(edition)
  const s=await createSession()
  const welcome=await s.start()
  assert.match(welcome.parts[0].text,/INSTRUCTIONS/)
  const save=JSON.parse(JSON.stringify(s.snapshot()))
  const c=createHostControls(s,{createSession})
  const {createsUndoPoint,...road}=await c.submit(line('no'))
  assert.equal(createsUndoPoint,true)
  assert.match(road.parts[0].text,/END OF A ROAD/)
  assert.deepEqual(await c.undo(),welcome)
  assert.deepEqual(await c.redo(),road)
  await c.save('road')
  await c.submit(line('enter'))
  await c.restart()
  assert.deepEqual(await c.load('road'),road)
  const fresh=await createSession()
  assert.deepEqual(fresh.restore(save),welcome)
  assert.match(fresh.submit(line('yes')).parts[0].text,/SOMEWHERE NEARBY/)
  const other=await play(edition==='march-31'?'woods-350':'march-31')
  other.start()
  const before=other.snapshot()
  assert.throws(()=>other.restore(save),/Incompatible/)
  assert.deepEqual(other.snapshot(),before)
})
