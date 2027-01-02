import {chromium} from 'playwright-core'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const executablePath=process.env.CHROME_PATH??['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser=await chromium.launch({executablePath})
try{
  for(const edition of ['march-31','woods-350']){
    const page=await browser.newPage({offline:true,viewport:{width:390,height:780}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
    page.setDefaultTimeout(12000)
    const route=name=>readFileSync(new URL('../../research/colossal-cave/routes/'+name+'.txt',import.meta.url),'utf8').trim().split(/\r?\n/)
    await page.goto(new URL('../../.local/offline/'+edition+'.html',import.meta.url).href)
    const original=edition==='march-31'
    assert.equal(await page.textContent('#authors'),original?'Will Crowther':'Will Crowther and Don Woods')
    assert.equal(await page.textContent('#edition'),original?'Original · March 31, 1977':'1977')
    assert.equal((await page.title()).includes('350 points'),!original)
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
    if(original){
      for(const value of route('march-reference').slice(1,51))await command(value)
      await page.reload()
      assert.match(await last(),/GAMES OVER/)
      assert.match(await page.innerText('#prompt'),/Enter/)
      await command('')
      assert.match(await last(),/SOUTH SIDE CHAMBER/)
      await page.click('#restart')
      await page.locator('#log').getByText(/INSTRUCTIONS/).waitFor()
      for(const value of route('march-8086'))await command(value)
      for(const item of ['WELL HOUSE','COINS','JEWELRY','NUGGET OF GOLD','DIAMONDS','BARS OF SILVER'])
        assert.ok((await last()).includes(item),item)
    }else{
      const steps=route('woods-350')
      assert.equal(steps[0],'NO')
      for(const value of steps.slice(1))await command(value)
      assert.match(await last(),/ADVENTURER GRANDMASTER!/)
      assert.match(await last(),/YOU SCORED\s+350 OUT OF A POSSIBLE\s+350, USING\s+344 TURNS/)
      assert.ok(await page.isDisabled('#line'))
      await page.click('#undo')
      assert.ok(await page.isEnabled('#line'))
      await page.click('#redo')
      assert.match(await last(),/ADVENTURER GRANDMASTER!/)
      await page.reload()
      assert.match(await last(),/ADVENTURER GRANDMASTER!/)
      assert.ok(await page.isDisabled('#line'))
      await page.click('#restart')
      await page.locator('#log').getByText(/INSTRUCTIONS/).waitFor()
      assert.ok(await page.isEnabled('#line'))
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
    assert.deepEqual(errors,[])
    console.log(edition+' offline browser passed.',original?'Restored PAUSE and collected all five treasures.':'Scored 350/350 and restored the ending.')
    await page.close()
  }
}finally{await browser.close()}
