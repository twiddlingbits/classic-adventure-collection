import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openGame} from 'universal-adventure-interface/node'

const route=name=>readFileSync(new URL('../docs/colossal-cave/routes/march-'+name+'.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
const submit=(s,text)=>s.submit({kind:'line',text}).parts[0].text
for(const game of ['march-11','march-31']){
  const open=()=>openGame('colossal-cave-1977',{game})
  test(game+' restores the one-byte Watcom PAUSE reached on the older expedition',async()=>{
    const s=await open()
    assert.equal(s.presentation,'transcript')
    s.start()
    assert.equal(s.getPlayerView().presentation,undefined)
    const steps=route('reference')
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
    const steps=route('8086')
    assert.equal(steps.length,71)
    assert.deepEqual(steps.filter(t=>t!=='LOOK'),route('reference').filter(t=>t!=='LOOK'))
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
}
