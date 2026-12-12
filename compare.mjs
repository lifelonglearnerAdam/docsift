import { diffArrays } from './vendor/diff-arrays.mjs';
import { indexSentences } from './source-links.mjs';

// Each change carries independent offsets. Insertions have no original source.
export function changes(before, after) {
  const tokens = text => indexSentences(text).map(s => s.text);
  const parts = diffArrays(tokens(before), tokens(after), { maxEditLength: 2000, timeout: 750 });
  if (!parts) throw new Error('改动过多，请只选择需要比较的章节。');
  let oldIndex = 0, newIndex = 0, current;
  const rows = [];
  for (const part of parts) {
    if (part.added || part.removed) {
      if (!current) {
        current = { oldIndex, newIndex, removed: [], added: [] };
        rows.push(current);
      }
      current[part.added ? 'added' : 'removed'].push(...part.value);
    } else {
      current = null;
    }
    if (!part.added) oldIndex += part.count;
    if (!part.removed) newIndex += part.count;
  }
  return rows;
}

export function mountComparison(root, readDoc, state, highlight) {
  const input = root.querySelector('input');
  const status = root.querySelector('[role=status]');
  const list = root.querySelector('ol');
  const download = root.querySelector('[data-save]');
  let job = 0, report;
  function reset() {
    job++;
    input.value = '';
    status.textContent = '';
    list.replaceChildren();
    report = null;
    download.hidden = true;
  }
  function section(title,lines,kind) {
    const block = document.createElement('div');
    block.className = kind;
    const header = document.createElement('strong');
    header.textContent = title;
    block.append(header);
    for (const text of lines) {
      const line = document.createElement('p');
      line.textContent = text;
      block.append(line);
    }
    return block;
  }
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    reset();
    const token = job;
    status.textContent = '正在本地比对…';
    try {
      const text = await readDoc(file);
      if (token !== job) return;
      const rows = changes(state.docText, text);
      report = { original:state.docName, revision:file.name, changes:rows };
      const inserted = rows.reduce((n,row) => n + row.added.length,0);
      const removed = rows.reduce((n,row) => n + row.removed.length,0);
      status.textContent = `${file.name} · ${rows.length} 处变动 · 删除 ${removed} 句 · 新增 ${inserted} 句`;
      download.hidden = false;
      for (const row of rows) {
        const item = document.createElement('li');
        if (row.removed.length) {
          const block = section(`原稿 · 第 ${row.oldIndex+1} 句起`,row.removed,'removed');
          const locate = document.createElement('button');
          locate.type = 'button';
          locate.textContent = '定位原稿';
          locate.onclick = () => highlight(row.oldIndex);
          block.append(locate);
          item.append(block);
        }
        if (row.added.length) item.append(section(`新稿 · 第 ${row.newIndex+1} 句起`,row.added,'added'));
        list.append(item);
      }
    } catch (error) {
      if (token === job) status.textContent = error.message;
    }
  };
  download.onclick = () => {
    if (!report) return;
    const link = document.createElement('a');
    link.download = 'DocSift-changes.json';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)], {type:'application/json'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  root.querySelector('[data-reset]').onclick = reset;
  return reset;
}
