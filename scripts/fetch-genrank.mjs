// GenRank.com에서 카테고리별 주간 순위(100위까지)을 받아 public/data.json으로 저장한다.
// 실행: GENRANK_API_KEY=... npm run data   (또는 node --env-file=파일 scripts/fetch-genrank.mjs)
import { writeFile } from 'node:fs/promises';
import { groups, categories } from '../data/catalog.mjs';
import { validate } from './validate.mjs';
import { koreanName } from '../data/names.mjs';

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
const queue = [...categories];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let c; (c = queue.shift()); ) rankings.set(c.key, await get(`/categories/${c.key}/rankings?language=ko&limit=100`));
}));
for (const c of categories) {
  const r = rankings.get(c.key);
  out.week = r.week_start;
  const known = new Map(c.items.map((i) => [i[0], i]));
  const ages = [...new Set(c.items.flatMap((i) => [...i[3]]))].join('');
  out.categories.push({ key: c.key, group: c.group, name: c.name, hint: c.hint, ages });
  for (const x of r.rankings) {
    const k = known.get(x.name);
    known.delete(x.name);
    // 설명과 나이는 따로 쓴 상품에만 있다.
    out.items.push({ id: `${c.key}~${x.slug ?? x.id}`, cat: c.key, rank: x.rank, name: k?.[1] ?? koreanName(x.name), slug: x.slug ?? undefined, desc: k?.[2], ages: k?.[3], gender: k?.[4] });
  }
  for (const name of known.keys()) missing.push(`${c.name}: ${name}`);
}
if (out.items.length < 1000) throw new Error(`상품이 너무 적습니다: ${out.items.length}`);
await writeFile(new URL('../public/data.json', import.meta.url), JSON.stringify(validate(out)));
console.log(`카테고리 ${out.categories.length}, 상품 ${out.items.length}, 주차 ${out.week}`);
if (missing.length) console.log('100위 안에 없는 상품:\n' + missing.join('\n'));
