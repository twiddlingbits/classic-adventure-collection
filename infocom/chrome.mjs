import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {bundle} from './build.mjs'
import {engine} from './engine.mjs'
import {preview} from './preview.mjs'
import {gameSource,reviewed} from './library.mjs'
import {walks} from './walks.mjs'

const executablePath=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
const browser=await chromium.launch({executablePath})
const modules={'/engine.mjs':bundle(),'/walk.mjs':bundle(fileURLToPath(import.meta.resolve('universal-adventure-interface/walk')))}
try{
  if(process.argv.includes('--promos')){
    const {promos}=await import('./promos.mjs')
    const page=await browser.newPage()
    await page.route('**/*',route=>{
      const path=new URL(route.request().url()).pathname
      if(path==='/')return route.fulfill({contentType:'text/html',body:'<title>Promotional stories</title>'})
      if(!Object.hasOwn(modules,path))return route.abort()
      return route.fulfill({body:modules[path],contentType:'text/javascript'})
    })
    await page.goto('http://127.0.0.1/')
    for(const {story,walks:routes} of await promos()){
      await page.evaluate(async({listing,encoded,routes})=>{
        const {engine}=await import('/engine.mjs')
        const {runWalkthrough}=await import('/walk.mjs')
        const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
        const factory=()=>engine.createSession({listing,entry:listing.entry,read:async()=>bytes})
        for(const walk of routes)await runWalkthrough(factory,walk)
      },{listing:story.listing,encoded:story.bytes.toString('base64'),routes})
      console.log(story.listing.entry,routes.length,'browser promotional routes passed')
    }
    await page.close()
  }
  for(const [key,walk] of Object.entries(walks)){
    const story=reviewed(key)
    const server=await preview(story,0)
    try{
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(7000)
      await page.route('**/*',route=>{
        const {origin,pathname}=new URL(route.request().url())
        if(origin+'/'!==server.url)return route.abort()
        if(Object.hasOwn(modules,pathname))return route.fulfill({body:modules[pathname],contentType:'text/javascript'})
        return route.continue()
      })
      await page.goto(server.url)
      await page.locator('form input').waitFor()
      const node=await engine.createSession(gameSource(story))
      node.start()
      const text=walk.steps[0].command
      const first=node.submit({kind:'line',text})
      const checkpoint=JSON.parse(JSON.stringify(node.snapshot()))
      const result=await page.evaluate(async({checkpoint,walk})=>{
        const {engine}=await import('/engine.mjs')
        const {runWalkthrough}=await import('/walk.mjs')
        const listing=await (await fetch('/listing.json')).json()
        const bytes=new Uint8Array(await (await fetch('/story')).arrayBuffer())
        const factory=()=>engine.createSession({listing,entry:listing.entry,read:async()=>bytes})
        const {steps}=await runWalkthrough(factory,walk)
        const session=await factory()
        const restored=await session.restore(checkpoint)
        const next=await session.submit({kind:'line',text:'inventory'})
        return {steps,restored,next,checkpoint:await session.snapshot(),view:session.getPlayerView()}
      },{checkpoint,walk})
      assert.equal(result.steps,walk.steps.length)
      assert.deepEqual(result.restored.parts,first.parts)
      assert.deepEqual(result.next,node.submit({kind:'line',text:'inventory'}))
      const cold=await engine.createSession(gameSource(story))
      cold.restore(result.checkpoint)
      assert.deepEqual(cold.getPlayerView(),result.view)
      assert.deepEqual(cold.submit({kind:'line',text:'look'}),node.submit({kind:'line',text:'look'}))

      // Disconnect the actual UAI web player after loading it, then reopen the same IndexedDB journey.
      for(const width of [1280,390]){
        await page.setViewportSize({width,height:810})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      await page.unrouteAll()
      await page.context().setOffline(true)
      await page.locator('form input').fill(text)
      await page.locator('form input').press('Enter')
      const response=first.parts.at(-1).text
      await page.getByText(response,{exact:true}).last().waitFor()
      await page.context().setOffline(false)
      await page.reload()
      await page.getByText(response,{exact:true}).last().waitFor()
      assert.deepEqual(errors,[])
      console.log(key,result.steps,'browser steps, Node and browser saves, phone and desktop, offline input and reload passed')
      await page.close()
    }finally{server.close()}
  }
}finally{await browser.close()}
