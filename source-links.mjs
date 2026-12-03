// Keep offsets in the unmodified text so repeated sentences have distinct anchors.
export function indexSentences(source) {
  const sentences = [];
  let cursor = 0;
  function append(end) {
    const text = source.slice(cursor, end).trim();
    if (text) {
      const start = source.indexOf(text, cursor);
      sentences.push({ text, start, end: start + text.length });
    }
    cursor = end;
  }
  for (const match of source.matchAll(/[。！？；]|\r?\n+|\.(?=\s+[A-Z])/gu)) {
    append(match.index + match[0].length);
  }
  append(source.length);
  return sentences;
}

// A source link is to a sentence, not a guess at the nearest text. Search only
// the part of the document the model actually received.
export function findQuoteSentence(sentences, quote, inputLength) {
  if (typeof quote !== 'string' || !quote.trim()) return -1;
  const needle = quote.trim();
  let found = -1;
  for (const [index, sentence] of sentences.entries()) {
    if (sentence.start >= inputLength) break;
    const offset = sentence.text.indexOf(needle);
    if (offset < 0 || sentence.start + offset + needle.length > inputLength) continue;
    if (found !== -1) return -1;
    found = index;
  }
  return found;
}
