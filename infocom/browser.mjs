import {mountPlayer,indexedDBPlayer} from 'universal-adventure-interface/web'
import {engine} from './engine.mjs'

const [listing,buffer]=await Promise.all([
  fetch('/listing.json').then(r=>r.json()),
  fetch('/story').then(r=>r.arrayBuffer())
])
document.title=listing.title
const source={listing,entry:listing.entry,async read(path){
  if(path!==listing.entry)throw Object.assign(Error('No such file'),{code:'ENOENT'})
  return new Uint8Array(buffer)
}}
const key=['infocom',listing.id,listing.edition].join('/')
const connection=indexedDBPlayer(()=>engine.createSession(source),{key,title:listing.title,historyLimit:10})
await mountPlayer(document.querySelector('main'),{autoStart:true,connection})
