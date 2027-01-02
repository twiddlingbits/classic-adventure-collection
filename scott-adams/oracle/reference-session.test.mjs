import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from '../signal-data.mjs'
import {createSession} from './reference-session.mjs'
import {initialState,command} from '../machine.mjs'
import {parseDat} from '../dat.mjs'

async function open(bytes=fixture(),edition='lab'){
  const session=await createSession({entry:'fixture.dat',listing:{id:'signal',title:'Signal Loom',edition},read:async()=>bytes},{seed:99})
  session.start()
  return session
}
const send=(session,text)=>session.submit({kind:'line',text})

test('packed pairs, synonyms, item parameters and the high end code',async()=>{
  const s=await open()
  assert.equal(send(s,'RAP DIAL').parts[0].text,'Amber pulse.\nBlue pulse.')
  assert.equal(send(s,'CHECK DIAL').status,'blocked')
  assert.equal(send(s,'FIND DIAL').status,'ok')
  send(s,'PULL DIAL')
  assert.equal(send(s,'CHECK DIAL').status,'ok')
  send(s,'SHIFT DIAL')
  assert.equal(s.getPlayerView().location.description,'Signal loft.')
  assert.equal(send(s,'RING DIAL').status,'ended')
  assert.throws(()=>send(s,'N'))
})

test('damaged saves never suggest restarting and have no effect',async()=>{
  const s=await open(), saved=s.snapshot()
  const wrong=await open(fixture(),'other')
  assert.throws(()=>wrong.restore(saved),{code:'UAI_INCOMPATIBLE_SAVE'})
  assert.throws(()=>s.restore({formatVersion:1,state:{}}),e=>!e.code)
  const bad=structuredClone(saved)
  bad.state.machine.objects=[]
  assert.throws(()=>s.restore(bad),e=>!e.code)
  assert.deepEqual(s.snapshot(),saved)
  s.restore(saved)
  saved.state.machine.room=2
  assert.equal(s.getPlayerView().location.id,'1')
})

test('automatic chance survives JSON round trip',async()=>{
  const s=await open(fixture([[50,[],1],[2*150,[],2]]))
  const before=JSON.parse(JSON.stringify(s.snapshot()))
  const commands=()=>Array.from({length:24},()=>send(s,'TAP').parts[0].text)
  const first=commands()
  assert.equal(new Set(first).size,2)
  s.restore(before)
  assert.deepEqual(commands(),first)
})

test('bounded output, zero-time lamp and full room text',async()=>{
  const game=parseDat(fixture([[2*150,[],64]]))
  const state=initialState(game,1)
  state.lamp=0
  state.objects[9]=255
  command(game,state,'tap')
  assert.equal(state.lamp,-1)
  assert.ok(state.flags[16])
  game.items=Array.from({length:20},()=>({text:'x'.repeat(4000)}))
  state.objects=Array(20).fill(1)
  assert.throws(()=>command(game,state,'tap'),/reply too large/)
  const long='The tin windmill turns once in the wind. Then it reveals a copper lever.'
  const modified=new TextDecoder().decode(fixture()).replace('Thread room.',long)
  const s=await open(new TextEncoder().encode(modified))
  assert.equal(s.getPlayerView().location.description,long)
})
