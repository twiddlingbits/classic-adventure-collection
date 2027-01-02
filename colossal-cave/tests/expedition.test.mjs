import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {openGame} from 'universal-adventure-interface/node'

const route=name=>readFileSync(new URL('../../research/colossal-cave/routes/'+name+'.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
const submit=(s,text)=>s.submit({kind:'line',text}).parts[0].text
const game='march-31'
const open=()=>openGame('colossal-cave-1977',{game})
test(game+' restores the one-byte Watcom PAUSE reached on the older expedition',async()=>{
  const s=await open()
  assert.equal(s.presentation,'transcript')
  s.start()
  assert.equal(s.getPlayerView().presentation,undefined)
  const steps=route('march-reference')
  assert.equal(steps.length,66)
  for(const line of steps.slice(0,50))submit(s,line)
  assert.match(submit(s,steps[50]),/GAMES OVER/)
  assert.equal(s.getPlayerView().input.kind,'key')
  assert.equal(s.getPlayerView().presentation,undefined)
  const restored=await open()
  assert.equal(restored.presentation,'transcript')
  restored.restore(JSON.parse(JSON.stringify(s.snapshot())))
  assert.deepEqual(restored.getPlayerView(),s.getPlayerView())
  assert.throws(()=>submit(restored,'W'),/Unexpected input/)
  const response=restored.submit({kind:'key',key:'Enter'})
  assert.match(response.parts[0].text,/SOUTH SIDE CHAMBER/)
  assert.equal(restored.getPlayerView().input.kind,'line')
})
test(game+' retrieves five treasures with the current deterministic build',async()=>{
  const steps=route('march-8086')
  assert.equal(steps.length,71)
  assert.deepEqual(steps.filter(t=>t!=='LOOK'),route('march-reference').filter(t=>t!=='LOOK'))
  const s=await open()
  s.start()
  let last=''
  for(const line of steps){
    last=submit(s,line)
    assert.doesNotMatch(last,/GAMES? (?:IS )?OVER/)
  }
  for(const item of ['WELL HOUSE','COINS','JEWELRY','NUGGET OF GOLD','DIAMONDS','BARS OF SILVER'])
    assert.ok(last.includes(item),item)
  assert.equal(s.getPlayerView().screen,'play')
})

test('woods-350 scores 350/350 and matches the entire native reference transcript',async()=>{
  const steps=route('woods-350')
  assert.equal(steps.length,346)
  const create=()=>openGame('colossal-cave-1977',{game:'woods-350'})
  let s=await create()
  assert.equal(s.presentation,'transcript')
  const transcript=[s.start().parts[0].text]
  assert.match(transcript[0],/WOULD YOU LIKE INSTRUCTIONS/)
  for(const [i,line] of steps.entries()){
    assert.equal(s.getPlayerView().input.kind,'line','input '+(i+1))
    transcript.push(submit(s,line))
    if((i+1)%50===0){
      const resumed=await create()
      resumed.restore(JSON.parse(JSON.stringify(s.snapshot())))
      assert.deepEqual(resumed.getPlayerView(),s.getPlayerView())
      s=resumed
    }
  }
  assert.equal(s.getPlayerView().screen,'end')
  assert.equal(s.getPlayerView().input.kind,'none')
  const text=transcript.join(' ').trim().replace(/\s+/g,' ')
  assert.match(text,/YOU SCORED 350 OUT OF A POSSIBLE 350, USING 344 TURNS\./)
  assert.match(text,/ADVENTURER GRANDMASTER!/)
  // The GNU Fortran study digest includes the welcome and excludes command echoes.
  assert.equal(createHash('sha256').update(text).digest('hex'),
    '5f1b3734df70eab3baff35e0c034dcad3744be52b58b51200953c128810545fe')
})
