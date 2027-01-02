// Small original regression routes. Use the exact same assertions in Node and Chrome.
const command=(command,expect)=>({command,expect})
const control=(control,expect)=>({control,expect})
const room=location=>({location})
const says=textContains=>({textContains})
const start=(name,location,steps)=>({
  name,opening:{location,input:'line',promptContains:'>',score:0,turn:0},
  steps:[...steps,control('restart',{location,turn:0}),command('quit'),command('yes',{input:'none',screen:'end'}),
    control('undo',{input:'line'}),control('redo',{input:'none'}),control('restart',{location,turn:0})]
})
const lamp=[command('take lamp',says('Taken')),command('turn on lamp',says('now on'))]
export const walks={
  zork1:start('Enter the house','West of House',[
    command('open mailbox',says('leaflet')),control('save'),command('get leaflet',says('Taken')),
    command('read leaflet',says('WELCOME TO ZORK')),control('restore'),command('inventory',says('empty-handed')),
    command('north',room('North of House')),command('east',room('Behind House')),
    command('open window',says('open the window')),command('enter',{location:'Kitchen',score:10}),
    command('west',room('Living Room')),...lamp,command('move rug',says('trap door')),
    command('open trap door'),command('down',{location:'Cellar',score:35}),command('up',says('closed'))
  ]),
  zork2:start('Crossing the ravine','Inside the Barrow',[
    ...lamp,command('take sword'),command('save',says('Ok.')),command('south',room('Narrow Tunnel')),
    command('south',room('Foot Bridge')),control('save'),command('jump',says('You have died')),
    control('undo',room('Foot Bridge')),control('redo',says('You have died')),control('restore',room('Foot Bridge')),
    command('restore',room('Inside the Barrow')),command('inventory',says('sword'))
  ]),
  zork3:start('Find the cliff','Endless Stair',[
    ...lamp,command('south',room('Junction')),control('save'),command('east',room('Damp Passage')),
    control('restore',room('Junction')),command('west',room('Barren Area')),command('west',room('Cliff')),
    command('west',says("can't go")),control('undo',room('Cliff')),control('redo',room('Cliff'))
  ])
}
