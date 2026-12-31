// 순위 1위가 선물로도 1등일까?
// GenRank.com 질문 가운데 '선물'이 든 질문의 최근 4주 답(cells_4w)에서 이름마다 몇 번 나왔는지 세어, 그 종류의 1위와 견준다.
// 같은 종류의 '가성비'(저렴한 것) 질문에서는 그 이름이 몇 번 나왔는지도 센다.
// questions: [{ slug, cat, thrifty }] (data/gift-questions.json), results: /api/v2/questions/results의 results,
// rankings: Map(종류 → /categories/{key}/rankings 응답)
const tally = (r) => {
  const by = new Map();
  for (const c of r?.cells_4w?.cells ?? []) { const o = by.get(c.entity_id) ?? { n: 0, asked: 0 }; o.n += c.mentions; o.asked += c.trials; by.set(c.entity_id, o); }
  return by;
};
const most = (by) => Math.max(0, ...[...by.values()].map((o) => o.asked));
export function countGift(questions, results, rankings) {
  const rows = [];
  for (const { slug, cat, thrifty } of questions) {
    const r = results.find((x) => x.question.slug === slug);
    const ranks = rankings.get(cat)?.rankings;
    const by = tally(r);
    if (!by.size || !ranks?.length) continue;
    const asked = most(by);
    const names = new Map(r.entities.map((e) => [e.id, e])), rankOf = new Map(ranks.map((x) => [x.id, x]));
    const list = [...by].map(([id, o]) => { const e = rankOf.get(id) ?? names.get(id); return e && { id, name: e.name, slug: e.slug ?? undefined, n: o.n, rank: rankOf.get(id)?.rank }; })
      .filter(Boolean).sort((a, b) => b.n - a.n || (a.rank ?? 999) - (b.rank ?? 999));
    if (!list.length) continue;
    const top = ranks.find((x) => x.rank === 1);
    const one = { id: top.id, name: top.name, slug: top.slug ?? undefined, n: by.get(top.id)?.n ?? 0, rank: 1 };
    const cheap = results.find((x) => x.question.slug === thrifty), cheapBy = tally(cheap), cheapAsked = most(cheapBy);
    // 1위와 횟수가 같으면 바뀌었다고 하지 않는다.
    const first = one.n >= list[0].n ? one : list[0];
    rows.push({ cat, slug, text: r.question.text, from: r.cells_4w.from_week, to: r.cells_4w.to_week, asked, one, first, thrifty: cheapAsked ? { slug: thrifty, text: cheap.question.text, asked: cheapAsked, n: cheapBy.get(first.id)?.n ?? 0 } : undefined, list: list.filter((x) => x.rank && x.n) });
  }
  return rows.length ? rows.sort((a, b) => (b.first.n - b.one.n) - (a.first.n - a.one.n)) : null;
}
