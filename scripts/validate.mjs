// 받은 순위는 HTML과 파일 경로에 들어가므로, 저장하기 전과 페이지를 만들기 전에 형식을 확인한다.
export function validate(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.week)) throw new Error(`주 형식이 이상합니다: ${data.week}`);
  for (const i of data.items) {
    if (!Number.isInteger(i.rank)) throw new Error(`순위가 숫자가 아닙니다: ${i.rank}`);
    if (i.slug !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(i.slug)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${i.slug}`);
    if (!/^[a-z0-9-]+$/.test(i.cat)) throw new Error(`종류 이름이 이상합니다: ${i.cat}`);
  }
  for (const i of data.items) if (i.stay !== undefined && !Number.isInteger(i.stay)) throw new Error(`이어진 주가 숫자가 아닙니다: ${i.stay}`);
  for (const i of data.items) if (i.gift !== undefined && !(i.gift.length === 2 && i.gift.every(Number.isInteger))) throw new Error(`선물 답을 센 수가 이상합니다: ${i.gift}`);
  if (data.trend) checkTrend(data.trend);
  if (data.gift) checkGift(data.gift);
  return data;
}
function checkGift(rows) {
  for (const g of rows) {
    for (const d of [g.from, g.to]) if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`주 형식이 이상합니다: ${d}`);
    if (!/^[a-z0-9-]+$/.test(g.cat)) throw new Error(`종류 이름이 이상합니다: ${g.cat}`);
    if (!Number.isInteger(g.asked)) throw new Error(`답 수가 숫자가 아닙니다: ${g.asked}`);
    for (const x of [g.one, g.first]) {
      if (!Number.isInteger(x.n) || (x.rank !== undefined && !Number.isInteger(x.rank))) throw new Error(`센 수가 숫자가 아닙니다: ${x.n} ${x.rank}`);
      if (x.slug !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(x.slug)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${x.slug}`);
    }
    if (g.thrifty && !(Number.isInteger(g.thrifty.n) && Number.isInteger(g.thrifty.asked))) throw new Error(`센 수가 숫자가 아닙니다: ${g.thrifty.n}`);
    for (const s of [g.slug, g.thrifty?.slug]) if (s !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(s)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${s}`);
  }
}
function checkTrend(t) {
  const day = (d) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`주 형식이 이상합니다: ${d}`); };
  const counts = (o) => { for (const k of ['top', 'topAll', 'next', 'nextAll', 'first', 'firstAll']) if (!Number.isInteger(o[k])) throw new Error(`센 수가 숫자가 아닙니다: ${k} ${o[k]}`); };
  counts(t);
  if (t.wide) counts(t.wide);
  for (const w of t.weeks) { day(w.from); day(w.to); counts(w); }
  for (const g of t.gone) {
    day(g.from); day(g.to);
    if (!Number.isInteger(g.rank) || (g.rankTo !== undefined && !Number.isInteger(g.rankTo))) throw new Error(`순위가 숫자가 아닙니다: ${g.rank} ${g.rankTo}`);
    if (!/^[a-z0-9-]+$/.test(g.cat)) throw new Error(`종류 이름이 이상합니다: ${g.cat}`);
    if (g.slug !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(g.slug)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${g.slug}`);
  }
}
