// ScottFree text DAT dialect. Instructions are data, never JavaScript.
const CARRIED = 255, LIGHT = 9, DARK = 15, EMPTY = 16
const directions = ['North','South','East','West','Up','Down']
const short = {N:'NORTH',S:'SOUTH',E:'EAST',W:'WEST',U:'UP',D:'DOWN',I:'INVENTORY'}

export function initialState(game, seed) {
  return {
    turn:0, room:game.start, objects:game.items.map(item=>item.location),
    flags:Array(32).fill(false), counter:0, counters:Array(16).fill(0),
    savedRoom:0, savedRooms:Array(16).fill(0), lamp:game.lightTime,
    seed, ended:false, won:false, noun:''
  }
}

const hasLight = s => s.objects[LIGHT] === CARRIED || s.objects[LIGHT] === s.room
const dark = s => s.flags[DARK] && !hasLight(s)
const pack = s => s.objects.filter(position=>position===CARRIED).length

export function scene(game,s) {
  if (dark(s)) return {location:{name:'Darkness',description:''},exits:[],visibleObjects:[]}
  const {text,exits} = game.rooms[s.room]
  const description = text.startsWith('*') ? text.slice(1) : 'I am in '+text
  return {
    location:{id:String(s.room), name:'Location', description},
    exits:directions.flatMap((label,i)=>exits[i] ? [{label,command:label}] : []),
    visibleObjects:game.items.flatMap(({text},i)=>text && s.objects[i]===s.room ? [{id:String(i),name:text}] : [])
  }
}

function describe(game,s) {
  const {location,visibleObjects,exits}=scene(game,s)
  return [location.description || location.name,
    visibleObjects.length && 'I can see: '+visibleObjects.map(i=>i.name).join(', '),
    exits.length && 'Exits: '+exits.map(i=>i.label).join(', ')
  ].filter(Boolean).join('\n')
}

function word(game,table,text) {
  if (!text) return 0
  const key = text.toUpperCase().slice(0,game.wordLength)
  let primary = 0
  for (let i=0;i<table.length;i++) {
    const alias = table[i].startsWith('*')
    if (!alias) primary=i
    if (table[i].slice(alias?1:0).toUpperCase().slice(0,game.wordLength)===key) return primary
  }
  return -1
}

function condition(game,s,[test,x]) {
  const pos=s.objects[x], held=pos===CARRIED, here=pos===s.room
  switch(test) {
    case 0:return true
    case 1:return held
    case 2:return here
    case 3:return held || here
    case 4:return s.room===x
    case 5:return !here
    case 6:return !held
    case 7:return s.room!==x
    case 8:return s.flags[x]
    case 9:return !s.flags[x]
    case 10:return pack(s)>0
    case 11:return pack(s)===0
    case 12:return !here && !held
    case 13:return pos!==0
    case 14:return pos===0
    case 15:return s.counter<=x
    case 16:return s.counter>x
    case 17:return pos===game.items[x].location
    case 18:return pos!==game.items[x].location
    case 19:return s.counter===x
    default:throw Error('Unsupported condition '+test)
  }
}

// A fresh output buffer for each operation. A malformed rule table cannot
// accumulate an unbounded reply. Commit the new state only after success.
function output() {
  let text=''
  function append(chunk) {
    if (text.length+chunk.length>65536) throw Error('Adventure reply too large')
    text+=chunk
  }
  return {
    say(value) {
      if (value==='') return
      append((text && !text.endsWith('\n') ? ' ' : '')+value)
    },
    line(){append('\n')},
    parts(){return text.trim() ? [{type:'text',text:text.trim()}] : []}
  }
}

function execute(game,s,row,out) {
  const args=row.conditions.filter(([test])=>test===0).map(([,x])=>x)
  let next=0, more=false
  const arg=()=>args[next++]
  for (const code of row.codes) {
    if (s.ended) break
    if (code===0) continue
    if (code<=51 || code>=102) {
      out.say(game.messages[code<=51?code:code-50]);out.line()
      continue
    }
    switch(code) {
      case 52:{
        const i=arg()
        if (pack(s)>=game.maxCarry) out.say('I cannot carry more.')
        else s.objects[i]=CARRIED
        break
      }
      case 53:s.objects[arg()]=s.room;break
      case 54:s.room=arg();break
      case 55:case 59:s.objects[arg()]=0;break
      case 56:s.flags[DARK]=true;break
      case 57:s.flags[DARK]=false;break
      case 58:s.flags[arg()]=true;break
      case 60:s.flags[arg()]=false;break
      case 61:
        s.flags[DARK]=false
        s.room=game.rooms.length-1
        out.say('I have died.')
        break
      case 62:s.objects[arg()]=arg();break
      case 63:s.ended=true;break
      case 64:case 76:out.say(describe(game,s));break
      case 65:{
        const count = game.items.filter((item,i)=>item.text.startsWith('*') && s.objects[i]===game.treasureRoom).length
        const score=game.treasures ? Math.floor(count*100/game.treasures) : 0
        out.say('Treasures stored: '+count+'. Score: '+score+' out of 100.')
        if (game.treasures && count===game.treasures) s.won=s.ended=true
        break
      }
      case 66:{
        const names=game.items.filter((_,i)=>s.objects[i]===CARRIED).map(i=>i.text)
        out.say('I am carrying '+(names.join(', ') || 'nothing')+'.')
        break
      }
      case 67:s.flags[0]=true;break
      case 68:s.flags[0]=false;break
      case 69:s.lamp=game.lightTime;s.objects[LIGHT]=CARRIED;s.flags[EMPTY]=false;break
      case 70:out.line();break // preserve scrollback
      case 71:out.say('Use the player’s Save command to save this position.');break
      case 72:{
        const a=arg(),b=arg()
        ;[s.objects[a],s.objects[b]]=[s.objects[b],s.objects[a]]
        break
      }
      case 73:more=true;break
      case 74:s.objects[arg()]=CARRIED;break
      case 75:s.objects[arg()]=s.objects[arg()];break
      case 77:if (s.counter>=0) s.counter--;break
      case 78:out.say(s.counter);break
      case 79:s.counter=arg();break
      case 80:[s.savedRoom,s.room]=[s.room,s.savedRoom];break
      case 81:{
        const i=arg()
        ;[s.counters[i],s.counter]=[s.counter,s.counters[i]]
        break
      }
      case 82:s.counter+=arg();break
      case 83:s.counter=Math.max(-1,s.counter-arg());break
      case 84:out.say(s.noun);break
      case 85:out.say(s.noun);out.line();break
      case 86:out.line();break
      case 87:{
        const i=arg()
        ;[s.savedRooms[i],s.room]=[s.room,s.savedRooms[i]]
        break
      }
      case 88:break // host-independent replay does not sleep
      case 89:arg();break // text-only dialect
      default:throw Error('Unsupported instruction '+code)
    }
  }
  return more
}

// A session-local reproducible random stream. No external randomness on restore.
function chance(s,percent) {
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  return s.seed/4294967296 < percent/100
}

function runRows(game,s,out,verb,noun) {
  const automatic=verb===0
  let continuing=false, matched=false, ran=false
  for(const row of game.actions) {
    if (s.ended) break
    const extension=row.verb===0 && row.noun===0
    if (!extension) continuing=false
    if (extension) {
      if (!continuing) continue
    } else if (automatic) {
      if (row.verb!==0 || !chance(s,row.noun)) continue
    } else {
      if (ran) break
      if (row.verb!==verb || (row.noun!==0 && row.noun!==noun)) continue
    }
    matched=true
    if (!row.conditions.every(c=>condition(game,s,c))) continue
    const next=execute(game,s,row,out)
    continuing=continuing || next
    ran=true
  }
  return ran ? 'ok' : matched ? 'blocked' : 'unknown'
}

function move(game,s,out,noun) {
  const room=game.rooms[s.room].exits[noun-1]
  if (dark(s)) {
    out.say('Moving in the dark is dangerous.')
    if (!room) {
      out.say('I fell in the dark.')
      s.ended=true
      return 'ended'
    }
  }
  if (!room) {out.say('I cannot go that way.');return 'blocked'}
  s.room=room
  return 'ok'
}

function carry(game,s,out,verb,noun) {
  const take=verb===10
  if (s.noun.toUpperCase()==='ALL') {
    if (take && dark(s)) {out.say('It is too dark.');return 'blocked'}
    let moved=false
    for (const [i,item] of game.items.entries()) {
      if (!item.noun || item.noun.startsWith('*') || s.objects[i] !== (take?s.room:CARRIED)) continue
      // Bulk handling consults individual rules but still performs the transfer.
      runRows(game,s,out,verb,word(game,game.nouns,item.noun))
      if (s.ended) return 'ended'
      if (take && pack(s)>=game.maxCarry) {out.say('I cannot carry more.');break}
      s.objects[i]=take?CARRIED:s.room
      out.say(item.text+' — OK.');out.line()
      moved=true
    }
    if (!moved) out.say('Nothing moved.')
    return moved?'ok':'blocked'
  }
  if (!noun) {out.say('What?');return 'blocked'}
  if (take && pack(s)>=game.maxCarry) {out.say('I cannot carry more.');return 'blocked'}
  const index=game.items.findIndex((item,i)=>s.objects[i]===(take?s.room:CARRIED)
    && item.noun && noun>0 && word(game,game.nouns,item.noun)===noun)
  if (index<0) {out.say(take?'I do not see it here.':'I am not carrying it.');return 'blocked'}
  s.objects[index]=take?CARRIED:s.room
  out.say('OK.')
  return 'ok'
}

function tick(game,s,out) {
  if (s.objects[LIGHT] && s.lamp!==-1) {
    s.lamp--
    if (s.lamp<=0) {
      s.flags[EMPTY]=true
      if (hasLight(s)) out.say('My light has gone out.')
    } else if (s.lamp<25 && s.lamp%5===0 && hasLight(s)) out.say('My light is growing dim.')
  }
  runRows(game,s,out,0,0)
}

export function begin(game,s) {
  const out=output()
  runRows(game,s,out,0,0)
  return {parts:out.parts(),status:s.ended?'ended':'ok'}
}

export function command(game,s,line) {
  const [first='',second='']=line.trim().split(/\s+/,2)
  let v=first.toUpperCase()
  if (!second && Object.hasOwn(short,v)) v=short[v]
  const direction=word(game,game.nouns,v)
  const moving=direction>=1 && direction<=6
  const verb=moving?1:word(game,game.verbs,v)
  if (verb<=0) return {status:'unknown',parts:[{type:'text',text:'I do not know that verb.'}],turnsSpent:0,createsUndoPoint:false}
  const noun=moving?direction:word(game,game.nouns,second)
  s.noun=moving?v:second
  const out=output()
  let status
  if (verb===1 && noun<=0) {out.say('Which direction?');status='blocked'}
  else if (verb===1 && noun<=6) status=move(game,s,out,noun)
  else {
    status=runRows(game,s,out,verb,noun)
    if (status!=='ok') {
      if (verb===10 || verb===18) status=carry(game,s,out,verb,noun)
      else out.say(status==='blocked'?'I cannot do that yet.':'I cannot do that.')
    }
  }
  s.turn++
  if (!s.ended) tick(game,s,out)
  return {status:s.ended?'ended':status,parts:out.parts(),turnsSpent:1,createsUndoPoint:true}
}
