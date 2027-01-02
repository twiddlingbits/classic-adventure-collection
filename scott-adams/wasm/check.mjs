import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {runServer} from 'universal-adventure-interface/server'
import {opening,labels,routes} from '../oracle/routes.mjs'
import {library} from './shareware.mjs'
import {createRelay} from './session.mjs'

const bytes=readFileSync(new URL('../../.local/scottfree/ref.wasm',import.meta.url))
const module=await WebAssembly.compile(bytes)
const createSession=()=>createRelay(module)
const title='Relay Hut'
if(process.argv.includes('--preview')){
  const directory=process.argv[process.argv.indexOf('--preview')+1]
  const server=await runServer(directory?{games:library(module,directory),port:0}:{createSession,title,port:0})
  console.log(server.url)
  process.once('SIGINT',()=>server.close())
}else await check()

async function check(){
  const result=await build({
    absWorkingDir:import.meta.dirname, stdin:{resolveDir:import.meta.dirname,contents:
      "export {indexedDBPlayer,remotePlayer} from 'universal-adventure-interface/web'; export {createRelay} from './session.mjs'"},
    bundle:true,write:false,format:'esm',platform:'browser'
  })
  const browser=await chromium.launch({channel:'chrome'})
  const server=await runServer({createSession,title,port:0})
  try{
    const page=await browser.newPage({serviceWorkers:'block'})
    let remote=false, calls=0
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!==server.url)return route.abort()
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
      if(url.pathname==='/bundle.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(result.outputFiles[0].contents)})
      if(url.pathname==='/api/game'){
        calls++
        if(remote)return route.continue()
      }
      return route.abort()
    })
    await page.goto(server.url)
    const replay=()=>page.evaluate(async({remote,title,bytes,paths})=>{
      const {indexedDBPlayer,remotePlayer,createRelay}=await import('/bundle.js')
      const module=await WebAssembly.compile(new Uint8Array(bytes))
      const open=()=>remote?remotePlayer():indexedDBPlayer(()=>createRelay(module),{key:'relay-1',title})
      let conn=open(),frame=await conn.read()
      const all=[]
      async function step(action,text){
        frame=await conn.send({action,revision:frame.revision,requestId:crypto.randomUUID(),
          ...(text?{input:{kind:'line',text}}:{}),
          ...(['save','load'].includes(action)?{name:'loft'}:{})},new AbortController().signal,()=>{})
        const {result,view,revision,canUndo,canRedo,saves}=frame
        all.push({result,view,revision,canUndo,canRedo,saves})
      }
      await step('start')
      for(const [i,commands] of paths.entries()){
        if(i)await step('restart')
        for(const cmd of commands)await step('submit',cmd)
      }
      await step('restart')
      await step('submit','N')
      await step('save')
      conn.close()
      conn=open()
      frame=await conn.read()
      if(!frame.view.fixedScreen.rows.join('\n').includes('Signal loft'))throw Error('Lost position')
      await step('submit','S')
      await step('undo')
      await step('redo')
      await step('load')
      conn.close()
      return JSON.parse(JSON.stringify(all))
    },{remote,title,bytes:Array.from(bytes),paths:Object.values(routes).map(steps=>steps.map(([cmd])=>cmd))})
    const local=await replay()
    assert.equal(calls,0)
    remote=true
    const hosted=await replay()
    assert.ok(calls>0)
    assert.equal(hosted.length,local.length)
    let n=0
    for(const steps of Object.values(routes)){
      for(const [cmd,expect,pattern] of [['open',opening],...steps]){
        const frame=local[n++]
        const text=frame.result.parts.map(p=>p.text).join(' ').replace(/\s+/g,' ')
        assert.equal(labels(text),expect,cmd)
        if(pattern)assert.match(text,pattern)
      }
    }
    for(const [i,frame] of local.entries())assert.deepEqual(frame,hosted[i],'Frame '+i)
    assert.equal(local.length,n+7)
    for(const [i,room] of ['Relay hut','Signal loft','Relay hut','Signal loft'].entries())
      assert.ok(local.at(i-4).view.fixedScreen.rows.join('\n').includes(room))
    console.log(bytes.length,'bytes,',n,'reference frames,',local.length,'matching UAI server and IndexedDB frames')
  } finally {
    await server.close()
    await browser.close()
  }
}
