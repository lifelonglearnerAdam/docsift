const labels = { open: '待核对', verified: '已核对', follow: '需跟进' };

export function reviewRows(result, sentences) {
  return result.findings.map(f => ({
    section: String(f.sec), finding: String(f.text), risk: f.tag === 'risk',
    sentence: sentences[f.sentenceIdx] ? f.sentenceIdx + 1 : null,
    quote: sentences[f.sentenceIdx]?.text ?? null,
    status: 'open', note: '',
  }));
}

export function reportText(name, rows) {
  return [name, ...rows.map((row, i) => [
    `${i + 1}. [${labels[row.status]}] ${row.section} · ${row.finding}`,
    row.sentence ? `第 ${row.sentence} 句：${row.quote}` : '引文未能唯一定位',
    row.note && `备注：${row.note}`,
  ].filter(Boolean).join('\n'))].join('\n\n');
}

export function attachReview(body, result, state) {
  const rows = reviewRows(result, state.sentences);
  if (!rows.length) return;
  const bar = document.createElement('div');
  bar.className = 'review-bar';
  bar.innerHTML = `<div><strong role="status"></strong><button type="button" data-export>导出核对单</button></div>
    <progress value="0" max="${rows.length}"></progress>
    <div><input type="search" aria-label="搜索发现、引文或备注" placeholder="搜索发现、引文或备注">
    <select aria-label="筛选发现"><option value="all">全部</option><option value="open">待核对</option>
    <option value="verified">已核对</option><option value="follow">需跟进</option>
    <option value="risk">风险提示</option><option value="missing">未定位</option></select></div>
    <small>换文档或关闭页面会清空备注。导出包含全部发现及对应引文。</small>`;
  body.querySelector('.report-head').after(bar);
  const filter = bar.querySelector('select');
  const query = bar.querySelector('input');
  const cards = [...body.querySelectorAll('.finding')].map(button => {
    const row = rows[Number(button.dataset.row)];
    const card = document.createElement('article');
    card.className = 'review-card';
    button.before(card);
    card.append(button);
    const actions = document.createElement('div');
    actions.innerHTML = `<select aria-label="核对状态"><option value="open">待核对</option>
      <option value="verified">已核对</option><option value="follow">需跟进</option></select>
      <input aria-label="核对备注" placeholder="补充意见或下一步">`;
    actions.querySelector('select').onchange = e => { row.status = e.target.value; paint(); };
    actions.querySelector('input').oninput = e => { row.note = e.target.value; };
    card.append(actions);
    return { card, row };
  });
  const empty = document.createElement('p');
  empty.className = 'review-empty';
  empty.textContent = '没有符合条件的发现。换个关键词，或切换到“全部”。';
  bar.after(empty);
  function paint() {
    let visible = 0;
    const term = query.value.toLowerCase().trim();
    for (const {card, row} of cards) {
      const selected = filter.value === 'all' || row.status === filter.value ||
        (filter.value === 'risk' && row.risk) || (filter.value === 'missing' && !row.quote);
      const text = [row.section, row.quote, row.finding, row.note].join(' ').toLowerCase();
      card.hidden = !(selected && text.includes(term));
      card.dataset.status = row.status;
      if (!card.hidden) visible++;
    }
    for (const section of body.querySelectorAll('.report-sec:has(.review-card)')) {
      section.hidden = !section.querySelector('.review-card:not([hidden])');
    }
    const reviewed = rows.filter(row => row.status !== 'open').length;
    bar.querySelector('strong').textContent = `已处理 ${reviewed}/${rows.length} · 显示 ${visible} 条`;
    bar.querySelector('progress').value = reviewed;
    empty.hidden = visible > 0;
  }
  filter.onchange = query.oninput = paint;
  bar.querySelector('[data-export]').onclick = () => {
    const file = new Blob(['\uFEFF', reportText(state.docName, rows)], {type:'text/plain;charset=utf-8'});
    const link = document.createElement('a');
    link.download = 'DocSift-review.txt';
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  paint();
}
