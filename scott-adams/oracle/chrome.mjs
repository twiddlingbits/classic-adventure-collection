import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {play} from './play.mjs'
import {routes} from './routes.mjs'

const {outputFiles} = await build({
  absWorkingDir: import.meta.dirname, entryPoints:['play.mjs'],
  bundle:true, platform:'browser', format:'esm', write:false,
})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({serviceWorkers:'block'})
  const origin = 'https://relay.invalid'
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url === origin + '/') return route.fulfill({contentType:'text/html', body:'<!doctype html>'})
    if (url === origin + '/play.mjs') return route.fulfill({
      contentType:'text/javascript', body:Buffer.from(outputFiles[0].contents),
    })
    return route.abort()
  })
  await page.goto(origin + '/')
  const chrome = (name, checkpoints) => page.evaluate(async args =>
    (await import('/play.mjs')).play(...args), [name, checkpoints])

  for (const name of Object.keys(routes)) {
    const n = await play(name)
    const c = await chrome(name)
    assert.deepEqual(c.frames, n.frames)
    const views = n.frames.map(frame => frame.view)
    const fromNode = await chrome(name, n.saves)
    const fromChrome = await play(name, c.saves)
    for (const replay of [fromNode, fromChrome]) {
      assert.deepEqual(replay.restored, views)
      assert.deepEqual(replay.frames, n.frames)
    }
    console.log(name + ': ' + views.length + ' frames matched in both directions')
  }
} finally {
  await browser.close()
}
