// /why/의 숫자를 센다. AI 답에 할머니, 할아버지, 손주가 나오는지, 답이 몇 글자인지,
// 레고를 말한 답이 레고가 시작된 해(1932)를 알려 주는지,
// "받을 아이에게 이미 있는지 확인하라"는 문장이 있는지 본다.
// 실행: GENRANK_API_KEY=... npm run count          data/questions.json의 질문만(호출 2번)
//       GENRANK_API_KEY=... npm run count -- --all  선물 종류 25개의 모든 질문(호출 약 30번)
// 찾은 문장을 모두 찍으니, 뜻이 맞는지 사람이 읽고 data/facts.json에 옮긴다.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const HAVE = /(가지고|갖고) (있는|있을|계신)|있는지|중복|겹치/;
const CHECK = /확인|물어|여쭤/;
const GRAND = /할머니|할아버지|조부모|손주|손녀|손자/;
// 링크 주소와 꾸밈 기호를 뺀, 사람이 읽는 글
const plain = (t) => t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/\[\d+\]/g, '').replace(/[*#|_>`\\~-]+/g, ' ').replace(/\s+/g, ' ').trim();
const ALREADY = /이미|벌써|중복|겹치/;
export function count(results) {
  let answers = 0, chars = 0, grandparents = 0, lego = 0, legoYear = 0;
  const perQuestion = [];
  const found = [];
  for (const { question, responses } of results) {
   let sum = 0;
   for (const r of responses) {
    if (!r.response_text) continue;
    answers++;
    const length = [...plain(r.response_text)].length;
    chars += length; sum += length;
    if (GRAND.test(r.response_text)) grandparents++;
    if (/레고|LEGO/i.test(r.response_text)) { lego++; if (r.response_text.includes('1932')) legoYear++; }
    const hit = r.response_text.split(/(?<=[.!?])\s|\n/).filter((s) => HAVE.test(s) && CHECK.test(s) && ALREADY.test(s));
    if (hit.length) found.push({ question: question.text, model: r.model_id, hit });
   }
   if (question.text.includes('선물')) perQuestion.push({ question: question.text, chars: sum });
  }
  return { questions: results.length, answers, grandparents, averageChars: Math.round(chars / answers), lego: { answers: lego, withYear: legoYear }, giftQuestions: perQuestion, found };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error('GENRANK_API_KEY가 필요합니다.');
  const get = async (path) => {
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`https://www.genrank.com/api/v2${path}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(60000) });
      if (res.ok) return res.json();
      const wait = Number(res.headers.get('retry-after') || 5);
      if ((res.status !== 429 && res.status !== 503) || wait > 90) throw new Error(`${path.slice(0, 80)} ${res.status}`);
      await new Promise((r) => setTimeout(r, (wait + 1) * 1000));
    }
    throw new Error(`${path.slice(0, 80)} 재시도 실패`);
  };
  let slugs = JSON.parse(await readFile(new URL('../data/questions.json', import.meta.url), 'utf8'));
  if (process.argv.includes('--all')) {
    const { categories } = await import('../data/catalog.mjs');
    const all = new Set();
    for (const c of categories) for (const q of (await get(`/categories/${c.key}/questions?language=ko&limit=200`)).questions) if (q.status === 'active') all.add(q.slug);
    slugs = [...all];
  }
  const results = [];
  for (let i = 0; i < slugs.length; i += 50) results.push(...(await get(`/questions/results?language=ko&slugs=${slugs.slice(i, i + 50).map(encodeURIComponent).join(',')}`)).results);
  console.log(JSON.stringify(count(results), null, 2));
}
