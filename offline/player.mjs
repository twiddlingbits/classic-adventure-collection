import {engine} from 'colossal-cave-1977/engine'
import {createHostControls,formatReply} from 'universal-adventure-interface'

const {listing,data}=BUNDLE
const get=id=>document.getElementById(id)
const form=get('command'),line=get('line'),log=get('log'),status=get('status')
const source={
  entry:listing.entry,listing,
  async read(name){
    if(typeof name!=='string'||!/^[-.\w]+$/.test(name)||name==='..')throw Error('Invalid resource path')
    if(!Object.hasOwn(data,name))throw Object.assign(Error('No such resource'),{code:'ENOENT'})
    return Buffer.from(data[name],'base64')
  }
}
const createSession=()=>engine.createSession(source)
const storageKey=[listing.engine,listing.id,listing.edition].join('/')
function record(text,kind){
  if(!text)return
  const item=document.createElement('p')
  item.textContent=text
  item.className=kind
  log.append(item)
  log.scrollTop=log.scrollHeight
}
async function play(){
  const original=listing.edition==='march-31'
  const edition=original?'Original · March 31, 1977':listing.updated
  get('authors').textContent=original?'Will Crowther':'Will Crowther and Don Woods'
  document.title=listing.title+' · '+edition
  get('title').textContent=listing.title
  get('edition').textContent=edition
  const s=await createSession()
  if(s.gameId!==listing.id||s.requires.length)throw Error('Unsupported listing')
  const controls=createHostControls(s,{createSession})
  let busy=false
  async function perform(action){
    if(busy)return
    busy=true
    try{
      status.textContent=''
      const result=await action()
      const active=controls.session,view=active.getPlayerView()
      record(formatReply(result.parts),'story')
      get('undo').disabled=!controls.canUndo
      get('redo').disabled=!controls.canRedo
      get('prompt').textContent=view.input.kind==='none'?'Game over':view.input.prompt||'Your command'
      line.disabled=view.input.kind==='none'
      get('send').disabled=line.disabled
      try{sessionStorage.setItem(storageKey,JSON.stringify(await active.snapshot()))}
      catch{status.textContent='This browser cannot retain progress on reload.'}
    }catch(e){status.textContent=e.message}
    finally{busy=false;line.focus()}
  }
  for(const key of ['undo','redo','restart'])get(key).onclick=()=>perform(async()=>{
    const reply=await controls[key]()
    if(key==='restart')log.replaceChildren()
    else record(key==='undo'?'Move undone':'Move redone','move')
    return reply
  })
  form.onsubmit=e=>{
    e.preventDefault()
    perform(async()=>{
      const input=controls.session.getPlayerView().input
      const value=line.value
      const reply=await controls.submit(input.kind==='key'?{kind:'key',key:value||'Enter'}:{kind:'line',text:value})
      record('› '+(value||'Enter'),'move')
      line.value=''
      return reply
    })
  }
  let checkpoint
  try{checkpoint=sessionStorage.getItem(storageKey)}catch{}
  await perform(()=>checkpoint?s.restore(JSON.parse(checkpoint)):s.start())
}
play().catch(e=>{status.textContent=e.message})
