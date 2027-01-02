// Local browser preview. Only these static resources are served. No journey API.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {bundle} from './build.mjs'

const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Original Adventure Collection</title>
<link rel="stylesheet" href="/player.css"><main></main><script type="module" src="/player.mjs"></script></html>`
export async function preview({listing,bytes},port=4382){
  const assets=new Map([
    ['/',['text/html; charset=utf-8',html]],
    ['/listing.json',['application/json',JSON.stringify(listing)]],
    ['/story',['application/octet-stream',bytes]],
    ['/player.mjs',['text/javascript',bundle('browser.mjs')]],
    ['/player.css',['text/css','body{margin:0;background:#fbf8ef}main{max-width:980px;margin:auto}\n'+
      readFileSync(new URL(import.meta.resolve('universal-adventure-interface/web.css')),'utf8')]]
  ])
  const server=createServer((req,res)=>{
    const asset=assets.get(req.url)
    if(!asset||req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){
      res.writeHead(404).end()
      return
    }
    res.writeHead(200,{'Content-Type':asset[0],'Cache-Control':'no-store',
      'Cross-Origin-Resource-Policy':'same-origin',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"}).end(asset[1])
  })
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok))
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()}
}
