import test from 'node:test';
import assert from 'node:assert/strict';
import { findQuoteSentence, indexSentences } from '../source-links.mjs';

test('offsets point into the original input, including repeated sentences', () => {
  const source = '  Fee: $5.\r\n\r\n  Fee: $5.  Total.\n';
  const sentences = indexSentences(source);
  assert.deepEqual(sentences.map(s => s.text), ['Fee: $5.', 'Fee: $5.', 'Total.']);
  for (const { text, start, end } of sentences) assert.equal(source.slice(start, end), text);
  assert.equal(sentences[1].start, source.lastIndexOf('Fee:'));
});

test('full-width stops split adjacent sentences without dropping characters', () => {
  const source = 'A\u3002B\uff1fC\uff01D\uff1bE';
  assert.deepEqual(indexSentences(source).map(s => s.start), [0, 2, 4, 6, 8]);
  assert.deepEqual(indexSentences(' \r\n\n'), []);
});

test('only a quote in one identifiable sentence gets a link', () => {
  const source = 'Fee due. Fee due. Terms apply.';
  const sentences = indexSentences(source);
  const find = quote => findQuoteSentence(sentences, quote, source.length);
  assert.equal(find(' Terms '), 2);
  for (const quote of ['', null, '  ', 'Fee due', 'Missing', 'Fee due. Invented words']) {
    assert.equal(find(quote), -1);
  }
});

test('a model cannot cite text outside the submitted prefix', () => {
  const source = 'Fee due. Fee due. Terms apply.';
  const sentences = indexSentences(source);
  assert.equal(findQuoteSentence(sentences, 'Fee due.', 8), 0);
  assert.equal(findQuoteSentence(sentences, 'Fee due.', 5), -1);
  assert.equal(findQuoteSentence(sentences, 'Terms', 8), -1);
});
