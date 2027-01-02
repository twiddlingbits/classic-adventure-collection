// Use only reviewed text DATs. Each position gets an isolated Wasm instance.
import {dat} from '../oracle/relay.mjs'
import {parseDat} from '../dat.mjs'
const columns=64, lines=24, cells=columns*lines, upperRows=11
function display({grid,cursor,ended}){
  const rows=Array.from({length:lines},(_,i)=>grid.slice(i*columns,(i+1)*columns))
  return {columns,rows,...(ended?{}:{cursor:{row:Math.floor(cursor/columns),column:cursor%columns}})}
}
// A plain terminal reads reply parts. Reuse the exact curses output without
// repeating a static upper window or the prompt drawn by the host.
function prompt({grid,cursor,ended}){
  return ended?'':grid.slice(cursor-cursor%columns,cursor)
}
function transcript(state,drawn,reply=''){
  const upper=drawn?display(state).rows.slice(0,upperRows).map(row=>row.trimEnd()).join('\n').trimEnd():''
  const suffix=prompt(state)
  const lower=(suffix && reply.endsWith(suffix)?reply.slice(0,-suffix.length):reply).trim()
  return [upper,lower].filter(Boolean).map(text=>({type:'text',text}))
}
const encode=new TextEncoder(), decode=new TextDecoder()
export function createRelay(module){
  return session(module,encode.encode(dat),'relay-hut','Relay Hut','relay-1')
}

export async function createSession(module,source){
  const bytes=await source.read(source.entry)
  if(!(bytes instanceof Uint8Array)||bytes.length>65536)throw Error('Expected a small text DAT')
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  const digest=Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
  return session(module,bytes,source.listing?.id??'scottfree',source.listing?.title??'ScottFree',digest,source.listing?.edition)
}

function session(module,bytes,gameId,title,digest,edition=''){
  // One 1997 conversion parks an item in slot 50 outside its 35 rooms.
  // Preserve this value only for those exact bytes, without changing the data.
  const offstage=digest==='aa0cae2828fcbac6df3628faab4c74910625e6359b70a8e8aaa24316bc135d5a'?50:undefined
  const game=parseDat(bytes,{offstage})
  if(bytes.length>65536||game.items.length<10)throw Error('Unsupported ScottFree database size')
  const size=56+game.items.length
  const identity=JSON.stringify([gameId,edition,digest])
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
    const fields=()=>new Int32Array(e.memory.buffer,e.state(0),size)
    if(cp){
      fields().set(cp.fields)
      e.state(1)
      mem().set(encode.encode(cp.grid),e.grid())
      e.resume(cp.cursor)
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
      const advanced=!!e.accepted()
      const grid=decode.decode(mem().subarray(e.grid(),e.grid()+cells))
      current={fields:Array.from(fields()),grid,cursor:e.cursor(),ended,turn:(cp?.turn??0)+Number(advanced)}
      return {parts:transcript(current,e.roomDrawn(),reply),status:ended?'ended':advanced||text===undefined?'ok':'unknown',
              ...(text===undefined?{}:{turnsSpent:Number(advanced),createsUndoPoint:advanced})}
    }
  }
  return {
    gameId,requires:[],presentation:'screen',
    start(){return position()()},
    submit(input){
      if(!current || current.ended || input?.kind!=='line'||typeof input.text!=='string'||!/^[ -~]{0,64}$/.test(input.text))
        throw Error('Expected a short ASCII command')
      return position(current)(input.text)
    },
    getPlayerView(){
      if(!current)return {title,screen:'ready',input:{kind:'none'}}
      return {title,screen:current.ended?'end':'play',turn:current.turn,
              fixedScreen:display(current),
              input:current.ended?{kind:'none'}:{kind:'line',prompt:prompt(current)}}
    },
    snapshot(){
      if(!current)throw Error('No position')
      return {formatVersion:3,state:{identity,...structuredClone(current)}}
    },
    restore(save){
      const s=save?.state
      if(!Number.isSafeInteger(save?.formatVersion) || typeof s?.identity!=='string' ||
         !Array.isArray(s.fields) || !Number.isSafeInteger(s.turn))throw Error('Invalid checkpoint')
      if(save.formatVersion!==3 || s.identity!==identity)
        throw Object.assign(Error('Different ScottFree edition or format'),{code:'UAI_INCOMPATIBLE_SAVE'})
      const room=n=>n>=0&&n<game.rooms.length
      if(s.fields.length!==size ||
         !Array.from(s.fields).every(x=>Number.isInteger(x)&&x===(x|0)) ||
         !room(s.fields[2]) || !room(s.fields[3]) ||
         !s.fields.slice(56).every(n=>room(n)||n===255||n===offstage) ||
         s.fields[7]<0 || s.fields[7]>4096 ||
         !Array.from({length:16},(_,i)=>s.fields[9+i*3]).every(room) ||
         typeof s.grid!=='string'||s.grid.length!==cells||/[^ -~]/.test(s.grid)||
         !Number.isInteger(s.cursor)||s.cursor<upperRows*columns||s.cursor>=cells||
         typeof s.ended!=='boolean' ||
         s.turn<0)throw Error('Invalid checkpoint')
      current=structuredClone(s)
      return {status:s.ended?'ended':'ok',parts:transcript(current,true)}
    }
  }
}
