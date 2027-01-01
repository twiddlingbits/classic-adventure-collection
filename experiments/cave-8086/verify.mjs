import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {engine,files} from './engine.mjs'
import {loadSegment,machine} from './dos.mjs'

// Only accept trusted local test saves. Each child receives one input and
// its complete checkpoint. No command history or live VM crosses processes.
if(process.argv[2]==='--worker'){
  const {day,save,line}=JSON.parse(readFileSync(0,'utf8'))
  const s=engine.createSession(day)
  s.restore(save)
  const reply=s.submit({kind:'line',text:line})
  process.stdout.write(JSON.stringify({reply,save:s.snapshot()}))
}else{
  // Original regression fixture from local interactive testing. Stops at the coins.
  const route=[
    ['no',/YOU ARE STANDING AT THE END OF A ROAD/],
    ['enter',/SHINY BRASS LAMP/],['get keys',/^OK$/],['get lamp',/^OK$/],
    ['out',/END OF ROAD/],['south',/VALLEY/],['south',/SPLASHES/],['south',/GRATE IS LOCKED/],
    ['unlock grate',/NOW UNLOCKED/],['down',/GRATE IS OPEN/],['west',/WICKER CAGE/],
    ['get cage',/^OK$/],['on',/LAMP IS NOW ON/],['west',/MAGIC WORD XYZZY/],
    ['west',/SLOPING/],['west',/LITTLE BIRD/],['get bird',/^OK$/],['west',/SMALL PIT/],
    ['down',/VAST HALL/],['south',/NUGGET OF GOLD/],['get gold',/^OK$/],
    ['north',/HALL OF MISTS/],['north',/SNAKE BARS/],['free bird',/DRIVES THE SNAKE AWAY/],
    ['west',/MANY COINS/],['get coins',/^OK$/]
  ]
  for(const day of ['11','31']){
    const read=files(day)
    const reference=machine(read('cave.exe'),read('text.dat'))
    const welcome=reference.run()
    const {save:initial}=JSON.parse(read('opening.json'))
    assert.deepEqual(reference.snapshot(),initial)
    assert.equal(initial.dos.pos,read('text.dat').length)
    const messages=verifyMessages(read,reference.m)
    reference.pin()
    const session=engine.createSession(day)
    assert.equal(session.start().parts[0].text,welcome.output.trim())
    let save=session.snapshot(),largest=0
    const initialPosition=save.state.vm
    for(const [line,pattern] of route){
      const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--worker'],{
        input:JSON.stringify({day,save,line}),encoding:'utf8'})
      assert.equal(child.status,0,line+' '+child.stderr)
      const result=JSON.parse(child.stdout)
      const expected=reference.run(line)
      const text=result.reply.parts[0].text
      assert.match(text,pattern,line)
      assert.equal(text,expected.output.replace(/ *\r\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim(),line)
      save=result.save
      assert.deepEqual(save.state.vm,reference.snapshot(),line)
      largest=Math.max(largest,Buffer.byteLength(JSON.stringify(save)))
    }
    const other=engine.createSession(day==='11'?'31':'11')
    assert.throws(()=>other.restore(save),/Incompatible/)
    session.restore({formatVersion:1,state:{vm:initialPosition,last:welcome.output.trim()}})
    const send=text=>session.submit({kind:'line',text}).parts[0].text
    assert.match(send('yes'),/SOMEWHERE NEARBY/)
    send('enter')
    assert.match(send('xyzzy'),/DEBRIS ROOM/)
    console.log({day,messages,freshProcesses:route.length,exe:read('cave.exe').length,largest})
  }
}

// Read the actual common block at its link-map address. The original uses
// the same I counter for the travel table, then continues indexing messages.
function verifyMessages(read,mem){
  const [,seg,off]=/^WORDS\s+WORDS\s+AUTO\s+([a-f0-9]+):([a-f0-9]+)/im.exec(read('cave.map').toString())
  const start=(loadSegment+parseInt(seg,16))*16+parseInt(off,16)
  let row=0,count=0,section=0
  for(const line of read('text.dat').toString('ascii').trimEnd().split('\r\n')){
    if(line.startsWith('-1')){section=0;continue}
    if(!section){
      section=Number(line)
      if(section===3)row=0
      continue
    }
    if(section===4)continue
    if(section===3){row+=line.trim().split(/\s+/).length-2;continue}
    let actual=''
    for(let col=0;col<20;col++){
      const addr=start+5*(col*600+row)
      actual+=mem.toString('ascii',addr,addr+5)
    }
    assert.equal(actual.trimEnd(),line.slice(7).trimEnd(),'Message row '+(row+1))
    row++
    count++
  }
  assert.equal(count,331)
  return count
}
