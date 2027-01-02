// Local compatibility test only. No download, game files or archive in this repository.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {createEngine} from '../engine.mjs'

export function reviewedSources(directory){
  const names=Array.from({length:13},(_,i)=>'adv'+String(i+1).padStart(2,'0'))
  names.push('adv14a','adv14b','quest1','quest2','sampler1')
  const h=createHash('sha256')
  function read(name){
    const bytes=readFileSync(join(directory,name))
    h.update(name+':'+bytes.length+':')
    h.update(bytes)
    return bytes
  }
  const listing=read('0readme.txt').toString('latin1').split(/\r?\n/)
  const databases=names.map(id=>read(id+'.dat'))
  if(h.digest('hex')!=='3f0e8327839bcc87e8ae666cabec182c14a82d54a211f3defecaf8c3c81a2234')
    throw Error('Expected the unmodified 1997 collection 2.2 text DAT files and README')
  return names.map((id,index)=>{
    const entry=id+'.dat'
    const row=listing.find(l=>l.trimStart().toLowerCase().startsWith(entry+' '))
    const [name,version]=row.trim().slice(entry.length).trim().split(/\s{2,}/)
    const title=name.replace(/ \(a\.k\.a\..*| \(orig\..*/,'')
    const source={entry,listing:{id,title,edition:'shareware'},async read(path){
      if(path!==entry)throw Object.assign(Error('No such resource'),{code:'ENOENT'})
      return databases[index]
    }}
    return {id,title,source,version}
  })
}

export function library(module,directory){
  const engine=createEngine(module)
  return reviewedSources(directory).map(({id,title,source,version})=>{
    return {id,title,engineName:'ScottFree 1.14',category:'Original Adventures',
      description:version??'',autoStart:true,createSession:()=>engine.createSession(source)}
  })
}
