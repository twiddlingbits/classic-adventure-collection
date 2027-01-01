import {openGame} from 'universal-adventure-interface/node'
import {runTerminal} from 'universal-adventure-interface/terminal'
const day=process.argv[2]??'11'
const createSession=()=>openGame('colossal-cave-1977',{project:import.meta.dirname,game:'march-'+day})
await runTerminal(await createSession(),{createSession})
