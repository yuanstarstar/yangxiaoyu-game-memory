// 原件按顺序追加。索引可以丢，也能从原件重建。召回时始终取回原文。
'use strict';
const TeaMemory = (() => {
  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
  function validate(rows) {
    if (!Array.isArray(rows) || !rows.every(e => e &&
        ['source','text'].every(k => typeof e[k] === 'string' && e[k].trim()) &&
        Array.isArray(e.tags) && e.tags.every(t => typeof t === 'string' && norm(t))))
      throw Error('原件需要 source、text 和 tags 三项，请对照样例');
    return rows;
  }
  function index(rows) {
    const terms = new Map();
    validate(rows).forEach((e,i) => {
      for (const tag of e.tags) {
        const k = norm(tag);
        if (!terms.has(k)) terms.set(k,new Set());
        terms.get(k).add(i);
      }
    });
    return terms;
  }
  function recall(rows, query, terms = index(rows)) {
    const q = norm(query);
    if (q.length < 2) throw Error('至少输入两个字');
    // 精确原文优先。找不到才用人工标注的关键词，明确标出命中依据。
    const exact = [], labels = new Map();
    rows.forEach((e,i) => { if (norm(e.text).includes(q)) exact.push({line:i+1, by:'原文', record:e}); });
    if (exact.length) return exact.reverse();
    for (const [tag, ids] of terms) {
      if (!q.includes(tag)) continue;
      for (const i of ids) if (!labels.has(i) || labels.get(i).length < tag.length) labels.set(i,tag);
    }
    return [...labels.entries()].sort((a,b) => b[1].length-a[1].length || b[0]-a[0])
      .map(([i,tag]) => ({line:i+1, by:'索引 · '+tag, record:rows[i]}));
  }
  return {index, recall, validate};
})();
if (typeof module !== 'undefined') module.exports = TeaMemory;
