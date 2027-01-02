import {deflateSync,inflateSync} from 'fflate'

const limit=2*1024*1024

// Keep only dynamic memory. The story's immutable bytes come from GameSource.
// Chunk conversion for browsers where Uint8Array.toBase64 is not available.
function encode(bytes){
  let text=''
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(text)
}
const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0))

export function pack(position){
  const json=JSON.stringify(position,(_,v)=>v instanceof Uint8Array?encode(v):v)
  const bytes=new TextEncoder().encode(json)
  if(bytes.length>limit)throw Error('Z-machine position too large')
  return {length:bytes.length,bytes:encode(deflateSync(bytes,{level:3}))}
}

export function unpack(data){
  try{
    if(!Number.isSafeInteger(data?.length)||data.length<1||data.length>limit||
       typeof data.bytes!=='string'||data.bytes.length>limit*2)throw Error()
    const bytes=inflateSync(decode(data.bytes),{out:new Uint8Array(data.length+1)})
    if(bytes.length!==data.length)throw Error()
    const state=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes))
    if(state.disk!==null)state.disk=decode(state.disk)
    if(!Array.isArray(state.machine.undo)||state.machine.undo.length>10)throw Error()
    for(const s of [state.machine,...state.machine.undo])s.dynamic=decode(s.dynamic)
    return state
  }catch{throw Error('Invalid Z-machine checkpoint')}
}

export function validatePosition({machine:m,disk,prompt,text},size,end){
  const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
  const words=a=>Array.isArray(a)&&a.every(w=>valid(w,65536))
  const frame=f=>valid(f?.returnPC,end)&&words(f.locals)&&f.locals.length<=15&&words(f.evalStack)
  const position=s=>s.dynamic.length===size&&valid(s.pc,end)&&Array.isArray(s.frames)&&s.frames.length>0&&
    s.frames.every(frame)&&['session','xorshift'].includes(s.random?.mode)&&
    Number.isInteger(s.random.session)&&Number.isInteger(s.random.xorshift)
  const p=m.input?.pending
  const u=m.screen?.upper
  if(!position(m)||!m.undo.every(position)||!Number.isSafeInteger(m.counters?.turns)||m.counters.turns<0||
     !m.story||!Array.isArray(m.streams?.memory)||m.screen?.width!==80||m.screen.height!==25||
     !Array.isArray(u?.grid)||!valid(u.rows,26)||u.grid.length!==u.rows||!u.cursor||
     !u.grid.every(row=>Array.isArray(row)&&row.length===80&&row.every(cell=>typeof cell?.ch==='string'))||
     !Array.isArray(m.screen.lower?.runs)||!Array.isArray(m.screen.beeps)||
     !(p===null||p?.kind==='char'||p?.kind==='line'&&valid(p.textBuffer,size)&&valid(p.parseBuffer,size))||
     (p?.timeout&&!valid(p.timeout.tenths-1,65535))||
     (disk!==null&&String.fromCharCode(...disk.subarray(0,4))!=='FORM')||
     typeof text!=='string'||typeof prompt!=='string')throw Error('Invalid Z-machine checkpoint')
}
