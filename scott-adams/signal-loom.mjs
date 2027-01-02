import {parseGameFile} from './parser'
import {ScottAdamsVM} from './vm'
import {runWalkthrough} from 'universal-adventure-interface/walk'
const title='Signal Loom'
import {fixture} from './signal-data.mjs'
const vm=(actions)=>new ScottAdamsVM(parseGameFile(fixture(actions).buffer))
function session(){
 const machine=vm()
 let phase='ready',turn=0
 const result=lines=>({status:machine.isGameOver()?'ended':'ok',parts:[{type:'text',text:lines.join('\n')}]})
 return {gameId:'signal-loom',requires:[],presentation:'transcript',
  start(){phase='play';return result(machine.look())},
  submit(input){const out=machine.processCommand(input.text);turn++;return {...result(out),turnsSpent:1,createsUndoPoint:true}},
  getPlayerView(){const end=machine.isGameOver();return {title,screen:end?'end':phase,input:end?{kind:'none'}:{kind:'line',prompt:'? '},turn,location:{id:String(machine.getState().currentRoom),name:'Station',description:''}}},
  snapshot(){return {formatVersion:1,state:{machine:machine.getState(),turn,phase}}},
  restore(cp){phase=cp.state.phase;turn=cp.state.turn;machine.setState(cp.state.machine);return result(machine.look())}}
}
export async function test(cp){
 const walk=await runWalkthrough(session,{name:'Threading the signal',opening:{textContains:'Thread room.',input:'line'},steps:[
  {command:'N',expect:{location:'2',textContains:'Signal loft.'}},{control:'save',name:'loft'},
  {command:'S',expect:{location:'1'}},{control:'undo',expect:{location:'2'}},{control:'redo',expect:{location:'1'}},
  {control:'restart',expect:{turn:0}},{control:'restore',name:'loft',expect:{location:'2',turn:1}},
  {command:'QUIT',expect:{input:'none',status:'ended'}},{control:'undo',expect:{location:'2',input:'line'}},
  {command:'S',expect:{location:'1',textContains:'Thread room.'}}
 ]})
 const m=session();if(cp)m.restore(cp);else m.start()
 m.submit({kind:'line',text:cp?'S':'N'})
 const probes={}
 for (const s of ['TAP DIAL','CHECK DIAL','FIND DIAL','PULL DIAL','SHIFT DIAL','GO NORTH','GET COIL','N','READ DIAL','RAP DIAL','NOTE DIAL','END DIAL','RING DIAL']) {
   const x=vm(),reply=x.processCommand(s)
   const st=x.getState()
   probes[s]={reply:reply.slice(0,2).join(' '),room:st.currentRoom,inventory:st.itemLocations.filter(i=>i===-1).length,end:st.gameOver}
 }
 const a=vm([[100,[],1],[9*150+7,[],2]])
 const automatic=[a.look(),a.processCommand('READ DIAL')].flat().includes('Amber pulse.')
 const empty=vm([[0,[],1],[9*150+7,[],2]]).processCommand('READ DIAL').slice(0,2)
 const bad=new TextEncoder().encode('0 0 0 0 1 1 1 0 3 3 0 1')
 let malformed
 try {parseGameFile(bad.buffer); malformed='accepted'}catch(e){malformed=e.message}
 return {steps:walk.steps,checkpoint:m.snapshot(),probes,automatic,empty,malformed}
}
