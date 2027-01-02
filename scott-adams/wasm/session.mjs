// Laboratory adapter for the original Relay Hut test data only.
// No File input, host filesystem, networking or external game loading.
import {dat} from '../oracle/relay.mjs'
const encode=new TextEncoder(), decode=new TextDecoder()
const bytes=encode.encode(dat)
if(bytes.length>4096)throw Error('Test data exceeds the input area')

export function createRelay(module){
  let current
  const exit={}
  // Only libc's unused I/O fallback paths import WASI. Fail on any use.
  function noIO(){throw Error('Unexpected WASI I/O')}
  const imports={
    wasi_snapshot_preview1:{fd_close:noIO,fd_fdstat_get:noIO,fd_seek:noIO,fd_write:noIO},
    host:{halt(code){if(code)throw Error('Driver stopped: '+code);throw exit}}
  }
  function position(cp){
    const e=new WebAssembly.Instance(module,imports).exports
    e._initialize()
    const mem=()=>new Uint8Array(e.memory.buffer)
    const read=p=>decode.decode(mem().subarray(p,mem().indexOf(0,p)))
    mem().set(bytes,e.bytes())
    e.setup(bytes.length)
    const fields=()=>new Int32Array(e.memory.buffer,e.state(0),66)
    if(cp){
      fields().set(cp.fields)
      e.state(1)
      // Look() can show newer information than the last actual screen.
      mem().set(encode.encode(cp.top+'\0'),e.top())
    }
    return text=>{
      let ended=false
      try{
        if(text===undefined)e.begin()
        else {mem().set(encode.encode(text+'\0'),e.request());e.move()}
      }catch(reason){
        if(reason!==exit)throw reason
        ended=true
      }
      const reply=read(e.bottom())
      const advanced=text!==undefined && !reply.includes("word(s) I don't know")
      current={fields:Array.from(fields()),top:read(e.top()),ended,turn:(cp?.turn??0)+Number(advanced)}
      return {parts:[{type:'text',text:reply.trim()}],status:ended?'ended':advanced||text===undefined?'ok':'unknown',
              ...(text===undefined?{}:{turnsSpent:Number(advanced),createsUndoPoint:advanced})}
    }
  }
  return {
    gameId:'relay-hut',requires:[],presentation:'structured',
    start(){return position()()},
    submit(input){
      if(!current || current.ended || input.kind!=='line'||typeof input.text!=='string'||!/^[ -~]{1,64}$/.test(input.text))
        throw Error('Expected a short ASCII command')
      return position(current)(input.text)
    },
    getPlayerView(){
      const title='Relay Hut'
      if(!current)return {title,screen:'ready',input:{kind:'none'}}
      return {title,screen:current.ended?'end':'play',turn:current.turn,
              location:{name:'Location',description:current.top.trimEnd()},
              input:current.ended?{kind:'none'}:{kind:'line',prompt:'> '}}
    },
    snapshot(){
      if(!current)throw Error('No position')
      return {formatVersion:1,state:structuredClone(current)}
    },
    restore(save){
      const s=save?.state
      if(save?.formatVersion!==1 || !Array.isArray(s?.fields) || s.fields.length!==66 ||
         !Array.from(s.fields).every(x=>Number.isInteger(x)&&x===(x|0)) ||
         typeof s.top!=='string'||encode.encode(s.top).length>=8192 || typeof s.ended!=='boolean' ||
         !Number.isSafeInteger(s.turn) || s.turn<0)throw Error('Invalid test checkpoint')
      current=structuredClone(s)
      return {status:s.ended?'ended':'ok',parts:[]}
    }
  }
}
