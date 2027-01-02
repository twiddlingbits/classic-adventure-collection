import {parseArgs} from 'node:util'
import {runTerminal} from 'universal-adventure-interface/terminal'
import {engine} from './engine.mjs'

const {values,positionals}=parseArgs({allowPositionals:true,options:{plain:{type:'boolean'},ansi:{type:'boolean'}}})
if(positionals.length>1||values.ansi&&values.plain)throw Error('Usage: node colossal-cave/cave-8086/play.mjs [31|350] [--plain|--ansi]')
const createSession=()=>engine.createSession(positionals[0])
await runTerminal(createSession(),{
  createSession,
  mode:values.plain?'plain':values.ansi?'ansi':'auto',
  titleCredit:positionals[0]==='350'?'Will Crowther and Don Woods':'Will Crowther'
})
