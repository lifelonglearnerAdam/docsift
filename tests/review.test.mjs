import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRows, reportText } from '../review.mjs';

test('review keeps original evidence and distinct notes for repeated findings', () => {
  const result = { findings: [0, -1, 0].map(sentenceIdx => ({sec:'A', text:'term', sentenceIdx})) };
  const rows = reviewRows(result, [{text:'<literal>'}]);
  rows[2].note = 'check tomorrow';
  rows[2].status = 'follow';
  assert.equal(rows[0].note, '');
  assert.equal(rows[1].quote, null);
  const out = reportText('Example', rows);
  assert.equal(out.match(/<literal>/g).length, 2);
  assert.equal(out.match(/check tomorrow/g).length, 1);
  assert.equal(result.findings[2].note, undefined);
});
