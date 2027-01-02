import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'

const root=join(import.meta.dirname,'../packages/colossal-cave-1977')
const json=path=>JSON.parse(readFileSync(path))
const pkg=json(join(root,'package.json'))
for(const [key,file] of Object.entries(pkg.uai.listings)){
  test(key+' transfers a checkpoint between the default and browser builds',async()=>{
    const dir=dirname(join(root,file)),listing=json(join(root,file))
    const source={listing,entry:listing.entry,async read(name){
      assert.ok([listing.entry,'text.dat','opening.json'].includes(name))
      return new Uint8Array(readFileSync(join(dir,name)))
    }}
    const spec=listing.engine
    const browserEntry=execFileSync(process.execPath,['--conditions=browser','--input-type=module','-e',
      'console.log(import.meta.resolve('+JSON.stringify(spec)+'))'],{cwd:import.meta.dirname,encoding:'utf8'}).trim()
    assert.equal(browserEntry,pathToFileURL(join(root,pkg.exports['.'+spec.slice(pkg.name.length)].browser)).href)
    const {engine}=await import(spec),{engine:browser}=await import(browserEntry)
    assert.equal(engine.id,spec)
    assert.equal(browser.id,spec)
    const a=await engine.createSession(source),b=await browser.createSession(source)
    const transfer=async(from,to)=>{
      const save=JSON.parse(JSON.stringify(await from.snapshot()))
      await to.restore(save)
      assert.deepEqual(to.getPlayerView(),from.getPlayerView())
    }
    assert.deepEqual(await a.start(),await b.start())
    await transfer(a,b)
    const input={kind:'line',text:'no'}
    assert.deepEqual(await a.submit(input),await b.submit(input))
    await transfer(b,a)
    const next={kind:'line',text:'look'}
    assert.deepEqual(await a.submit(next),await b.submit(next))
    await transfer(a,b)
  })
}
