import assert from 'node:assert/strict'
import {test} from 'node:test'
import {runWalkthrough} from 'universal-adventure-interface/walk'
import {engine} from './engine.mjs'
import {gameSource,reviewed} from './library.mjs'
import {pack,unpack} from './position.mjs'
import {walks} from './walks.mjs'

const open=key=>engine.createSession(gameSource(reviewed(key)))
const line=text=>({kind:'line',text})
const copy=s=>JSON.parse(JSON.stringify(s.snapshot()))
const reply=r=>r.parts.map(p=>p.text).join('\n')

for(const [key,walk] of Object.entries(walks)){
  test(key+' UAI walkthrough',async()=>{
    const {steps}=await runWalkthrough(()=>open(key),walk)
    assert.equal(steps,walk.steps.length)
  })
  test(key+' direct cold restore and original SAVE, RESTORE, RESTART',async()=>{
    const story=reviewed(key), bytes=Buffer.from(story.bytes)
    const a=await engine.createSession(gameSource(story))
    const initial=a.start()
    assert.equal(a.getPlayerView().input.prompt,'>')
    assert.ok(!reply(initial).endsWith('>'))
    const item=key==='zork1'?'leaflet':'lamp'
    if(key==='zork1')a.submit(line('open mailbox'))
    a.submit(line('save'))
    const saved=a.getPlayerView()
    a.submit(line('take '+item))
    const b=await open(key)
    b.restore(copy(a))
    assert.deepEqual(b.getPlayerView(),a.getPlayerView())
    assert.match(reply(b.submit(line('inventory'))),new RegExp(item,'i'))
    assert.match(reply(b.submit(line('restore'))),/Ok\./i)
    assert.deepEqual(b.getPlayerView(),saved)
    assert.match(reply(b.submit(line('take '+item))),/Taken/i)
    a.submit(line('restart'))
    const restart=a.submit(line('yes'))
    assert.deepEqual(restart.parts,[initial.parts[0],{type:'text',text:'Restarting.\n'+initial.parts[1].text}])
    assert.deepEqual(story.bytes,bytes)
    assert.deepEqual(unpack(copy(a).state.data).machine.screen.lower.runs,[])
  })
}

test('restore is edition-bound, byte-bound and atomic on errors',async()=>{
  const a=await open('zork1'), b=await open('zork2')
  a.start()
  b.start()
  const save=copy(a), prior=copy(b)
  assert.throws(()=>b.restore(save),{code:'UAI_INCOMPATIBLE_SAVE'})
  assert.deepEqual(copy(b),prior)
  const changed=reviewed('zork1')
  changed.bytes[changed.bytes.length-1]^=1
  const c=await engine.createSession(gameSource(changed))
  assert.throws(()=>c.restore(save),{code:'UAI_INCOMPATIBLE_SAVE'})
  for(const corrupt of [m=>m.dynamic=m.dynamic.slice(1),m=>m.pc=-1,m=>m.frames=[],m=>m.input.pending.kind='save']){
    const position=unpack(save.state.data)
    corrupt(position.machine)
    assert.throws(()=>a.restore({...save,state:{...save.state,data:pack(position)}}),/checkpoint/)
  }
  assert.throws(()=>a.restore({formatVersion:1,state:{identity:save.state.identity,data:{length:1e10}}}),/checkpoint/)
  assert.throws(()=>a.submit({kind:'key',key:'x'}))
  assert.throws(()=>a.submit({kind:'timeout'}))
  assert.equal(a.submit(line('x'.repeat(120))).createsUndoPoint,false)
  assert.deepEqual(copy(a),save)
  assert.match(reply(a.submit(line('open mailbox'))),/leaflet/)
})

test('randomness, output and continuation agree after fresh JSON restores',async()=>{
  const a=await open('zork1')
  a.start()
  for(const text of ['north','east','open window','enter','west','move rug','open trap door','down','south','look','wait']){
    const b=await open('zork1')
    b.restore(copy(a))
    const result=a.submit(line(text))
    assert.deepEqual(b.submit(line(text)),result)
    assert.deepEqual(copy(b),copy(a))
  }
})

test('reject unsupported graphical stories and truncated input',async()=>{
  for(const data of [new Uint8Array(32),new Uint8Array(128).fill(6)]){
    await assert.rejects(engine.createSession({entry:'demo',read:()=>data}),/Z-machine|Z-code/)
  }
})

// A minimal original v5 story. READ_CHAR with an interrupt after five tenths,
// store to global 0, PRINT_NUM that global and QUIT. The interrupt returns true.
test('single keys and timed reads survive a checkpoint at the prompt',async()=>{
  const bytes=Buffer.alloc(1200)
  bytes[0]=5
  bytes.writeUInt16BE(1024,6)
  bytes.writeUInt16BE(64,12)
  bytes.writeUInt16BE(1024,14)
  bytes.set([0xf6,0x53,1,5,1,0x10,16,0xe6,0xbf,16,0xba],1024)
  bytes.set([0,0xb0],1088)
  const session=await engine.createSession({entry:'timed.z5',read:()=>bytes})
  session.start()
  const pending=copy(session)
  for(const [input,expected] of [[{kind:'timeout'},'0'],[{kind:'key',key:'a'},'97'],[{kind:'key',key:'Enter'},'13']]){
    session.restore(pending)
    assert.equal(session.getPlayerView().input.deadlineMs,500)
    assert.equal(reply(session.submit(input)),expected)
    assert.equal(session.restore(copy(session)).status,'ended')
    assert.equal(session.getPlayerView().input.kind,'none')
  }
})
