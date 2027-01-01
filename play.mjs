import {openGame} from 'universal-adventure-interface/node'
import {runTerminal} from 'universal-adventure-interface/terminal'
const day=process.argv[2]??'31'
if(!['31','350'].includes(day))throw Error('Choose 31 (Crowther) or 350 (Crowther and Woods)')
const createSession=()=>openGame('colossal-cave-1977',{project:import.meta.dirname,game:day==='350'?'woods-350':'march-31'})
await runTerminal(await createSession(),{createSession})
