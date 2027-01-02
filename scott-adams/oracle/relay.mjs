// Relay Hut. All words, rooms, objects and rules are diagnostic data.
// Each bracketed message identifies one specific outcome in the transcript.
const verbs = [
  'AUT', 'GO', 'TAP', '*RAP', 'SCAN', 'FOLD', 'RESET', 'JUMP', 'LOCATE',
  'COUNT', 'GET', '*TAKE', 'INVENTORY', 'LINK', 'HOLD', 'END', 'SCORE',
  'SHADE', 'DROP', '*LEAVE', 'FALL', 'SEND', 'STOP', 'TEST', 'DRAIN',
  'ARM', 'LOCK', 'LIGHT', 'SHUT',
]
const nouns = [
  'ANY', 'NORTH', 'SOUTH', 'EAST', 'WEST', 'UP', 'DOWN',
  'DIAL', '*KNOB', 'COIL', '*WIRE', 'GEM', 'BOLT',
]
const messages = [
  '', 'tick', 'a', 'b', 'c', 'd', 'wrong', 'near', 'held', 'far',
  'hut', 'loft', 'pit', 'link', 'tail', 'ready', 'closing', 'flag', 'boot',
  'next', 'timed',
  ...Array.from({length:19}, (_, i) => 'c' + (i + 1)),
]
messages.push('gate', 'take', 'drop', 'locked', 'spent')
messages[52] = 'high'

function row(verb, noun, conditions, ...ops) {
  const pair = i => (ops[i] ?? 0) * 150 + (ops[i + 1] ?? 0)
  const tests = Array.from({length:5}, (_, i) => conditions[i] ?? 0)
  return [verb * 150 + noun, ...tests, pair(0), pair(2)].join(' ')
}

// SCAN compares item 1 with the current room, its initial state and inventory,
// checks room 1 and flag 1, and compares the counter with 1.
const rows = [
  row(0, 100, [49, 40], 18, 58),       // Once, while flag 2 is clear.
  row(0, 100, [68, 60], 20, 60),       // Observe and clear flag 3.
  row(0, 100, [], 1),                   // Before each prompt.
  row(0, 0, [], 6),                     // Orphan, must never fire.
  row(1, 1, [], 6),                     // Movement precedes author rules.
  row(1, 0, [], 40),                    // Known non-direction nouns only.
  row(2, 7, [44], 15),                  // In the loft, first match wins.
  row(2, 7, [], 2, 3, 4, 5),           // Four messages in two packed words.
  row(2, 7, [], 6),
  row(4, 0, [], 73),
  ...Array.from({length:19}, (_, i) => row(0, 0, [21 + i], 21 + i)),
  row(5, 0, [22, 20, 24, 20, 20], 52, 58, 79, 17), // take, set, assign
  row(6, 0, [20, 20, 40], 55, 60, 79),             // destroy, clear, assign
  row(7, 0, [40], 54),
  row(8, 0, [24], 10),
  row(8, 0, [44], 11),
  row(8, 0, [64], 12),
  row(9, 0, [], 78),
  row(10, 0, [108], 43),              // When locked, prevent GET ALL.
  row(10, 9, [88], 41),               // When armed, mark item-specific calls.
  row(18, 9, [88], 42),
  row(12, 0, [], 66),
  row(13, 0, [60], 58, 13, 73),
  row(0, 0, [68], 19),
  row(0, 0, [69], 6),                   // Skip this continuation.
  row(0, 0, [], 14),                    // Still run this one.
  row(13, 0, [], 6),
  row(14, 9, [21], 8),
  row(14, 9, [22], 7),
  row(14, 9, [32], 9),
  row(15, 0, [], 16, 63, 6, 6),
  row(16, 0, [], 65),
  row(17, 0, [], 56),
  row(20, 0, [], 61),
  row(21, 0, [], 102),                 // message 52
  row(22, 0, [], 63, 6),
  row(23, 7, [21], 8),                 // no fallback on failed condition
  row(24, 0, [20, 40], 62),            // move item 1 to room 2
  row(25, 0, [80], 58),
  row(26, 0, [100], 58),
  row(27, 0, [], 69),                   // Refill the lamp.
  row(28, 0, [120], 58),               // Request closure on the automatic pass.
  row(0, 100, [328], 44),              // Flag 16, light spent.
  row(0, 100, [128], 16, 63, 6),
]
const rooms = [
  '0 0 0 0 0 0 ""',
  '2 0 0 0 0 0 "*Relay hut."',
  '0 1 0 0 0 0 "*Signal loft."',
  '0 0 0 0 0 0 "*Catch pit."',
]
const items = [
  // Skipping the fixed item must leave both inventory slots for the loose pair.
  '"Fixed bolt/*BOLT/" 1', '"Bronze coil/COIL/" 1', '"*Amber gem/GEM/" 1',
  '"Panel" 1',
  ...Array(5).fill('"" 0'),
  '"Lamp" 0',                          // Reserve the interpreter lamp slot.
]
export const dat = [
  [0, items.length - 1, rows.length - 1, verbs.length - 1, rooms.length - 1,
    2, 1, 1, 4, 2, messages.length - 1, 2].join(' '),
  ...rows,
  ...verbs.map((v, i) => '"' + v + '" "' + (nouns[i] ?? ('X' + i)) + '"'),
  ...rooms,
  ...Array.from(messages, name => name ? '"[' + name + ']"' : '""'),
  ...items,
  ...rows.map(() => '""'),
  '100 900 0',
].join('\n') + '\n'
