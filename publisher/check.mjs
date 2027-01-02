// Run only on the freshly assembled stage, after the ScottFree engine pin is checked.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function verifySessions(root){
  const read=path=>readFileSync(join(root,path))
  const pkg=JSON.parse(read('package.json'))
  const checkpoint=async session=>JSON.parse(JSON.stringify(await session.snapshot()))
  for(const [selector,path] of Object.entries(pkg.uai.listings)){
    const listing=JSON.parse(read(path))
    const key='.'+listing.engine.slice(pkg.name.length)
    const source={listing,entry:listing.entry,read:name=>read(join(dirname(path),name))}
    async function open(condition){
      const {engine}=await import(pathToFileURL(join(root,pkg.exports[key][condition])))
      assert.equal(engine.apiVersion,1)
      assert.equal(engine.id,listing.engine)
      assert.equal(engine.version,pkg.version)
      const session=await engine.createSession(source)
      assert.equal(session.gameId,listing.id,selector)
      assert.deepEqual(session.requires,listing.requires??[])
      return session
    }
    const node=await open('default')
    const browser=await open('browser')
    assert.deepEqual(await node.start(),await browser.start(),selector)
    await browser.restore(await checkpoint(node))
    assert.deepEqual(browser.getPlayerView(),node.getPlayerView(),selector)
    const command={kind:'line',text:key==='./cave'?'no':'I'}
    assert.deepEqual(await browser.submit(command),await node.submit(command),selector)
    await node.restore(await checkpoint(browser))
    assert.deepEqual(node.getPlayerView(),browser.getPlayerView(),selector)
  }
  console.log('Verified default and browser sessions for',Object.keys(pkg.uai.listings).length,'editions')
}
