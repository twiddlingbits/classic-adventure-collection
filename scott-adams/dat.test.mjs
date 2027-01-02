import assert from 'node:assert/strict'
import test from 'node:test'
import {parseDat} from './dat.mjs'

const bytes = text => new TextEncoder().encode(text)
const pair = (left, right) => left * 150 + right
const header = [0, 2, 2, 3, 2, 4, 1, 1, 3, -1, 2, 2]
const dictionary = '"AUT" "ANY" "GO" "NORTH" "RUB" "GLASS" "*BUFF" "*PANE"'
const prose = '"" "  A glow!\r\n" "It reads ""été""."'

// Original diagnostic database. Action 0 uses both item 0 and room 2.
function sample({fields = header, rule = [302, 22, 0, 24, 40, 0, pair(1, 2), pair(62, 63)], messages = prose} = {}) {
  return [
    fields.join(' '), rule.join(' '), '100 0 0 0 0 0 73 0', '0 0 0 0 0 0 0 0', dictionary,
    '0 0 0 0 0 0 ""', '2 0 0 0 0 0 "*Glasshouse"', '0 1 0 0 0 0 "cellar"',
    messages, '"*Lens*/GLASS/" -1', '"Dust" 0', '"Flint/FLI" 255',
    '"polish" "" "follow-up"', '1 42 0'
  ].join('\n')
}
const parse = options => parseDat(bytes(sample(options)))

test('preserves table indices, aliases, display text, operands and instruction order', () => {
  const data = bytes('XX' + sample().replace('0 2', '0\t2') + '\r\nXX')
  const db = parseDat(data.subarray(2, -2))
  assert.deepEqual(db, {
    maxCarry: 4, start: 1, treasures: 1, wordLength: 3, lightTime: -1, treasureRoom: 2,
    actions: [
      {verb: 2, noun: 2, conditions: [[2, 1], [0, 0], [4, 1], [0, 2], [0, 0]], codes: [1, 2, 62, 63]},
      {verb: 0, noun: 100, conditions: Array(5).fill([0, 0]), codes: [0, 73, 0, 0]},
      {verb: 0, noun: 0, conditions: Array(5).fill([0, 0]), codes: [0, 0, 0, 0]}
    ],
    verbs: ['AUT', 'GO', 'RUB', '*BUFF'], nouns: ['ANY', 'NORTH', 'GLASS', '*PANE'],
    rooms: [
      {text: '', exits: [0, 0, 0, 0, 0, 0]},
      {text: '*Glasshouse', exits: [2, 0, 0, 0, 0, 0]},
      {text: 'cellar', exits: [0, 1, 0, 0, 0, 0]}
    ],
    messages: ['', '  A glow!\r\n', 'It reads "été".'],
    items: [
      {text: '*Lens*', noun: 'GLASS', location: 255},
      {text: 'Dust', noun: '', location: 0},
      {text: 'Flint', noun: 'FLI', location: 255}
    ]
  })
})

test('decodes backticks and suppresses automatic GET/DROP for both sentinel suffixes', () => {
  const input = sample().replace('A glow!', '\x60Glow\x60').replace('Dust', 'Dust/*').replace('Flint/FLI', 'Flint//')
  const db = parseDat(bytes(input))
  assert.equal(db.messages[1], '  "Glow"\r\n')
  assert.deepEqual(db.items[1], {text: 'Dust', noun: '', location: 0})
  assert.deepEqual(db.items[2], {text: 'Flint', noun: '', location: 255})
})

test('checks both message ranges and preserves the maximum packed code', () => {
  const rule = [0, 0, 0, 0, 0, 0, pair(51, 102), pair(149, 149)]
  const expanded = n => ({rule, fields: header.with(10, n), messages: Array(n + 1).fill('""').join(' ')})
  assert.deepEqual(parse(expanded(99)).actions[0].codes, [51, 102, 149, 149])
  assert.throws(() => parse(expanded(98)), /message reference/)
})

test('rejects every truncated prefix, including partial comments and footer', () => {
  const data = bytes(sample())
  for (let i = 0; i < data.length; i++) {
    assert.throws(() => parseDat(data.subarray(0, i)), /Invalid ScottFree DAT/, 'offset ' + i)
  }
})

test('rejects invalid input, oversized data, malformed fields and extra records', () => {
  for (const input of [null, 'data', new ArrayBuffer(3), new Uint8Array([0xff]), new Uint8Array(1024 * 1024 + 1)]) {
    assert.throws(() => parseDat(input), /Invalid ScottFree DAT/)
  }
  for (const bad of ['1.5', '2x', '1e1', '0x2', '--1', '-', '9'.repeat(500)]) {
    assert.throws(() => parse({fields: header.with(0, bad)}), /Invalid ScottFree DAT/)
  }
  for (const bad of ['a'.repeat(4097), '\0', '\x1b', '""x"']) {
    assert.throws(() => parseDat(bytes(sample().replace('Dust', bad))), /Invalid ScottFree DAT/)
  }
  assert.throws(() => parseDat(bytes(sample() + ' 0')), /after footer/)
})

test('enforces header bounds, exits and initial locations', () => {
  for (const [field, value] of [[1, -1], [1, 256], [2, 4096], [3, 256], [4, 255],
    [5, -1], [6, 0], [6, 3], [7, 4], [8, 0], [8, 33], [9, -2], [10, 256], [11, 3]]) {
    assert.throws(() => parse({fields: header.with(field, value)}), /out of range/)
  }
  assert.throws(() => parseDat(bytes(sample().replace('0 1 0 0 0 0 "cellar"', '0 3 0 0 0 0 "cellar"'))), /exit/)
  assert.throws(() => parseDat(bytes(sample().replace('"Dust" 0', '"Dust" 3'))), /item location/)
})

test('checks references even in unused conditions and high-order opcodes', () => {
  for (const [field, value, expected] of [
    [0, 101, /frequency/], [0, 600, /vocabulary/], [0, 304, /vocabulary/],
    [1, 61, /item/], [1, 64, /room/], [1, 648, /flag/], [1, 77, /item/],
    [6, 22500, /instruction pair/], [6, -1, /instruction pair/],
    [6, pair(90, 0), /unused/], [6, 101, /unused/], [6, pair(3, 0), /message/],
    [6, 69, /item/], [7, 102, /message/]
  ]) {
    const rule = Array(8).fill(0).with(field, value)
    assert.throws(() => parse({rule}), expected)
  }
})

test('checks operand type, count and ordering across all four opcodes', () => {
  for (const [value, code, expected] of [[3, 52, /item/], [3, 54, /room/], [32, 60, /flag/],
    [16, 81, /counter/], [16, 87, /slot/]]) {
    assert.throws(() => parse({rule: [0, 20 * value, 0, 0, 0, 0, 0, code]}), expected)
  }
  assert.throws(() => parse({rule: [0, 0, 60, 0, 0, 0, 62, 0]}), /room/)
  assert.throws(() => parse({rule: [0, 1, 1, 1, 1, 1, 52, 0]}), /missing operand/)
  assert.throws(() => parse({rule: [0, 0, 0, 0, 0, 0, pair(72, 75), pair(52, 54)]}), /missing operand/)
  assert.doesNotThrow(() => parse({rule: [0, 620, 300, 300, 999, 0, pair(58, 81), pair(87, 52)]}))
})
