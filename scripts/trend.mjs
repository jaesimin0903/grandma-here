// 생일 2주 전에 고른 선물이 생일에도 인기일까?
// GenRank.com의 지난 주별 순위(/api/v2/categories/{key}/history)를 2주 간격으로 짝지어 센다.
// histories: [{ key, weeks: [{ week_start }], entities: [{ id, name, slug }], points: [{ week_start, entity_id, rank }] }]
export const GAP = 2;
export function countTrend(histories, gap = GAP) {
  const cats = histories.map((h) => {
    const by = new Map(h.weeks.map((w) => [w.week_start, new Map()]));
    for (const p of h.points) if (Number.isInteger(p.rank)) by.get(p.week_start)?.set(p.rank, p.entity_id);
    return { key: h.key, by, info: new Map(h.entities.map((e) => [e.id, e])) };
  });
  // 모든 종류의 1위부터 10위까지가 다 있는 주만 센다. 유리한 주만 고르지 않으려고 규칙을 하나로 둔다.
  const full = (w) => cats.every((c) => { for (let r = 1; r <= 10; r++) if (!c.by.get(w)?.has(r)) return false; return true; });
  const weeks = [...new Set(cats.flatMap((c) => [...c.by.keys()]))].sort().filter(full);
  const later = (w) => { const d = new Date(`${w}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + gap * 7); return d.toISOString().slice(0, 10); };
  const rows = [], gone = [];
  for (const from of weeks) {
    const to = later(from);
    if (!weeks.includes(to)) continue;
    const row = { from, to, top: 0, topAll: 0, next: 0, nextAll: 0, first: 0, firstAll: 0 };
    for (const c of cats) {
      const a = c.by.get(from), b = c.by.get(to), rankTo = new Map([...b].map(([r, id]) => [id, r]));
      row.firstAll++; if (a.get(1) === b.get(1)) row.first++;
      for (let r = 1; r <= 10; r++) {
        const id = a.get(r), stayed = rankTo.get(id) <= 10, kind = r <= 3 ? 'top' : 'next';
        row[`${kind}All`]++; if (stayed) row[kind]++;
        else if (r <= 3) gone.push({ cat: c.key, id, name: c.info.get(id)?.name, slug: c.info.get(id)?.slug ?? undefined, from, to, rank: r, rankTo: rankTo.get(id) });
      }
    }
    rows.push(row);
  }
  if (!rows.length) return null;
  const sum = Object.fromEntries(['top', 'topAll', 'next', 'nextAll', 'first', 'firstAll'].map((k) => [k, rows.reduce((n, r) => n + r[k], 0)]));
  return { gap, weeks: rows, gone, ...sum };
}
// 지금까지 몇 주를 이어서 10위 안에 있었나. { '상품 id': 주 }
export function staying(h) {
  const weeks = h.weeks.map((w) => w.week_start).sort().reverse(), inTop = new Set(h.points.filter((p) => p.rank <= 10).map((p) => `${p.week_start} ${p.entity_id}`));
  return Object.fromEntries(h.entities.map((e) => { let n = 0; while (n < weeks.length && inTop.has(`${weeks[n]} ${e.id}`)) n++; return [e.id, n]; }));
}
