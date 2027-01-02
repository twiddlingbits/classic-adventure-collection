// 64-column Model I layout. 0x8c illuminates the middle pair of pixels.
// UAI draws the corresponding Unicode sextant on the character grid.
export const divider=String.fromCodePoint(0x1fb0b).repeat(64)
const prompt='  -------> Tell me what to do? '
const directions=['NORTH','SOUTH','EAST','WEST','UP','DOWN']
function wrap(text){
  const rows=[]
  for(let line of text.replace(/\r\n?/g,'\n').replace(/[^\n -~]/g,' ').split('\n')){
    while(line.length>64){
      let end=line.lastIndexOf(' ',64)
      if(end<=0)end=64
      rows.push(line.slice(0,end).trimEnd())
      line=line.slice(end).trimStart()
    }
    rows.push(line.trimEnd())
  }
  return rows
}

export function roomRows(game,shown){
  const [room,flags,...places]=shown
  if(flags&(1<<15) && places[9]!==255 && places[9]!==room)return ['It is too dark to see.']
  const {text,exits}=game.rooms[room]
  const where=text.startsWith('*')?text.slice(1):'I am in a '+text
  const names=game.items.flatMap(({text},i)=>places[i]===room && text ? [text+'.'] : [])
  const paths=directions.filter((_,i)=>exits[i])
  const rows=wrap(where+(names.length?'. Visible items:':''))
  // Keep each object together if it fits on a fresh line.
  if(names.length){
    rows.push('','')
    for(const item of names){
      const line=rows.at(-1)
      if(line && line.length+1+item.length<=62)rows[rows.length-1]+=' '+item
      else if(!line)rows.splice(-1,1,...wrap(item))
      else rows.push(...wrap(item))
    }
  }
  if(paths.length)rows.push('',...wrap('     Some obvious exits are: '+paths.join(' ')))
  return rows
}

export function scroll(previous,text,reply,ended,redrawn,top){
  const history=previous?.slice()??[]
  if(text!==undefined)history.push(...wrap(prompt+text.toUpperCase()))
  let message=reply.replace(/\n?\nTell me what to do \?\s*$/,'')
    .replace(/^I'm carrying:\n/gm,'\nI am carrying the following:\n')
    .replace(/^Nothing\.$/gm,'Nothing At All')
  if(message.trim()==="I can't go in that direction.")message="I can't go in THAT direction"
  if(redrawn && !ended && !message.startsWith("I can't go") && /^(?:GO +)?(?:N(?:ORTH)?|S(?:OUTH)?|E(?:AST)?|W(?:EST)?|U(?:P)?|D(?:OWN)?)$/i.test(text?.trim()??''))history.push('OK')
  if(message){
    const lines=wrap(message)
    for(const line of lines){
      history.push(line)
      if(line.length===64)history.push('')
    }
  }
  // A room refresh clears the first line beneath the divider. Scrolled
  // lines cannot return when the room panel gets shorter.
  return history.slice(-(height(top)-top.length-1-Number(!ended)-Number(redrawn)))
}

const height=top=>Math.max(16,top.length+5)
export function display({top,history,ended}){
  // A roomy upper window can grow for an unusually crowded scene.
  const count=height(top)
  const available=count-top.length-1-Number(!ended)
  const stream=history.slice(-available)
  while(stream.length<available)stream.unshift('')
  if(!ended)stream.push(prompt)
  const rows=[...top,divider,...stream].map(line=>line.padEnd(64))
  return {columns:64,rows,
    ...(!ended?{cursor:{row:count-1,column:prompt.length}}:{})}
}
