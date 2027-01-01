import {chromium} from 'playwright-core'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const executablePath=process.env.CHROME_PATH??['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser=await chromium.launch({executablePath})
try{
  for(const day of ['11','31']){
    const page=await browser.newPage({offline:true,viewport:{width:390,height:780}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
    page.setDefaultTimeout(4500)
    const route=name=>readFileSync(new URL('../docs/colossal-cave/routes/march-'+name+'.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
    await page.goto(new URL('../.local/offline/march-'+day+'.html',import.meta.url).href)
    const last=async()=>page.locator('#log p').last().innerText()
    async function command(value){
      await page.fill('#line',value)
      await page.press('#line','Enter')
      assert.equal(await page.innerText('#status'),'')
    }
    assert.deepEqual(errors,[])
    assert.match(await last(),/INSTRUCTIONS/)
    await command('no')
    assert.match(await last(),/END OF A ROAD/)
    await page.click('#undo')
    assert.match(await last(),/INSTRUCTIONS/)
    await page.click('#redo')
    assert.match(await last(),/END OF A ROAD/)
    await page.reload()
    assert.match(await last(),/END OF A ROAD/)
    for(const value of route('reference').slice(1,51))await command(value)
    await page.reload()
    assert.match(await last(),/GAMES OVER/)
    assert.match(await page.innerText('#prompt'),/Enter/)
    await command('')
    assert.match(await last(),/SOUTH SIDE CHAMBER/)
    await page.click('#restart')
    await page.locator('#log').getByText(/INSTRUCTIONS/).waitFor()
    for(const value of route('8086'))await command(value)
    for(const item of ['WELL HOUSE','COINS','JEWELRY','NUGGET OF GOLD','DIAMONDS','BARS OF SILVER'])
      assert.ok((await last()).includes(item),item)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
    assert.deepEqual(errors,[])
    console.log('March '+day+' offline browser passed. Restored PAUSE and collected all five treasures.')
    await page.close()
  }
}finally{await browser.close()}
