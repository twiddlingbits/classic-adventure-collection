// Install only the candidate in a fresh project. The host supplies UAI and Chrome.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {runServer} from 'universal-adventure-interface/server'
import {listEngines,openGame} from 'universal-adventure-interface/node'
import {dat} from '../oracle/relay.mjs'

if(!process.argv[2])throw Error('Specify the reviewed ScottFree .tgz')
const project=mkdtempSync(join(tmpdir(),'scottfree-install-'))
const install=['install','--offline','--ignore-scripts','--no-audit','--no-fund']
copyFileSync(resolve(process.argv[2]),join(project,'candidate.tgz'))
writeFileSync(join(project,'package.json'),JSON.stringify({
  private:true,dependencies:{'scott-free':'file:./candidate.tgz'}
}))
if(process.platform==='win32'){
  execFileSync(process.execPath,[join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),...install],{cwd:project})
}else execFileSync('npm',install,{cwd:project})

const root=join(project,'node_modules/scott-free')
const read=file=>readFileSync(join(root,file),'utf8')
const pkg=JSON.parse(read('package.json'))
assert.equal(pkg.private,true)
assert.equal(pkg.scripts,undefined)
assert.equal(pkg.dependencies,undefined)
assert.equal(pkg.license,'GPL-2.0-or-later')
assert.deepEqual(pkg.exports,{'./engine':{browser:'./browser/engine.mjs',default:'./engine.mjs'}})
assert.match(read('COPYING'),/GNU GENERAL PUBLIC LICENSE/)
assert.match(read('THIRD-PARTY-NOTICES.txt'),/wasi-libc/)
for(const file of ['upstream/ScottCurses.c','upstream/Scott.h','generated/trial.c',
  'scott-adams/engine.mjs','scott-adams/dat.mjs','scott-adams/pack/build.mjs',
  'scott-adams/wasm/session.mjs','scott-adams/wasm/shim.h','scott-adams/wasm/bridge.h','scott-adams/wasm/build.mjs'])
  assert.ok(read('source/'+file).length,file)
for(const file of readdirSync(root,{recursive:true}))
  assert.doesNotMatch(file,/\.(?:dat|tgz|zip|wasm|cmd|dsk|exe|webp)$|listing\.json/i)

const id='scott-free/engine'
const listing={engine:id,id:'relay-hut',entry:'relay.dat',title:'Relay Hut',edition:'test',requires:[]}
const path=join(project,'listing.json')
writeFileSync(path,JSON.stringify(listing))
writeFileSync(join(project,listing.entry),dat)
assert.deepEqual(await listEngines({project}),[{engine:id,extensions:[]}])
await assert.rejects(openGame(path,{project,approvedEngines:[]}),/Unapproved engine/)
await assert.rejects(openGame(join(project,listing.entry),{project}),/No engine/)
const load=()=>openGame(path,{project,approvedEngines:[id]})
// Exercise the installed CLI path. Host controls must not enter the adventure.
const cli=fileURLToPath(new URL('./cli.js',import.meta.resolve('universal-adventure-interface/node')))
const plain=execFileSync(process.execPath,[cli,'play','relay.dat','--engine',id,'--plain'],{
  cwd:project,encoding:'utf8',input:'I\nN\n:undo\n:redo\n:quit\nBLURP\n'
}).replaceAll('\r\n','\n')
assert.match(plain,/Relay hut\.[\s\S]*Obvious exits: North\.[\s\S]*I can also see: Fixed bolt/)
assert.match(plain,/Signal loft\.[\s\S]*Obvious exits: South\./)
assert.match(plain,/Move undone\.[\s\S]*Relay hut\.[\s\S]*Move redone\.[\s\S]*Signal loft\./)
assert.doesNotMatch(plain,/BLURP|don't know/)
assert.equal(plain.match(/Relay hut\./g).length,2) // Opening and Undo, never inventory.
assert.equal(plain.match(/Tell me what to do \? /g).length,5)
const node=await load()
await node.start()
const opening=node.getPlayerView()
assert.equal(opening.fixedScreen.columns,64)
assert.equal(opening.fixedScreen.rows.length,24)
await node.submit({kind:'line',text:'N'})
const north=node.getPlayerView()
assert.match(north.fixedScreen.rows[0],/Signal loft/)
const saved=node.snapshot()

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({serviceWorkers:'block'})
  const origin='https://relay.invalid'
  const requests=[]
  await page.route('**/*',route=>{
    const url=route.request().url()
    requests.push(url)
    if(url===origin+'/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(url===origin+'/engine.mjs')return route.fulfill({contentType:'text/javascript',body:read(pkg.exports['./engine'].browser)})
    return route.abort()
  })
  await page.goto(origin+'/')
  const actual=await page.evaluate(async({listing,dat,saved})=>{
    const {engine}=await import('/engine.mjs')
    const session=await engine.createSession({listing,entry:listing.entry,read:path=>{
      if(path!==listing.entry)throw Error('Unexpected resource '+path)
      return new TextEncoder().encode(dat)
    }})
    await session.start()
    const first=session.getPlayerView()
    await session.restore(saved)
    const restored=session.getPlayerView()
    await session.submit({kind:'line',text:'S'})
    return {id:engine.id,version:engine.version,first,restored,after:session.getPlayerView(),checkpoint:session.snapshot()}
  },{listing,dat,saved})
  assert.deepEqual(requests,[origin+'/',origin+'/engine.mjs'])
  assert.equal(actual.id,id)
  assert.equal(actual.version,pkg.version)
  assert.deepEqual(actual.first,opening)
  assert.deepEqual(actual.restored,north)
  const fresh=await load()
  await fresh.restore(actual.checkpoint)
  assert.deepEqual(fresh.getPlayerView(),actual.after)
  await node.submit({kind:'line',text:'S'})
  assert.deepEqual(node.getPlayerView(),actual.after)
  // The UAI browser still renders just the grid, with one editor at the cursor.
  const server=await runServer({createSession:load,title:listing.title,port:0})
  try{
    const ui=await browser.newPage({serviceWorkers:'block'})
    const errors=[]
    ui.on('pageerror',error=>errors.push(error.message))
    ui.setDefaultTimeout(8000)
    await ui.goto(server.url)
    const input=ui.locator('pre.character-screen input')
    if(await ui.getByRole('button',{name:/^Begin/}).isVisible())await ui.getByRole('button',{name:/^Begin/}).click()
    await input.waitFor()
    const screen=ui.locator('pre.character-screen')
    assert.equal((await screen.innerText()).match(/Tell me what to do \?/g).length,1)
    await input.fill('N')
    await input.press('Enter')
    await ui.waitForFunction(()=>document.querySelector('pre.character-screen')?.innerText.includes('Signal loft.'))
    await ui.reload()
    await input.waitFor()
    assert.match(await screen.innerText(),/Signal loft\./)
    await ui.getByRole('button',{name:'Undo'}).click()
    await ui.waitForFunction(()=>document.querySelector('pre.character-screen')?.innerText.includes('Relay hut.'))
    assert.deepEqual(errors,[])
    await ui.close()
  }finally{await server.close()}
  console.log(pkg.name,pkg.version,'installed offline. Approved Node and browser engine, 64x24, both checkpoint directions passed.')
}finally{await browser.close()}
