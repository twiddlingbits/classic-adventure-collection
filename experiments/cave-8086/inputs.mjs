// Public upstream inputs for the Crowther and Crowther/Woods builds. Keep downloaded bytes out of Git.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

export const inputs={
  'cpu8086.mjs':{
    url:'https://raw.githubusercontent.com/daohainam/emulator-8086-js/e2a2a8d256da9da899f3023e8f36fc6edeaa95bb/src/CPU8086.js',
    sha256:'33bfef544b8d9e94ca1e4e8bb0b1ff8e031d7c3b4e74192ad1c9bfb9328d8b6f'
  },
  'adv_crowther.zip':{
    url:'https://www.ifarchive.org/if-archive/games/source/adv_crowther.zip',
    sha256:'6ade62ca647933e64916f5e296051d305a1b8b5c7a2cc9f378e44cf2c64727f8'
  },
  'adv350-pdp10.tar.gz':{
    url:'https://www.ifarchive.org/if-archive/games/source/adv350-pdp10.tar.gz',
    sha256:'2516489a5ae78627c3f51a2ed2aed91cde7bf831f5d02f769a3a80499ec73c19'
  },
  'watcom.exe':{
    url:'https://github.com/open-watcom/open-watcom-v2/releases/download/2026-12-05-Build/open-watcom-2_0-f77-win-x64.exe',
    sha256:'7e4ccee4e82fefba6ad551227e6d2308b34407f21bfe918d87507242a436776b'
  }
}

export function verifyInput(name,path){
  const digest=createHash('sha256').update(readFileSync(path)).digest('hex')
  if(digest!==inputs[name].sha256)throw Error('Unexpected SHA-256 for '+name+'. Check the source of '+path+' before trying again.')
}
