import {openGame} from 'universal-adventure-interface/node'
import {runTerminal} from 'universal-adventure-interface/terminal'
import {parseArgs} from 'node:util'

const {values,positionals}=parseArgs({allowPositionals:true,options:{ansi:{type:'boolean'},web:{type:'boolean'}}})
const [game='31']=positionals
if(positionals.length>1||values.web&&values.ansi)throw Error('Choose one game and one host')
let createSession
if(['31','350'].includes(game)){
  createSession=()=>openGame('colossal-cave-1977',{project:import.meta.dirname,game:game==='350'?'woods-350':'march-31'})
  if(values.web)throw Error('Use npm run offline for the browser editions of Cave')
}else{
  const {localStory,gameSource}=await import('./infocom/library.mjs')
  const story=localStory(game)
  const {engine}=await import('./infocom/engine.mjs')
  createSession=()=>engine.createSession(gameSource(story))
  if(values.web){
    await createSession()
    const {preview}=await import('./infocom/preview.mjs')
    const {url}=await preview(story)
    console.log('Open',url,'in your browser. Press Ctrl+C to stop.')
  }
}
if(!values.web)await runTerminal(await createSession(),{createSession,...(values.ansi?{mode:'ansi'}:{})})
