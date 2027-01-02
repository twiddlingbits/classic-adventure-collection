import {engine} from './reference-session.mjs'
import {dat} from './relay.mjs'
import {routes} from './routes.mjs'

function create() {
  const entry = 'relay.dat'
  return engine.createSession({
    entry,
    listing: {id:'relay-hut', title:'Relay Hut', edition:'oracle', entry, engine:engine.id},
    read: async path => {
      if (path !== entry) throw Error('Unexpected path ' + path)
      return new TextEncoder().encode(dat)
    },
  })
}

// A foreign checkpoint list selects independent replays. Always start a
// different session at each prompt, including the terminal checkpoint.
export async function play(name, checkpoints) {
  const steps = routes[name]
  const frames = [], saves = [], restored = []
  let session = await create()
  try {
    let result = await session.start()
    for (let i = 0; i <= steps.length; i++) {
      frames.push({result, view:session.getPlayerView()})
      if (checkpoints) {
        session.close?.()
        session = await create()
        await session.restore(checkpoints[i])
        restored.push(session.getPlayerView())
      } else {
        saves.push(await session.snapshot())
      }
      if (i < steps.length) result = await session.submit({kind:'line', text:steps[i][0]})
    }
    return {frames, saves, restored}
  } finally {
    session.close?.()
  }
}
