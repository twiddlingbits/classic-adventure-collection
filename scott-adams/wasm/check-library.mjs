import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {runServer} from 'universal-adventure-interface/server'
import {library,reviewedSources} from './shareware.mjs'
import assert from 'node:assert/strict'

const directory=process.argv[2]
if(!directory)throw Error('Pass the directory containing the extracted 1997 collection')
const sources=reviewedSources(directory)
const bytes=Array.from(readFileSync(new URL('../../.local/scottfree/ref.wasm',import.meta.url)))
const module=await WebAssembly.compile(new Uint8Array(bytes))
const games=library(module,directory)
const bundle=(await build({stdin:{resolveDir:import.meta.dirname,contents:"export {indexedDBPlayer,remotePlayer} from 'universal-adventure-interface/web'; export {createSession} from './session.mjs'"},bundle:true,write:false,format:'esm',platform:'browser'})).outputFiles[0].contents
const b=await chromium.launch({channel:'chrome'})
const server=await runServer({games,port:0})
try{
 const base=server.url
 const p=await b.newPage({serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,70)))
 await p.route('**/probe',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
 await p.route('**/test.mjs',r=>r.fulfill({contentType:'text/javascript',body:Buffer.from(bundle)}))
 await p.goto(base+'/probe')
 let count=0
 for(const {id,title,source} of sources){
  const data=Array.from(await source.read(source.entry))
  let calls=0,local
  const onRequest=r=>{if(r.url().includes('/api/game'))calls++}
  p.on('request',onRequest)
  for(const remote of [false,true]){
    const frames=await p.evaluate(async({remote,id,title,bytes,data})=>{
     const {createSession,indexedDBPlayer,remotePlayer}=await import('/test.mjs')
     const module=await WebAssembly.compile(new Uint8Array(bytes))
     const create=()=>createSession(module,{listing:{id,title,edition:'shareware'},entry:'test.dat',read:()=>new Uint8Array(data)})
     const connect=()=>remote?remotePlayer(id):indexedDBPlayer(create,{title,key:'test-'+id})
     let c=connect(),state=await c.read(),frames=[]
     const step=async(action,text)=>{
       state=await c.send({action,revision:state.revision,requestId:crypto.randomUUID(),...(text?{input:{kind:'line',text}}:{}),...(['save','load'].includes(action)?{name:'test'}:{})},new AbortController().signal,()=>{})
       const {view,result,canUndo,canRedo}=state
       if(view.fixedScreen?.rows.length!==24||view.fixedScreen.rows.some(l=>Array.from(l).length!==64))throw Error(id+' bad grid')
       frames.push({view,result,canUndo,canRedo})
     }
     try{
       await step('start')
       await step('save')
       const saved=JSON.stringify(state.view)
       await step('submit','I')
       const after=JSON.stringify(state.view)
       c.close();c=connect();state=await c.read()
       if(JSON.stringify(state.view)!==after)throw Error(id+' reconnect')
       await step('undo')
       if(JSON.stringify(state.view)!==saved)throw Error(id+' undo')
       await step('redo')
       if(JSON.stringify(state.view)!==after)throw Error(id+' redo')
       await step('load')
       if(JSON.stringify(state.view)!==saved)throw Error(id+' load')
       for(const t of ['I','LOOK','N','S']){
        if(state.view.screen==='end')break
        await step('submit',t)
       }
       await step('restart')
       return JSON.parse(JSON.stringify(frames))
     }finally{c.close()}
    },{remote,id,title,bytes,data})
    if(!remote){assert.equal(calls,0);local=frames}
    else{
      assert(calls>0)
      assert.equal(frames.length,local.length)
      for(const [i,f] of frames.entries())assert.deepEqual(f,local[i],id+' differs frame '+i)
      count+=frames.length
    }
  }
  p.off('request',onRequest)
  process.stdout.write(id+' ')
 }
 assert.deepEqual(errors,[])
 console.log('\n',count,'matched frames')
}finally{await server.close();await b.close()}
