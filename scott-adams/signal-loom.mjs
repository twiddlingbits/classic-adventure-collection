import {parseGameFile} from './parser'
import {ScottAdamsVM} from './vm'
import {runWalkthrough} from 'universal-adventure-interface/walk'
const title='Signal Loom'
const verbs=['AUT','GO','TAP','*RAP','CHECK','FIND','PULL','SHIFT','NOTE','READ','GET','SEND','END','RING','SPIN','TRIM','JOIN','SHOW','DROP']
const nouns=['ANY','NORTH','SOUTH','EAST','WEST','UP','DOWN','DIAL','COIL']
const rows=[
 [2*150+7,[],1*150+2],
 [4*150+7,[21],1],
 [5*150+7,[22],2],
 [6*150+7,[20],52],
 [7*150+7,[2*20],54],
 [8*150,[],2],
 [9*150+7,[],1],
 [12*150+7,[],63],
 [13*150+7,[],63*150]
]
function fixture(actions=rows) {
 const q=JSON.stringify
 const raw=[
 [0,1,actions.length-1,verbs.length-1,2,4,1,0,4,25,2,2].join(' '),
 ...actions.map(([v,c,x])=>[v,...Array.from({length:5},(_,i)=>c[i]??0),x,0].join(' ')),
 ...verbs.map((v,i)=>q(v)+' '+q(nouns[i]??'')),
 '0 0 0 0 0 0 ""','2 0 0 0 0 0 "*Thread room."','0 1 0 0 0 0 "*Signal loft."',
 '"" "Amber pulse." "Blue pulse."',
 '"Copper coil/COIL/" 1','"Brass dial/DIAL/" 1',
 ...actions.map(()=> '""'),'1 101 0'
 ].join('\n')
 return new TextEncoder().encode(raw)
}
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
