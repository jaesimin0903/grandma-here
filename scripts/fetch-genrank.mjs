// GenRank.com에서 카테고리별 주간 순위(100위까지)와 지난 주별 순위를 받아 public/data.json으로 저장한다.
// 실행: GENRANK_API_KEY=... npm run data   (또는 node --env-file=파일 scripts/fetch-genrank.mjs)
import { readFile, writeFile } from 'node:fs/promises';
import { groups, categories } from '../data/catalog.mjs';
import { validate } from './validate.mjs';
import { koreanName } from '../data/names.mjs';
import { countTrend, staying } from './trend.mjs';
import { countGift } from './gift-words.mjs';

const key = process.env.GENRANK_API_KEY;
if (!key) throw new Error('GENRANK_API_KEY가 필요합니다.');
const BASE = 'https://www.genrank.com/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000) });
    if (res.ok) return res.json();
    if (res.status !== 429 && res.status !== 503) throw new Error(`${path} ${res.status} ${await res.text()}`);
    const wait = Number(res.headers.get('retry-after') || 5);
    if (wait > 90) throw new Error(`${path} 한도 초과, ${wait}초 뒤에 가능`);
    await sleep((wait + 1) * 1000);
  }
  throw new Error(`${path} 재시도 실패`);
}

const missing = [];
const out = { groups, categories: [], items: [] };
// 카테고리가 분당 한도(30건)보다 적어 5개씩 동시에 받는다. 넘치면 get()이 안내된 시간만큼 기다린다.
const rankings = new Map();
const each = (job) => { const queue = [...categories]; return Promise.all(Array.from({ length: 5 }, async () => { for (let c; (c = queue.shift()); ) await job(c); })); };
await each(async (c) => rankings.set(c.key, await get(`/categories/${c.key}/rankings?language=ko&limit=100`)));
// 지난 주별 순위. 못 받으면 '2주 뒤에도 인기일까' 화면만 빼고 만든다.
const histories = new Map();
try {
  await each(async (c) => histories.set(c.key, { ...(await get(`/categories/${c.key}/history?language=ko&top=20&weeks=26`)), key: c.key }));
  out.trend = countTrend([...histories.values()]) ?? undefined;
  // 순위는 최근 4주 답변으로 매겨서 2주 간격은 답변이 겹친다. 겹치지 않는 5주 간격도 함께 센다.
  const wide = countTrend([...histories.values()], 5);
  if (out.trend && wide) { delete wide.gone; delete wide.weeks; out.trend.wide = wide; }
  for (const g of out.trend?.gone ?? []) { g.name = categories.find((c) => c.key === g.cat).items.find((i) => i[0] === g.name)?.[1] ?? koreanName(g.name); delete g.id; }
} catch (e) { histories.clear(); console.warn(`지난 순위를 받지 못했습니다: ${e.message}`); }
// '선물'이라고 물은 질문의 답. 못 받으면 그 화면만 빼고 만든다.
const giftCount = new Map();
try {
  const asked = JSON.parse(await readFile(new URL('../data/gift-questions.json', import.meta.url), 'utf8'));
  const { results } = await get(`/questions/results?language=ko&slugs=${asked.flatMap((q) => [q.slug, q.thrifty]).map(encodeURIComponent).join(',')}`);
  out.gift = countGift(asked, results, rankings) ?? undefined;
  const easy = (cat, name) => categories.find((c) => c.key === cat).items.find((i) => i[0] === name)?.[1] ?? koreanName(name);
  for (const g of out.gift ?? []) {
    for (const x of g.list) giftCount.set(`${g.cat} ${x.id}`, [x.n, g.asked]);
    delete g.list;
    for (const k of ['one', 'first']) { const { id, ...x } = g[k]; g[k] = { ...x, name: easy(g.cat, x.name) }; }
  }
} catch (e) { delete out.gift; giftCount.clear(); console.warn(`선물 질문의 답을 받지 못했습니다: ${e.message}`); }
for (const c of categories) {
  const r = rankings.get(c.key);
  out.week = r.week_start;
  const known = new Map(c.items.map((i) => [i[0], i]));
  const ages = [...new Set(c.items.flatMap((i) => [...i[3]]))].join('');
  out.categories.push({ key: c.key, group: c.group, name: c.name, hint: c.hint, ages });
  const stay = histories.has(c.key) ? staying(histories.get(c.key)) : {};
  for (const x of r.rankings) {
    const k = known.get(x.name);
    known.delete(x.name);
    // 설명과 나이는 따로 쓴 상품에만 있다.
    out.items.push({ id: `${c.key}~${x.slug ?? x.id}`, cat: c.key, rank: x.rank, name: k?.[1] ?? koreanName(x.name), slug: x.slug ?? undefined, desc: k?.[2], ages: k?.[3], gender: k?.[4], stay: stay[x.id] || undefined, gift: giftCount.get(`${c.key} ${x.id}`) });
  }
  for (const name of known.keys()) missing.push(`${c.name}: ${name}`);
}
if (out.items.length < 1000) throw new Error(`상품이 너무 적습니다: ${out.items.length}`);
await writeFile(new URL('../public/data.json', import.meta.url), JSON.stringify(validate(out)));
console.log(`카테고리 ${out.categories.length}, 상품 ${out.items.length}, 주차 ${out.week}`);
if (missing.length) console.log('100위 안에 없는 상품:\n' + missing.join('\n'));
