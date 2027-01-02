// Text DAT field order, packing and operands:
// https://github.com/MikeTaylor/scottkit/blob/master/docs/notes/Definition.txt
// ScottFree flag, counter and saved-room capacities:
// https://www.miketaylor.org.uk/tech/advent/sac/Manual.html
// Doubled quotes and item noun suffixes:
// https://github.com/mseelye/scottfree-commodore64/blob/master/games/BDAT-README.md
// Backtick escape and non-automatic item suffixes:
// https://andwj.gitlab.io/ti99_specs/ti99_specs.pdf#page=8
// https://intfiction.org/t/adams-auto-get-drop-in-scottfree-source/45873

function invalid(reason) {
  throw new Error('Invalid ScottFree DAT: ' + reason)
}

function reader(bytes) {
  if (!(bytes instanceof Uint8Array)) invalid('expected a Uint8Array')
  if (bytes.byteLength > 1024 * 1024) invalid('file exceeds 1 MiB')
  let source
  try {
    source = new TextDecoder('utf-8', {fatal: true}).decode(bytes)
  } catch {
    invalid('invalid UTF-8')
  }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(source)) invalid('unexpected control character')

  // Scan in order. A quoted field can contain line breaks and doubled quotes.
  let pos = 0
  function skip() {
    while (pos < source.length && /[ \t\r\n]/.test(source[pos])) pos++
  }
  function boundary(label) {
    if (pos < source.length && !/[ \t\r\n]/.test(source[pos])) invalid('missing separator after ' + label)
  }
  function number(label, min = 0, max = 65535) {
    skip()
    const start = pos
    if (source[pos] === '-') pos++
    const digits = pos
    while (source.charCodeAt(pos) >= 48 && source.charCodeAt(pos) <= 57) pos++
    if (pos === digits) invalid('expected integer for ' + label)
    boundary(label)
    const value = Number(source.slice(start, pos))
    if (value < min || value > max) invalid(label + ' out of range')
    return value
  }
  function quoted(label) {
    skip()
    if (source[pos++] !== '"') invalid('expected quoted ' + label)
    const start = pos
    for (;;) {
      const end = source.indexOf('"', pos)
      if (end < 0) invalid('unterminated ' + label)
      if (end - start > 4096) invalid(label + ' exceeds 4096 characters')
      pos = end + 1
      if (source[pos] !== '"') {
        boundary(label)
        return source.slice(start, end).replace(/""|\x60/g, '"')
      }
      pos++
    }
  }
  function finish() {
    skip()
    if (pos !== source.length) invalid('unexpected data after footer')
  }
  return {number, quoted, finish}
}

// Condition 0 contributes an operand, including when the operand is item 0.
// Validate references now, even for rules that may never be reached in play.
const tests = {
  1: 'item', 2: 'item', 3: 'item', 4: 'room', 5: 'item', 6: 'item', 7: 'room',
  8: 'flag', 9: 'flag', 12: 'item', 13: 'item', 14: 'item', 17: 'item', 18: 'item'
}
const operands = {
  52: ['item'], 53: ['item'], 54: ['room'], 55: ['item'], 58: ['flag'], 59: ['item'],
  60: ['flag'], 62: ['item', 'room'], 72: ['item', 'item'], 74: ['item'], 75: ['item', 'item'],
  79: ['value'], 81: ['counter'], 82: ['value'], 83: ['value'], 87: ['slot'], 89: ['value']
}

function readAction(number, limits, index) {
  const label = 'action ' + index
  const vocab = number(label + ' vocabulary')
  const verb = Math.floor(vocab / 150)
  const noun = vocab % 150
  if (verb > limits.word || noun > (verb === 0 ? 100 : limits.word)) invalid(label + ' invalid vocabulary or frequency')

  const args = []
  const check = (kind, value) => {
    if (value > limits[kind]) invalid(label + ' invalid ' + kind + ' reference')
  }
  const conditions = Array.from({length: 5}, () => {
    const packed = number(label + ' condition')
    const code = packed % 20
    const arg = Math.floor(packed / 20)
    if (code === 0) args.push(arg)
    else if (tests[code]) check(tests[code], arg)
    return [code, arg]
  })
  const codes = []
  for (let i = 0; i < 2; i++) {
    const pair = number(label + ' instruction pair', 0, 150 * 150 - 1)
    codes.push(Math.floor(pair / 150), pair % 150)
  }
  let next = 0
  for (const code of codes) {
    if (code >= 90 && code <= 101) invalid(label + ' unused opcode ' + code)
    if (code >= 1 && code <= 51) check('message', code)
    if (code >= 102) check('message', code - 50)
    if (code === 69) check('item', 9)
    for (const kind of operands[code] ?? []) {
      if (next === args.length) invalid(label + ' missing operand for opcode ' + code)
      check(kind, args[next++])
    }
  }
  return {verb, noun, conditions, codes}
}

/** Read a complete text DAT database. Header table sizes are inclusive last indices. */
export function parseDat(bytes,{offstage}={}) {
  const {number, quoted, finish} = reader(bytes)
  number('header marker', -32768)
  const item = number('last item', 0, 255)
  const action = number('last action', 0, 4095)
  const word = number('last word', 0, 255)
  const room = number('last room', 1, 254)
  const maxCarry = number('carry limit', 0, 255)
  const start = number('starting room', 1, room)
  const treasures = number('treasures', 0, item + 1)
  const wordLength = number('word length', 1, 32)
  const lightTime = number('light time', -1)
  const message = number('last message', 0, 255)
  const treasureRoom = number('treasure room', 0, room)
  const limits = {item, word, room, message, flag: 31, counter: 15, slot: 15, value: 65535}
  const actions = Array.from({length: action + 1}, (_, i) => readAction(number, limits, i))
  const verbs = []
  const nouns = []
  for (let i = 0; i <= word; i++) {
    verbs.push(quoted('verb'))
    nouns.push(quoted('noun'))
  }
  const rooms = Array.from({length: room + 1}, () => {
    const exits = Array.from({length: 6}, () => number('exit', 0, room))
    return {text: quoted('room'), exits}
  })
  const messages = Array.from({length: message + 1}, () => quoted('message'))
  const items = Array.from({length: item + 1}, () => {
    const name = quoted('item')
    const location = number('item location', -1, 255)
    if (location !== 255 && location > room && location !== offstage) invalid('invalid item location')
    const suffix = /\/([^/]*)\/?$/.exec(name)
    const text = suffix ? name.slice(0, suffix.index) : name
    const noun = suffix && suffix[1] !== '*' ? suffix[1] : ''
    return {text, noun, location: location === -1 ? 255 : location}
  })
  for (let i = 0; i <= action; i++) quoted('action comment')
  number('version', -32768)
  number('adventure number', -32768)
  number('footer marker', -32768)
  finish()
  return {maxCarry, start, treasures, wordLength, lightTime, treasureRoom, actions, verbs, nouns, rooms, messages, items}
}
