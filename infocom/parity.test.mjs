import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Machine,RunState,Story} from 'quendor'
import {engine} from './engine.mjs'
import {gameSource,reviewed} from './library.mjs'

// Compare the actual lower-window transcript at each prompt with an independent
// implementation. Pin both streams for repeatability. The RNGs differ, so test
// the cliff with its random ambient sounds in the UAI walk, outside this comparison.
const routes={
  zork1:['open mailbox','take leaflet','read leaflet','north','east','open window','enter','west',
    'get lamp','turn on lamp','move rug','open trap door','down'],
  zork2:['take lamp','turn on lamp','take sword','south','south'],
  zork3:['take lamp','turn on lamp','south','west','inventory']
}
for(const [key,steps] of Object.entries(routes)){
  test(key+' transcript agrees with Quendor',async t=>{
    t.mock.method(crypto,'getRandomValues',array=>array.fill(1))
    const story=reviewed(key)
    const reference=new Machine(new Story(new Uint8Array(story.bytes)),{randomSeed:1})
    let output=''
    reference.onOutput=text=>output+=text
    const session=await engine.createSession(gameSource(story))
    for(const text of [null,...steps]){
      output=''
      if(text)reference.provideInput(text)
      assert.equal(reference.run(500_000),RunState.WaitingForInput)
      const result=text?session.submit({kind:'line',text}):session.start()
      assert.equal(result.parts.at(-1).text,output.trim().replace(/>$/,'').trim())
      assert.equal(session.getPlayerView().input.prompt,'>')
    }
  })
}
