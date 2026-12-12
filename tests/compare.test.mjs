import test from 'node:test';
import assert from 'node:assert/strict';
import { changes } from '../compare.mjs';

test('track independent sentence offsets across insertions and substitutions', () => {
  const rows = changes('A. B. C.', 'Intro. A. Price. C.');
  assert.deepEqual(rows, [
    { oldIndex:0, newIndex:0, removed:[], added:['Intro.'] },
    { oldIndex:1, newIndex:2, removed:['B.'], added:['Price.'] },
  ]);
});

test('do not erase a change between repeated anchors', () => {
  const rows = changes('X. A. X.', 'X. B. X.');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].oldIndex, 1);
  assert.deepEqual(rows[0].removed, ['A.']);
});

test('formatting, terminal deletions and literal markup', () => {
  assert.deepEqual(changes('A.\r\nB.', 'A. B.'), []);
  const [last] = changes('A.\n<literal>', 'A.');
  assert.deepEqual(last.removed, ['<literal>']);
  assert.equal(last.oldIndex, 1);
});
