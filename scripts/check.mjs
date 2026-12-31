// 누르고 읽어서 확인한다. 실행: npm run build, npm run dev 를 켜 두고 CHROME=크롬경로 npm run check
import { readFile } from 'node:fs/promises';
import { phone } from './phone.mjs';
import { freshGifts, pickedNews } from '../public/week.js';
import { weekText } from '../public/start.js';
import { countGift } from './gift-words.mjs';
const data = JSON.parse(await readFile(new URL('../public/data.json', import.meta.url), 'utf8'));
let bad = 0;
const ok = (name, pass, more = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${pass ? '' : ` ${JSON.stringify(more)}`}`); };
const text = (s) => `document.querySelector(${JSON.stringify(s)})?.innerText ?? ''`;
const wide = 'document.documentElement.scrollWidth <= innerWidth';
const inside = (s) => `[...document.querySelectorAll(${JSON.stringify(s)})].every((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })`;
// 순위(N위) 딱지마다 GenRank.com 상품이나 종류 페이지로 가는 링크인지 본다.
const linked = "[...document.querySelectorAll('.rank')].every((a) => /^https:\\/\\/www\\.genrank\\.com\\/ko-kr\\/[ce]\\/.+/.test(a.href) && /\\d+월 \\d+일 주/.test(a.innerText))";

async function call() {
  const p = await phone({ port: 9431 });
  for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) {
    await p.size(w, h);
    await p.open('/');
    ok(`첫 화면 ${w}: 전화 받기가 바로 보임`, await p.ask(inside('.btn.call')));
    ok(`첫 화면 ${w}: 가로로 넘치지 않음`, await p.ask(wide));
    await p.tap('[data-go=who]', 'who');
    for (const age of ['p', 'e', 't', 'y', 'w']) {
      await p.tap(`[data-call=${age}]`, 'call');
      ok(`통화 ${w} ${age}: 가로로 넘치지 않음`, await p.ask(wide));
      if (h > 600) ok(`통화 ${w} ${age}: 두 단추가 스크롤 없이 보임`, await p.ask(inside('.keys .btn')), await p.ask("[...document.querySelectorAll('.keys .btn')].map((x)=>x.getBoundingClientRect().bottom)"));
      ok(`통화 ${w} ${age}: 순위 옆에 출처`, await p.ask(`document.querySelectorAll('#app .rank').length === 1 && ${linked}`));
      await p.ask('history.back()'); await p.until("document.body.dataset.view === 'who'");
    }
  }
  await p.size(390, 844);
  await p.tap('[data-call=e]', 'call');
  const n = Number((await p.ask(text('.line small'))).split('/')[1]);
  const first = await p.ask(text('h1'));
  for (let i = 1; i < n; i++) await p.tap(`[data-call-n="${i}"]`, 'call');
  ok('다른 거 없니를 누르면 다른 선물', n > 3 && first !== (await p.ask(text('h1'))));
  await p.tap(`[data-call-n="${n}"]`, 'call');
  ok('다 들으면 처음부터 다시 들을 수 있음', (await p.ask(text('h1'))).includes('다 말했어요'));
  await p.tap('[data-call-n="0"]', 'call'); await p.tap('[data-take]', 'take');
  ok('고르면 부모에게 묻기와 쿠팡', await p.ask("!!document.querySelector('[data-ask]') && !!document.querySelector('a.btn[href*=coupa]')"));
  ok('고른 선물을 적어 둠', await p.ask("JSON.parse(localStorage.getItem('picked')).name") === first);
  await p.open('/');
  ok('같은 주에는 지난번 소식을 말하지 않음', !(await p.ask(text('.news'))).includes('지난번'));
  ok('자바스크립트 오류 없음 (통화)', !p.errors.length, p.errors); p.close();
}
async function every(age, port) {
  const p = await phone({ port });
  // 작은 휴대폰에서 모든 선물을 끝까지 넘겨도 단추가 화면 안에 있는지
  await p.size(360, 640);
  await p.open('/'); await p.tap('[data-go=who]', 'who');
  {
    await p.tap(`[data-call=${age}]`, 'call');
    const all = Number((await p.ask(text('.line small'))).split('/')[1]), out = [];
    let better = '';
    for (let i = 0; i < all; i++) {
      if (i) await p.tap(`[data-call-n="${i}"]`, 'call');
      if (!(await p.ask(inside('.keys .btn')))) out.push(await p.ask(text('h1')));
      better ||= await p.ask(text('.bubble button.old'));
    }
    ok(`통화 360 ${age}: 선물 ${all}가지 모두 단추가 보임`, !out.length, out);
    const g = data.gift?.find((x) => x.first.n - x.one.n >= 5 && data.items.some((i) => i.cat === x.cat && i.slug === x.first.slug && i.ages?.includes(age)) && data.items.some((i) => i.cat === x.cat && i.rank === 1 && i.ages?.includes(age)));
    if (age === 'p' && g) ok('선물로 더 많이 나온 이름을 알려 줌', better.includes(g.first.name), better);
  }
  ok(`자바스크립트 오류 없음 (끝까지 ${age})`, !p.errors.length, p.errors); p.close();
}
async function back() {
  const p = await phone({ port: 9432 });
  await p.open('/');
  ok('처음 온 분께는 소식 상자가 없음', !(await p.ask("!!document.querySelector('.news')")));
  const item = data.items.find((i) => i.rank === 1), fresh = freshGifts(data, 'e');
  await p.ask(`localStorage.setItem('picked', ${JSON.stringify(JSON.stringify({ id: item.id, name: item.name, rank: 1, week: '2026-01-04', age: 'e' }))})`);
  await p.open('/');
  const news = await p.ask(text('.news'));
  ok('지난번 고른 선물의 이번 주 순위', news.includes(`지난번 고르신 ${item.name}`) && news.includes('이번 주에도 1위'), news);
  ok('소식의 순위 옆에 출처', await p.ask(linked));
  if (fresh.length) {
    ok('새로 들어온 선물 수', news.includes(`${fresh.length}가지`), news);
    await p.tap('[data-fresh]', 'fresh');
    ok('새로 들어온 선물 목록', await p.ask("document.querySelectorAll('.grid .card').length") === fresh.length && await p.ask(linked));
    ok('새로 들어온 선물 화면이 가로로 넘치지 않음', await p.ask(wide));
  }
  await p.ask("localStorage.setItem('picked', '{\"id\":\"없는것\",\"name\":\"<img src=x onerror=alert(1)>\",\"week\":\"2026-01-04\"}')");
  await p.open('/');
  ok('목록에서 빠진 선물도 알림, 이름은 글자로만', (await p.ask(text('.news'))).includes('100위 밖') && !(await p.ask("!!document.querySelector('.news img')")));
  for (const broken of ['{', 'null', '[]', '{"name":3}']) { await p.ask(`localStorage.setItem('picked', ${JSON.stringify(broken)})`); await p.open('/'); ok(`망가진 기록 ${broken}도 열림`, await p.ask("!!document.querySelector('.btn.call')")); }
  await p.ask('localStorage.clear()'); await p.open('/'); await p.tap('[data-go=birth]', 'birth');
  for (const s of ['[data-b=age][data-v=e]', '[data-b=m][data-v="3"]', '[data-b=d][data-v="14"]']) await p.tap(s, 'birth');
  ok('생일 달력 파일', await p.ask("fetch(document.querySelector('a.btn.call').href).then((r) => r.text()).then((t) => t.includes('RRULE:FREQ=YEARLY'))"));
  await p.open('/?call=e'); await p.tap('[data-go=who]', 'call'); ok('알림 주소로 오면 바로 통화', true);
  ok('자바스크립트 오류 없음 (다시 온 분)', !p.errors.length, p.errors); p.close();
}
async function shop() {
  const p = await phone({ port: 9433 });
  for (const [w, h] of [[390, 844], [360, 640]]) {
    await p.size(w, h); await p.open('/'); await p.tap('[data-go=gender]', 'gender');
    for (const [pick, view] of [['f', 'age'], ['e', 'group'], ['play', 'cat'], ['any', 'day'], ['birthday', 'shop']]) { ok(`고르기 ${w} ${pick}: 가로로 넘치지 않음`, await p.ask(wide)); await p.tap(`[data-pick="${pick}"]`, view); }
    ok(`가게 ${w}: 순위마다 출처`, await p.ask(`document.querySelectorAll('#app .rank').length > 10 && ${linked}`));
    ok(`가게 ${w}: 수수료 안내가 맨 위`, (await p.ask(text('#app > :first-child'))).includes('쿠팡 파트너스'));
  }
  await p.tap('[data-open]'); ok('상품 창이 열림', await p.ask("document.querySelector('#sheet').open"));
  await p.open(`/?ask=${encodeURIComponent('products-baby-toys~레고')}`); ok('부모가 답하는 화면', await p.ask("document.body.dataset.view === 'ask' && document.querySelectorAll('[data-reply]').length === 3"));
  await p.open('/?ask=nothing'); ok('빠진 선물을 물으면 안내', (await p.ask(text('h1'))).includes('목록에 없는'));
  const c = data.categories[0].key;
  for (const path of ['/gift/', '/why/', '/two-weeks/', '/age/e/', `/g/${c}/`, `/g/${c}/${encodeURIComponent('레고')}/`]) { await p.open(path, 'true'); ok(`${path} 넘치지 않음, 출처`, await p.ask(`${wide} && ${linked} && !!document.querySelector('a[href*="genrank.com/ko-kr/"]')`)); }
  ok('자바스크립트 오류 없음 (가게)', !p.errors.length, p.errors); p.close();
}
async function errors() {
  const p = await phone({ port: 9434 });
  const error = "document.body.dataset.view === 'error'";
  for (const [mode, words] of [['offline', '끊겼어요'], ['server', '불러오지 못했어요'], ['empty', '비어 있어요'], ['code', '끊겼어요']]) { p.mode = mode; await p.open('/', error); ok(`오류 ${mode}`, (await p.ask(text('h1'))).includes(words) && await p.ask("!!document.querySelector('#app a.btn')")); }
  p.mode = 'slow'; await p.open('/', "document.querySelector('#toast').textContent.includes('느려요')"); ok('느릴 때 안내', true);
  p.close();
}
async function logic() {
  const cats = [{ key: 'a', ages: 'e' }], mk = (stays) => ({ week: '2027-01-03', categories: cats, items: stays.map((stay, n) => ({ id: `a~${n}`, cat: 'a', rank: n + 1, name: `${n}`, stay })) });
  ok('새것만 고름', freshGifts(mk([5, 5, 1, 5, 5]), 'e').length === 1);
  ok('다른 나이 것은 빼고', freshGifts(mk([5, 5, 1, 5, 5]), 'p').length === 0);
  ok('지난주가 통째로 비면 새것이라 하지 않음', freshGifts(mk([1, 1, 1, 1, 5]), 'e').length === 0);
  ok('지난 순위가 없으면 새것 없음', freshGifts(mk([undefined, undefined]), 'e').length === 0);
  ok('순위가 바뀌면 바뀐 순위', pickedNews(mk([5, 5]), { id: 'a~1', rank: 1, week: 'x' }).text.includes('2위'));
  ok('같은 주면 없음', pickedNews(mk([5]), { id: 'a~0', rank: 1, week: '2027-01-03' }) === null);
  const run = (a, b) => countGift([{ slug: 'q', cat: 'a', thrifty: 'c' }], [
    { question: { slug: 'q', text: '선물' }, entities: [], cells_4w: { cells: [{ entity_id: 'A', trials: 4, mentions: a }, { entity_id: 'B', trials: 4, mentions: b }, { entity_id: 'A', trials: 4, mentions: 0 }, { entity_id: 'B', trials: 4, mentions: 1 }] } },
    { question: { slug: 'c', text: '가성비' }, entities: [], cells_4w: { cells: [{ entity_id: 'B', trials: 4, mentions: 0 }] } },
  ], new Map([['a', { rankings: [{ id: 'A', name: 'A', rank: 1 }, { id: 'B', name: 'B', rank: 2 }] }]]))[0];
  const r = run(1, 3);
  ok('선물 1등이 순위 1위와 다르면 알림, AI마다의 수를 더함', r.first.name === 'B' && r.first.n === 4 && r.one.n === 1 && r.asked === 8 && r.thrifty.n === 0, r);
  ok('횟수가 같으면 다르다고 하지 않음', run(2, 1).first.name === 'A');
  ok('질문이 없어지면 그 화면만 뺌', countGift([{ slug: 'none', cat: 'a' }], [], new Map()) === null);
  // 처음 받는 HTML만으로도 순위 옆에 출처가 있는지
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const lis = html.slice(html.indexOf('id="more"')).match(/<li>[\s\S]*?<\/li>/g);
  ok(`첫 HTML의 순위 ${lis.length}줄마다 GenRank.com 링크와 측정 주`, lis.length > 30 && lis.every((l) => /genrank\.com\/ko-kr\/[ce]\//.test(l) && l.includes(weekText(data.week))));
}
await Promise.all([call(), ...['p', 'e', 't', 'y', 'w'].map((age, n) => every(age, 9441 + n)), back(), shop(), errors(), logic()].map((j) => j.catch((e) => { bad++; console.log('FAIL', e.message); })));
console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
