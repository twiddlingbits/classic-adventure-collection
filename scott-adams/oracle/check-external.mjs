// Test only the reviewed interpreter source, without game assets or the web app.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

if (!process.argv[2]) throw Error('Pass the reviewed src/engine directory. See scott-adams/README.md.')
const src=resolve(process.argv[2])
const hashes={
  actions:'cf158e27394473dc9504a90af55e3de2bfc818e79dd56ab4c361e12c5c94c816',
  parser:'81016690baad432e9bcd5c312514532d6419993ce9ef57a56655bd2c150668fb',
  types:'9e7939813a02ca3a941136bb2e7dcb3c2d0d479da236a2f3ee2165d4defac991',
  vm:'2fff2039786a5603069b590ca592884ff73745f70590e27c6e844c3fe6b5e2ad'
}
const files=new Map()
for (const [name,hash] of Object.entries(hashes)){
  const source=readFileSync(resolve(src,name+'.ts'),'utf8').replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(source).digest('hex'),hash,'Unexpected source for '+name)
  files.set(name,source)
}
const result=await build({
  entryPoints:[resolve(import.meta.dirname,'../signal-loom.mjs')],
  bundle:true,format:'esm',platform:'browser',write:false,
  plugins:[{name:'reviewed-inputs',setup(builder){
    builder.onResolve({filter:/^\.\/(actions|vm|types|parser)$/},({path})=>({path:path.slice(2),namespace:'engine'}))
    builder.onLoad({filter:/.*/,namespace:'engine'},({path})=>({contents:files.get(path),loader:'ts'}))
  }}]
})
const bytes=result.outputFiles[0].contents
const {test}=await import('data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'))
const n=await test()
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({serviceWorkers:'block'})
  const origin='https://synthetic.invalid'
  await page.route('**/*',route=>{
    const url=route.request().url()
    if(url===origin+'/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Signal Loom</title>'})
    if(url===origin+'/test.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(bytes)})
    return route.abort()
  })
  await page.goto(origin+'/')
  const c=await page.evaluate(async()=>await (await import('/test.js')).test())
  assert.deepEqual(n,c)
  const fromNode=await page.evaluate(async cp=>await (await import('/test.js')).test(cp),n.checkpoint)
  const fromChrome=await test(c.checkpoint)
  assert.deepEqual(fromChrome,fromNode)
  assert.equal(fromChrome.checkpoint.state.machine.currentRoom,1)
  assert.equal(fromChrome.checkpoint.state.turn,2)
  console.log('Node and Chrome agree. This checks portability only.')
  console.log({steps:n.steps,automatic:n.automatic,empty:n.empty,malformed:n.malformed})
  console.table(n.probes)
} finally { await browser.close() }
