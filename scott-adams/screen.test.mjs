import assert from 'node:assert/strict'
import test from 'node:test'
import {display,divider,roomRows,scroll} from './wasm/screen.mjs'
import {parseDat} from './dat.mjs'
import {fixture} from './signal-data.mjs'

test('a Model I display holds the room above a scrolling lower window',()=>{
  const game=parseDat(fixture())
  const top=roomRows(game,[1,0,1,1])
  assert.equal(top.length,5)
  assert.equal(top[2],'Copper coil. Brass dial.')
  assert.ok(top[4].endsWith(' NORTH'))
  let history=[]
  for(let i=0;i<30;i++)history=scroll(history,'tap dial','pulse '+i,false,false,top)
  const grid=display({top,history,ended:false})
  assert.equal(grid.columns,64)
  assert.equal(grid.rows.length,16)
  for(const row of grid.rows)assert.equal(Array.from(row).length,64)
  assert.deepEqual(grid.rows.slice(0,5).map(row=>row.trimEnd()),top)
  assert.equal(grid.rows[5],divider)
  assert.ok(!grid.rows.join('').includes('pulse 0'))
  assert.equal(grid.rows[14].trim(),'pulse 29')
  assert.deepEqual(grid.cursor,{row:15,column:31})
  assert.equal(display({top,history,ended:true}).cursor,undefined)
})

test('a dark room hides clues, a crowded room leaves space for the prompt',()=>{
  const game=parseDat(fixture())
  const dark=roomRows(game,[1,1<<15,1,1])
  assert.equal(dark.length,1)
  assert.ok(!dark[0].includes('Copper'))
  const crowded=roomRows({...game,items:Array(14).fill({text:'Tightly packed crates of copper wire'})},[1,0,...Array(14).fill(1)])
  const {rows,cursor}=display({top:crowded,history:[],ended:false})
  assert.ok(rows.length>16)
  assert.equal(cursor.row,rows.length-1)
  assert.equal(rows[crowded.length],divider)
})
