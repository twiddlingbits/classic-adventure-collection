// The VM owns the story, parser, RNG and windows. UAI owns host controls and history.
import {Machine} from '@frotzinc/zmachine'
import {pack,unpack,validatePosition} from './position.mjs'
import pkg from '../package.json' with {type:'json'}

export const engine={apiVersion:1,id:'original-adventure-collection/z-machine',version:pkg.version,createSession}

function checked(vm){
  if(!(vm instanceof Machine))throw Error(vm.fault.message)
  return vm
}

function resume(vm,value){
  const fault=vm.resume(value)
  if(fault)throw Error(fault.message)
}

function playerInput(input,stop){
  if(input?.kind==='timeout'&&stop.timeout)return {timeout:true}
  if(stop.kind==='input-char'&&input?.kind==='key'){
    if(input.key==='Enter')return {char:13}
    if(typeof input.key==='string'&&/^[ -~]$/.test(input.key))return {char:input.key.charCodeAt(0)}
  }
  if(stop.kind==='input-line'&&input?.kind==='line'&&typeof input.text==='string'&&
    !/[\x00-\x1f\x7f]/.test(input.text))
    return {line:stop.preloaded+input.text}
  throw Error(stop.kind==='input-line'?'Expected a line of up to '+stop.maxLength+' characters':'Expected a single key')
}

function nextInput(stop,prompt){
  if(stop.kind==='quit')return {kind:'none'}
  const deadline=stop.timeout?{deadlineMs:stop.timeout.tenths*100}:{}
  if(stop.kind==='input-char')return {kind:'key',lineFallback:true,prompt,...deadline}
  return {kind:'line',prompt:prompt+stop.preloaded,...deadline}
}

function publicView(title,{vm,stop,prompt}){
  const input=nextInput(stop,prompt)
  const view={screen:input.kind==='none'?'end':'play',title,input,turn:vm.state.counters.turns}
  const status=vm.state.screen.statusLine
  if(status?.moves!==undefined)view.turn=status.moves
  if(status?.location)view.location={name:status.location,description:''}
  if(status?.score!==undefined)view.score=status.score
  return view
}

function reply({vm,stop,text}){
  const {statusLine:s,upper}=vm.state.screen
  const lines=upper.grid.map(row=>row.map(cell=>cell.ch).join('').trimEnd()).join('\n').trimEnd()
  const parts=[]
  if(stop.kind!=='quit'&&s?.location){
    const value=s.hours===undefined?'Score: '+s.score+'  Moves: '+s.moves:
      'Time: '+s.hours+':'+String(s.minutes).padStart(2,'0')
    parts.push({type:'text',text:s.location+'  '+value})
  }
  if(lines)parts.push({type:'text',text:lines})
  if(text)parts.push({type:'text',text})
  return {status:stop.kind==='quit'?'ended':'ok',parts}
}

// A native SAVE is one virtual Quetzal disk per journey, distinct from named UAI saves.
// Service a bounded number of disk requests before returning to the host.
function run(vm,disk){
  for(let i=0;i<8;i++){
    const stop=vm.run(500_000)
    switch(stop.kind){
      case 'fault':throw Error(stop.fault.message)
      case 'budget':throw Error('Z-machine instruction limit exceeded')
      case 'save':disk=stop.data;resume(vm,{saved:true});continue
      case 'restore':resume(vm,{restore:disk});continue
      case 'input-line':case 'input-char':case 'quit':break
      default:throw Error('Unknown Z-machine input request')
    }
    const raw=vm.flushText()
    // A prompt is part of the story. Only separate a trailing command chevron.
    const prompt=stop.kind==='input-line'?raw.match(/>+ *$/)?.[0]??'':''
    const text=raw.slice(0,raw.length-prompt.length).trimEnd().replace(/^\n+/,'')
    vm.state.screen.lower.runs=[]
    vm.state.screen.beeps=[]
    return {vm,stop,disk,text,prompt}
  }
  throw Error('Too many Z-machine disk requests')
}

export async function createSession(source){
  const file=await source.read(source.entry)
  if(!(file instanceof Uint8Array)||file.length<64||file.length>524288)throw Error('Invalid Z-machine story size')
  // Buffer.slice aliases caller memory in Node. The VM expects Uint8Array.slice to copy.
  const story=new Uint8Array(file)
  if(![3,4,5,8].includes(story[0]))throw Error('Expected raw Z-code version 3, 4, 5 or 8')
  const size=story[14]*256+story[15]
  if(size<64||size>story.length)throw Error('Invalid dynamic memory size')
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',story)),
    b=>b.toString(16).padStart(2,'0')).join('')
  const gameId=source.listing?.id??'z-'+digest
  const title=source.listing?.title??source.entry
  const identity=JSON.stringify([gameId,source.listing?.edition??'',digest])
  const options={seed:crypto.getRandomValues(new Uint32Array(1))[0],header:{colour:false}}
  let current
  return {
    gameId,requires:[],presentation:'transcript',
    help:'Use the original game commands. SAVE and RESTORE share one virtual disk in this journey.',
    start(){
      current=run(checked(Machine.create(story,options)),null)
      return reply(current)
    },
    submit(input){
      if(!current||current.stop.kind==='quit')throw Error('No active Z-machine prompt')
      if(input?.kind==='line'&&current.stop.kind==='input-line'&&typeof input.text==='string'&&
         input.text.length+current.stop.preloaded.length>current.stop.maxLength){
        const max=current.stop.maxLength-current.stop.preloaded.length
        return {status:'blocked',createsUndoPoint:false,turnsSpent:0,
          parts:[{type:'text',text:'This story accepts up to '+max+' characters at this prompt.'}]}
      }
      const value=playerInput(input,current.stop)
      // Commit only after a successful run. A failed command cannot damage a saved position.
      const vm=checked(Machine.fromSnapshot(story,current.vm.snapshot(),options))
      resume(vm,value)
      current=run(vm,current.disk)
      return {...reply(current),createsUndoPoint:true,turnsSpent:input.kind==='line'?1:0}
    },
    getPlayerView(){
      return current?publicView(title,current):{screen:'ready',title,input:{kind:'none'}}
    },
    snapshot(){
      if(!current)throw Error('No position')
      const {vm,disk,prompt,text}=current
      return {formatVersion:1,state:{identity,data:pack({machine:vm.snapshot(),disk,prompt,text})}}
    },
    restore(save){
      if(!Number.isSafeInteger(save?.formatVersion)||typeof save.state?.identity!=='string')throw Error('Invalid checkpoint')
      if(save.formatVersion!==1||save.state.identity!==identity)
        throw Object.assign(Error('Different Z-machine edition or format'),{code:'UAI_INCOMPATIBLE_SAVE'})
      const state=unpack(save.state.data)
      validatePosition(state,size,story.length)
      const vm=checked(Machine.fromSnapshot(story,state.machine,options))
      const stop=vm.state.input.pending?vm.run(0):{kind:'quit'}
      const candidate={vm,stop,disk:state.disk,prompt:state.prompt,text:state.text}
      const result=reply(candidate)
      current=candidate
      return result
    }
  }
}
