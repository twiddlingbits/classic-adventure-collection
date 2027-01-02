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
export function fixture(actions=rows) {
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
