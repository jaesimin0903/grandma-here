import { artOf, thing, portrait, holding, TINTS } from './art.js';
import { startHtml, itemUrl, catUrl, rankTag, rankPage } from './start.js';
import { DAYS_IN, remindOn, daysLeft, calFile, googleUrl } from './birthday.js';
import { loadGifts, MESSAGES } from './load.js';
import { freshGifts, pickedNews } from './week.js';
import { VOICES } from './voices.js';
import { oldName } from './years.js';
import { PARTNERS, PRICE_DATE, AGE_BANNERS } from './partners.js';

const GENDERS = [{ id: 'f', name: '손녀' }, { id: 'm', name: '손자' }, { id: 'x', name: '둘 다 보여 주세요', plain: true }];
const AGES = [
  { id: 'p', name: '유치원생', hint: '3살 ~ 6살' }, { id: 'e', name: '초등학생', hint: '7살 ~ 12살' },
  { id: 't', name: '중학생, 고등학생', hint: '13살 ~ 18살' }, { id: 'y', name: '20대', hint: '대학생, 사회 초년생' }, { id: 'w', name: '30대', hint: '다 큰 손주' },
];
const DAYS = [{ id: 'birthday', name: '생일' }, { id: 'newyear', name: '설날' }, { id: 'school', name: '입학, 졸업' }, { id: 'xmas', name: '크리스마스' }, { id: 'any', name: '그냥 주고 싶어서' }];
const STEPS = ['gender', 'age', 'group', 'cat', 'day'];
const LABEL = { gender: '누구', age: '나이', group: '좋아하는 것', cat: '그중에서', day: '언제' };

const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const find = (list, id) => list.find((x) => x.id === id);
let data;
let S = { view: 'start', a: {} };

const has = (x) => x.ages?.includes(S.a.age);
const cat = (key) => data.categories.find((c) => c.key === key);
const optionsFor = (step) => {
  if (step === 'gender') return GENDERS;
  if (step === 'age') return AGES;
  if (step === 'day') return DAYS;
  const cats = data.categories.filter(has);
  if (step === 'group') return [...data.groups.filter((g) => cats.some((c) => c.group === g.id)), { id: 'any', name: '잘 모르겠어요', hint: '골고루 보여 드릴게요', plain: true }];
  return [...cats.filter((c) => c.group === S.a.group).map((c) => ({ id: c.key, name: c.name, hint: c.hint })), { id: 'any', name: '모두 보여 주세요', plain: true }];
};
const TITLE = { gender: '누구에게 줄 선물이에요?', age: '몇 살쯤 됐어요?', group: '뭘 좋아해요?', cat: '어떤 게 좋을까요?', day: '언제 줄 선물이에요?' };
const kid = (age = S.a.age ?? 'e', g = S.a.gender) => `${age}${g === 'm' ? 'm' : 'f'}`;
const pictureOf = (step, id, n) => {
  if (step === 'gender') return id === 'x' ? portrait('ef') + portrait('em') : portrait(id === 'f' ? 'ef' : 'em');
  if (step === 'age') return portrait(kid(id), { p: 0.72, e: 0.8, t: 0.88, y: 0.95, w: 1 }[id]);
  return thing(step === 'day' && id === 'any' ? 'just' : id, n);
};
const shopUrl = (i) => PARTNERS[i.id]?.url ?? `https://www.coupang.com/np/search?q=${encodeURIComponent(i.name)}`;
const shopLink = (i, cls = '') => `<a class="btn ${cls}" href="${esc(shopUrl(i))}" target="_blank" rel="noopener${PARTNERS[i.id]?.url ? ' sponsored' : ''}" aria-label="${esc(i.name)} 쿠팡에서 보기">쿠팡에서 보기</a>`;
const catNo = (i) => data.categories.findIndex((c) => c.key === i.cat);
const picBox = (i) => { const n = catNo(i) + i.rank; return `<span class="pic-box" style="background:${TINTS[n % 5]}">${thing(artOf(i), n)}</span>`; };
const tag = (i, wide) => rankTag(i.slug ? itemUrl(i.slug) : catUrl(i.cat), i.rank, wide ? esc(cat(i.cat).name) : '', data.week);
const FEE = '<p class="fee">이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>';
// 쿠팡 배너에는 사진과 이름이 들어 있고(가격은 없음) 누르면 쿠팡으로 간다.
const banner = (i) => (PARTNERS[i.id]?.banner ? `<div class="banner"><iframe src="${esc(PARTNERS[i.id].banner)}" title="${esc(i.name)} 쿠팡 상품" width="120" height="240" loading="lazy" scrolling="no" referrerpolicy="unsafe-url"></iframe></div>` : '');
const price = (i) => (PARTNERS[i.id]?.price ? `<span class="price">약 ${PARTNERS[i.id].price.toLocaleString('ko-KR')}원<small>${PRICE_DATE} 기준</small></span>` : '');
const ageBanner = () => (AGE_BANNERS[S.a.age] ? `<section class="row ad"><div class="row-head"><div><h2>쿠팡 인기 상품</h2><p>쿠팡이 고른 광고예요. 순위와는 달라요.</p></div></div><iframe src="${esc(AGE_BANNERS[S.a.age])}" title="쿠팡 인기 상품 광고" width="300" height="250" loading="lazy" scrolling="no" referrerpolicy="unsafe-url"></iframe></section>` : '');
const card = (i, where) => `<li><article class="card">${tag(i)}${banner(i)}<button class="open" data-open="${esc(i.id)}">${banner(i) ? '' : picBox(i)}<b>${esc(i.name)}</b>${where ? `<small>${esc(cat(i.cat).name)}</small>` : ''}${price(i)}</button>${shopLink(i)}</article></li>`;

const hasPartner = (key) => Object.keys(PARTNERS).some((id) => id.startsWith(`${key}~`));

// 고른 나이에 맞는 종류 전부. 고른 종류가 맨 앞에 온다.
function shelves() {
  const cats = data.categories.filter(has);
  const score = (c) => (c.key === S.a.cat ? 0 : c.group === S.a.group ? 1 : 2);
  return S.a.group === 'any' ? cats : cats.sort((a, b) => score(a) - score(b));
}
// 설명을 따로 쓴 상품 가운데 나이와 취향에 맞는 것을 종류별로 번갈아 고른다.
function picks(perCat = 100) {
  const byCat = new Map();
  for (const i of data.items) {
    if (!has(i) || (S.a.gender !== 'x' && i.gender && i.gender !== S.a.gender)) continue;
    if (S.a.group !== 'any' && cat(i.cat).group !== S.a.group) continue;
    if (S.a.cat !== 'any' && i.cat !== S.a.cat) continue;
    byCat.set(i.cat, [...(byCat.get(i.cat) ?? []), i]);
  }
  // 전화에서는 종류마다 하나만 말한다. 10위 안에 녹음한 선물이 있으면 그것을 골라 통화 중에 목소리가 바뀌지 않게 하고, 여럿이면 선물로 가장 많이 나온 것을 고른다.
  if (perCat === 1) for (const [key, l] of byCat) { const clip = l.filter((i) => i.rank <= 10 && VOICES[i.id]).sort((x, y) => (y.gift?.[0] ?? 0) - (x.gift?.[0] ?? 0))[0]; if (clip) byCat.set(key, [clip]); }
  const mixed = [];
  for (let n = 0; n < perCat; n++) for (const l of byCat.values()) if (l[n]) mixed.push(l[n]);
  // 사진이 있는 상품을 앞에 둔다. 종류별 줄은 순위 순서 그대로다.
  return mixed.sort((x, y) => !!PARTNERS[y.id]?.banner - !!PARTNERS[x.id]?.banner).slice(0, 20);
}
const whoText = (a) => `${find(AGES, a.age).name} ${{ f: '손녀', m: '손자', x: '손주' }[a.gender]}`;
// 마지막으로 연 가게를 이 전화기에만 적어 두고 첫 화면에서 다시 연다.
function lastKid() {
  try { const a = JSON.parse(localStorage.getItem('last')); return data && find(AGES, a?.age) && find(GENDERS, a.gender) && find(DAYS, a.day) && (a.group === 'any' || find(data.groups, a.group)) && (a.cat === 'any' || cat(a.cat)) ? a : null; } catch { return null; }
}
const from = (key) => rankPage(key, esc(cat(key).name), data.week);
// 전화 화면. 손주가 선물을 하나씩 말하고, 할머니는 '이걸로 하자'나 '다른 거 없니?'만 누른다.
const VOICE = { p: 1.9, e: 1.65, t: 1.3, y: 1.1, w: 1 };
const KEY = { yes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>', next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' };
const callList = () => picks(1);
// 선물로 좋은 것을 물은 AI 답의 절반 넘게 나온 선물. scripts/gift-words.mjs가 센다.
const giftNote = (i) => (i.gift && i.gift[0] * 2 >= i.gift[1] ? `<p class="old">선물로 뭐가 좋은지 AI에게 물으면 답 ${i.gift[1]}편 가운데 ${i.gift[0]}편에 나와요.</p>` : '');
// 1위를 말할 때, 같은 또래 선물 가운데 선물로 훨씬 많이 나온 것이 따로 있으면 알려 준다. 서너 편 차이는 우연일 수 있어 뺀다.
function giftBetter(i) {
  const g = i.rank === 1 && data.gift?.find((x) => x.cat === i.cat && x.first.n - x.one.n >= 5);
  const better = g && data.items.find((x) => x.cat === i.cat && x.slug && x.slug === g.first.slug && has(x));
  return better ? `<button class="old" data-open="${esc(better.id)}">AI에게 선물로 물으면 <u>${esc(better.name)}</u> 쪽이 더 많이 나와요. 답 ${g.asked}편 가운데 ${g.first.n}편이에요.</button>` : '';
}
const known = (i) => { const note = giftNote(i) || giftBetter(i); if (note) return note; const o = oldName(i, data.week); return o ? `<p class="old">할머니도 아실지 몰라요. ${o.text}</p>` : i.rank <= 3 && i.stay >= 4 ? `<p class="old">${i.stay}주째 10위 안이에요. 미리 골라도 괜찮아요.</p>` : ''; };
// 2주 전에 알리는 까닭. 숫자는 scripts/trend.mjs가 GenRank.com 주별 순위로 센다.
const whyTwoWeeks = () => data.trend ? `<p class="lead"><a href="/two-weeks/">3위 안 선물은 2주 뒤에도 ${data.trend.topAll}번 가운데 ${data.trend.top}번 10위 안이었어요.</a></p>` : '';
const intro = (n) => (n ? '그럼 이건 어때요?' : '할머니, 저 이거요!');
const talk = (i) => `${i.name}. ${i.desc}`;
// 미리 만든 손주 목소리를 차례로 튼다. 녹음이 없거나 못 틀면 전화기의 음성 합성으로 읽는다.
const player = new Audio();
let turn = 0;
const speaking = (on) => document.body.classList.toggle('speaking', on);
player.onplaying = () => speaking(true);
function hush() { turn++; player.pause(); window.speechSynthesis?.cancel(); speaking(false); }
function read(text) {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR'; u.rate = 0.9; u.pitch = VOICE[S.a.age] ?? 1.6;
  u.onstart = () => speaking(true); u.onend = () => speaking(false);
  speechSynthesis.speak(u);
}
function play(files, text) {
  hush();
  const mine = turn;
  const next = () => {
    if (mine !== turn) return;
    if (!files.length) return speaking(false);
    player.src = `/voice/${files.shift()}.mp3`;
    player.onended = next;
    player.play().catch(() => { if (mine === turn) { turn++; read(text); } });
  };
  next();
}
function say(i, n) {
  const clip = VOICES[i.id];
  const text = `${intro(n)} ${talk(i)}`;
  if (clip?.[1] !== talk(i)) { hush(); return read(text); }
  const kid = 'pe'.includes(S.a.age) ? '-kid' : '';
  play([`${n ? 'next' : 'hello'}${kid}`, `${clip[0]}${kid}`], text);
}
const wideCard = (i, id = '') => `<article class="card flat">${tag(i, true)}<div class="side">${banner(i) || picBox(i)}<div><h2${id}>${esc(i.name)}</h2><p>${esc(i.desc ?? cat(i.cat).hint)}</p>${price(i)}</div></div>${giftNote(i)}</article>`;
// 손주 생일은 이 전화기에 적어 두고, 다시 왔을 때 첫 화면에 남은 날을 보여 준다.
const savedBirth = () => { try { const b = JSON.parse(localStorage.getItem('birth')); return find(AGES, b?.age) && b.d >= 1 && b.d <= DAYS_IN[b.m - 1] ? b : null; } catch { return null; } };
function birthButton() {
  const b = savedBirth();
  if (!b) return undefined;
  const n = daysLeft(b.m, b.d);
  const kidName = `${find(AGES, b.age).name} 손주`;
  if (n > 14) return `<button class="btn pale" data-go="birth">${kidName} 생일까지 ${n}일</button>`;
  return `<button class="btn dark" data-call="${b.age}">${n ? `${kidName} 생일 ${n}일 전! 선물 듣기` : `오늘은 ${kidName} 생일! 선물 듣기`}</button>`;
}
// 다시 온 분께만 보이는 소식: 지난번 고른 선물의 이번 주 순위와, 저장한 손주 또래에 새로 들어온 선물.
const savedPick = () => { try { const p = JSON.parse(localStorage.getItem('picked')); return typeof p?.name === 'string' && p.week ? p : null; } catch { return null; } };
function newsHtml() {
  if (!data) return '';
  const p = savedPick(), old = pickedNews(data, p), age = savedBirth()?.age ?? find(AGES, p?.age)?.id;
  const fresh = age ? freshGifts(data, age) : [];
  if (!old && !fresh.length) return '';
  return `<div class="news">${old ? `<p><b>지난번 고르신 ${esc(p.name)}</b> ${old.text}</p>${old.item ? rankTag(old.item.slug ? itemUrl(old.item.slug) : catUrl(old.item.cat), old.item.rank, esc(cat(old.item.cat).name), data.week) : ''}` : ''}
    ${fresh.length ? `<p><b>이번 주 ${find(AGES, age).name} 선물 ${fresh.length}가지가 새로 들어왔어요</b> ${fresh.slice(0, 2).map((i) => esc(i.name)).join(', ')}</p><button class="btn pale" data-fresh="${age}">새로 들어온 선물 보기</button>` : ''}</div>`;
}
const arrows = '<div class="arrows"><button data-slide="-1" disabled>이전</button><button data-slide="1">다음</button></div>';

const V = {
  start: () => startHtml(newsHtml(), lastKid() ? `<button class="btn pale" data-last>지난번 ${esc(whoText(lastKid()))} 선물 보기</button>` : '', birthButton()),
  missing: () => '<section class="ask"><h1 tabindex="-1">이번 주 목록에 없는 선물이에요</h1><p class="lead">순위가 매주 바뀌어서 빠졌어요. 다른 선물을 골라 보세요.</p><button class="btn" data-go="gender">선물 고르러 가기</button></section>',
  who: () => `<section class="ask"><h1 tabindex="-1">할머니,<br>저 몇 살인지 아시죠?</h1><p class="lead">누르면 손주가 갖고 싶은 선물을 말해요. AI로 만든 목소리예요.</p>
      <ul class="tiles five">${AGES.map((o, i) => `<li><button class="tile" data-call="${o.id}"><span class="face" style="background:${TINTS[(i + 1) % 5]}">${pictureOf('age', o.id, i)}</span><span><b>${o.name}</b><small style="display:block">${o.hint}</small></span></button></li>`).join('')}</ul></section>`,
  call: () => {
    const list = callList();
    const i = list[S.n];
    if (!i) return '<section class="ask"><h1 tabindex="-1">할머니, 이제 다 말했어요!</h1><p class="lead">처음부터 다시 듣거나, 그림으로 골라 보세요.</p><div class="stack"><button class="btn call" data-call-n="0">처음부터 다시 듣기</button><button class="btn pale" data-go="gender">그림으로 고르기</button></div></section>';
    return `<section class="talk"><p class="line"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${find(AGES, S.a.age).name} 손주와 통화 중<small aria-label="선물 ${list.length}가지 중 ${S.n + 1}번째">${S.n + 1} / ${list.length}</small></p>
      <div class="bubble"><p>${intro(S.n)}</p><h1 tabindex="-1">${esc(i.name)}</h1><p>${esc(i.desc)}</p>${known(i)}</div>
      ${holding(kid(), thing(artOf(i), catNo(i) + i.rank))}
      <div class="keys"><button class="btn call" data-take="${esc(i.id)}">${KEY.yes}<span>그래,<br>이걸로 하자</span></button><button class="btn pale" data-call-n="${S.n + 1}">${KEY.next}<span>다른 거<br>없니?</span></button></div><button class="btn plain" data-again>뭐라고? 다시 말해 줘</button>
      ${tag(i, true)}</section>`;
  },
  take: () => {
    const i = find(data.items, S.take);
    return `${PARTNERS[i.id] ? FEE : ''}<section class="ask"><div class="thanks"><div><h1 tabindex="-1">할머니 최고!<br>고마워요</h1><p class="lead">사기 전에 아이 부모에게 물어보세요.</p></div>${holding(kid(), thing(artOf(i), catNo(i) + i.rank))}</div>
      ${wideCard(i)}
      <div class="stack"><button class="btn dark" data-ask="${esc(i.id)}">아이 부모에게 물어보기</button>${shopLink(i)}<button class="btn pale" data-go="birth">생일 2주 전에 알려 줘</button><button class="btn pale" data-shop>같은 또래 선물 모두 보기</button></div></section>`;
  },
  birth: () => {
    const b = S.b;
    if (!b.age) return `<section class="ask"><h1 tabindex="-1">어느 손주 생일이에요?</h1><p class="lead">생일 2주 전에 알려 드릴게요.</p><ul class="tiles five">${AGES.map((o, i) => `<li><button class="tile" data-b="age" data-v="${o.id}"><span class="face" style="background:${TINTS[(i + 1) % 5]}">${pictureOf('age', o.id, i)}</span><span><b>${o.name}</b><small style="display:block">${o.hint}</small></span></button></li>`).join('')}</ul></section>`;
    if (!b.m) return `<section class="ask"><h1 tabindex="-1">생일이 몇 월이에요?</h1><p class="lead">양력 생일로 골라 주세요.</p><div class="nums months">${DAYS_IN.map((_, n) => `<button data-b="m" data-v="${n + 1}">${n + 1}월</button>`).join('')}</div></section>`;
    if (!b.d) return `<section class="ask"><h1 tabindex="-1">${b.m}월 며칠이에요?</h1><p class="lead">양력 생일로 골라 주세요.</p><div class="nums">${Array.from({ length: DAYS_IN[b.m - 1] }, (_, n) => `<button data-b="d" data-v="${n + 1}" aria-label="${n + 1}일">${n + 1}</button>`).join('')}</div></section>`;
    const r = remindOn(b.m, b.d);
    const file = `href="${calFile(b.age, b.m, b.d)}"`;
    const google = `href="${esc(googleUrl(b.age, b.m, b.d))}" target="_blank" rel="noopener"`;
    const android = /Android/.test(navigator.userAgent);
    return `<section class="ask"><h1 tabindex="-1">${b.m}월 ${b.d}일이 생일이군요!</h1><p class="lead">달력에 넣으면 해마다 ${r.m}월 ${r.d}일 오전 10시에 알려 줘요. 알림의 주소를 누르면 손주에게서 또 전화가 와요.</p>
      <div class="when">${portrait(kid(b.age))}<p><b>${daysLeft(b.m, b.d) || '오늘'}${daysLeft(b.m, b.d) ? '일' : ''}</b>${daysLeft(b.m, b.d) ? '남았어요' : '생일이에요'}</p></div>
      <div class="stack"><a class="btn call" ${android ? google : file}>${android ? '구글 달력에 넣기' : '전화기 달력에 넣기'}</a><button class="btn dark" data-call="${b.age}">지금 선물 들어 보기</button><a class="btn pale" ${android ? file : google}>${android ? '다른 달력에 넣기' : '구글 달력에 넣기'}</a><button class="btn plain" data-rebirth>생일 고치기</button></div>${whyTwoWeeks()}</section>`;
  },
  step: (step) => {
    const n = STEPS.indexOf(step);
    const face = step === 'gender' || step === 'age';
    return `<section class="ask"><div class="steps">${STEPS.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}<span>${n + 1} / 5</span></div>
      <h1 tabindex="-1">${TITLE[step]}</h1>
      <ul class="tiles ${{ gender: 'big', age: 'five', group: 'four' }[step] ?? ''}">${optionsFor(step).map((o, i) => `<li class="${o.plain ? 'wide' : ''}"><button class="tile ${S.a[step] === o.id ? 'on' : ''}" data-pick="${esc(o.id)}">${face && !o.plain ? `<span class="face" style="background:${TINTS[(i + 1) % 5]}">${pictureOf(step, o.id, i)}</span>` : pictureOf(step, o.id, i)}<span><b>${esc(o.name)}</b>${o.hint ? `<small style="display:block">${esc(o.hint)}</small>` : ''}</span></button></li>`).join('')}</ul></section>`;
  },
  check: () => `<section class="ask"><h1 tabindex="-1">무엇을 바꿀까요?</h1>
    <ul class="recap">${STEPS.filter((s) => !(s === 'cat' && S.a.group === 'any')).map((s, n) => `<li><span class="pic">${s === 'gender' && S.a.gender === 'x' ? portrait('ef') : pictureOf(s, S.a[s], n)}</span><span><small>${LABEL[s]}</small><b>${esc(find(optionsFor(s), S.a[s])?.name)}</b></span><button class="edit" data-go="${s}" aria-label="${LABEL[s]} 고치기">고치기</button></li>`).join('')}</ul>
    <button class="btn" data-go="shop">선물 보러 가기</button></section>`,
  shop: () => {
    const list = shelves();
    const best = picks();
    const who = whoText(S.a);
    return `${AGE_BANNERS[S.a.age] || list.some((c) => hasPartner(c.key)) ? FEE : ''}<section class="sign"><div><h1 tabindex="-1">${esc(who)}<br>선물 가게</h1><button class="edit" data-go="check">다시 고르기</button></div>${portrait(kid())}</section>
      <nav class="chips" aria-label="선물 종류">${list.map((c, n) => `<button class="chip" data-jump="${esc(c.key)}">${thing(c.key, n)}${esc(c.name)}</button>`).join('')}</nav>
      ${best.length ? `<section class="row"><div class="row-head"><div><h2>먼저 골라 봤어요</h2><p>말씀하신 것에 맞춘 ${best.length}가지</p></div></div><ul class="rail">${best.map((i) => card(i, true)).join('')}</ul>${arrows}</section>` : ''}
      ${ageBanner()}
      ${list.map((c) => `<section class="row" id="row-${esc(c.key)}" data-lazy="${esc(c.key)}"><div class="row-head"><div><h2>${esc(c.name)}</h2><p>${esc(c.hint)}</p>${from(c.key)}</div><button class="more" data-all="${esc(c.key)}" aria-label="${esc(c.name)} 전체 보기">전체 보기</button></div><ul class="rail"></ul>${arrows}</section>`).join('')}`;
  },
  fresh: () => {
    const items = freshGifts(data, S.fresh);
    return `${items.some((i) => PARTNERS[i.id]) ? FEE : ''}<h1 tabindex="-1">이번 주 새로 들어온<br>${find(AGES, S.fresh).name} 선물</h1><p class="lead">지난주에는 10위 밖이었다가 이번 주에 10위 안으로 들어온 선물이에요.</p><ul class="grid">${items.map((i) => card(i, true)).join('')}</ul><div class="stack"><button class="btn call" data-call="${S.fresh}">손주에게 선물 들어 보기</button></div>`;
  },
  all: () => {
    const items = data.items.filter((i) => i.cat === S.all);
    return `${hasPartner(S.all) ? FEE : ''}<h1 tabindex="-1">${esc(cat(S.all).name)}</h1><p class="lead">1위부터 ${items.length}위까지 모두 보여 드려요.</p>${from(S.all)}<ul class="grid">${items.map((i) => card(i)).join('')}</ul>`;
  },
  ask: () => {
    const i = find(data.items, S.ask);
    const day = find(DAYS, S.askDay);
    return `${PARTNERS[i.id] ? FEE : ''}<section class="ask"><h1 tabindex="-1">할머니, 할아버지가 물어보세요</h1><p class="lead">${day && day.id !== 'any' ? `${esc(day.name)} 선물로 ` : ''}이걸 주고 싶으시대요.</p>
      ${wideCard(i)}
      <div class="stack"><button class="btn" data-reply="아직 없어요. 좋아할 거예요!">없어요, 좋아할 거예요</button><button class="btn dark" data-reply="그건 이미 있어요. 다른 걸로 부탁드려요.">이미 있어요</button><button class="btn pale" data-reply="다른 게 더 좋을 것 같아요.">다른 게 좋겠어요</button></div></section>`;
  },
};

const lazy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  lazy.unobserve(e.target);
  e.target.querySelector('.rail').innerHTML = data.items.filter((i) => i.cat === e.target.dataset.lazy).map((i) => card(i)).join('');
  syncArrows(e.target.querySelector('.rail'));
}), { rootMargin: '700px' });

function render(focus = true) {
  hush();
  sheet.close();
  lazy.disconnect();
  document.body.dataset.view = S.view;
  if (S.view === 'shop') try { localStorage.setItem('last', JSON.stringify(S.a)); } catch { /* 저장을 막은 전화기에서는 다시 보기만 빠진다 */ }
  if (S.view === 'take') { const i = find(data.items, S.take); try { localStorage.setItem('picked', JSON.stringify({ id: i.id, name: i.name, rank: i.rank, week: data.week, age: S.a.age })); } catch { /* 저장을 막은 전화기에서는 지난번 선물 소식만 빠진다 */ } }
  if (S.view === 'birth' && S.b.d) try { localStorage.setItem('birth', JSON.stringify(S.b)); } catch { /* 저장을 막은 전화기에서는 남은 날 보기만 빠진다 */ }
  app.innerHTML = STEPS.includes(S.view) ? V.step(S.view) : V[S.view]();
  app.querySelectorAll('[data-lazy]').forEach((x) => lazy.observe(x));
  $('#dock').hidden = S.view !== 'shop' && S.view !== 'all';
  $('#back').hidden = S.view === 'start' || S.view === 'ask';
  app.querySelectorAll('.row:not([data-lazy]) .rail').forEach(syncArrows);
  scrollTo(0, S.y ?? 0);
  if (focus) app.querySelector('h1')?.focus({ preventScroll: true });
  if (S.view === 'call' && focus) { const i = callList()[S.n]; if (i) say(i, S.n); }
  if (S.view === 'who' && focus) play(['ring-kid'], '할머니, 저예요! 갖고 싶은 거 있어요.');
}
const sheet = $('#sheet');
// 가는 길의 상품 줄이 그때 채워지며 높이가 바뀌므로, 자리를 잡은 뒤 한 번 더 맞춘다.
function jumpTo(key) {
  const move = () => document.getElementById(`row-${key}`)?.scrollIntoView();
  move();
  requestAnimationFrame(() => requestAnimationFrame(move));
  setTimeout(move, 150);
}
function openKinds() {
  const list = shelves();
  sheet.innerHTML = `<div class="info"><h2 id="sheet-name">어떤 걸 볼까요?</h2><ul class="kinds">${list.map((c, n) => `<li><button data-kind="${esc(c.key)}">${thing(c.key, n)}${esc(c.name)}</button></li>`).join('')}</ul><button class="btn pale" data-close>닫기</button></div>`;
  history.pushState({ ...S, y: scrollY, sheet: 'kinds' }, '');
  sheet.showModal();
}
function openSheet(id) {
  const i = find(data.items, id);
  sheet.innerHTML = `${PARTNERS[i.id] ? FEE : ''}${wideCard(i, ' id="sheet-name" tabindex="-1" autofocus')}<div class="info">
    ${shopLink(i)}<button class="btn dark" data-ask="${esc(i.id)}">아이 부모에게 물어보기</button><button class="btn pale" data-close>닫기</button></div>`;
  history.pushState({ ...S, sheet: id }, '');
  sheet.showModal();
}
// 닫기, 바깥 누르기, Esc 모두 뒤로 가기 하나로 처리한다.
const closeSheet = () => { if (history.state?.sheet) history.back(); else sheet.close(); };
sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
const syncArrows = (rail) => {
  const [prev, next] = rail.parentElement.querySelectorAll('[data-slide]');
  if (!prev) return;
  prev.disabled = rail.scrollLeft < 8;
  next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
};
document.addEventListener('scroll', (e) => { if (e.target.classList?.contains('rail')) syncArrows(e.target); }, true);

function go(view, patchState = {}) {
  // 돌아왔을 때 보던 자리로 가도록 지금 위치를 남긴다.
  history.replaceState({ ...S, y: scrollY }, '');
  S = { ...S, y: 0, ...patchState, view };
  history.pushState(S, '');
  render();
}
function ring(age) {
  navigator.vibrate?.(60);
  go('call', { n: 0, a: { gender: 'x', age, group: 'any', cat: 'any', day: 'any' } });
}
function toast(t) {
  const el = $('#toast');
  el.textContent = t; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 6000);
}
async function send(text, url) {
  if (navigator.share) {
    try { await navigator.share(url ? { text, url } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const all = url ? `${text}\n${url}` : text;
  try { await navigator.clipboard.writeText(all); toast('글을 복사했어요. 카카오톡 대화창을 길게 눌러 붙여 넣어 주세요.'); } catch { prompt('아래 글을 복사해서 보내 주세요.', all); }
}
function pick(id) {
  const step = S.view;
  const a = { ...S.a, [step]: id };
  // 앞의 답이 바뀌면 거기에 달린 뒤의 답은 지운다.
  if (step === 'age' && S.a.age !== id) { delete a.group; delete a.cat; }
  if (step === 'group' && S.a.group !== id) { delete a.cat; }
  if (step === 'group' && id === 'any') a.cat = 'any';
  const next = STEPS.find((s) => !a[s]);
  go(next ?? 'shop', { a });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'back') return history.back();
  if (b.id === 'read') {
    if (!window.speechSynthesis) return toast('이 전화기에서는 소리로 읽을 수 없어요.');
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    hush();
    const parts = [...app.querySelectorAll('h1,.lead,.tile,.recap span:not(.pic),.row h2,.hero .btn,.ask > .btn,.stack .btn')].map((x) => x.innerText.replace(/\n/g, ', '));
    const u = new SpeechSynthesisUtterance(parts.join('. '));
    u.lang = 'ko-KR'; u.rate = 0.85;
    return speechSynthesis.speak(u);
  }
  const d = b.dataset;
  if (!data) return toast(MESSAGES.waiting);
  if ('last' in d) return go('shop', { a: lastKid() });
  if (d.call) return ring(d.call);
  if (d.callN) return go('call', { n: Number(d.callN) });
  if (d.fresh) return go('fresh', { fresh: d.fresh });
  if ('again' in d) return say(callList()[S.n], S.n);
  if (d.take) return go('take', { take: d.take });
  if ('shop' in d) return go('shop');
  if (d.pick) return pick(d.pick);
  if (d.open) return openSheet(d.open);
  if ('close' in d) return closeSheet();
  if ('kinds' in d) return openKinds();
  if ('top' in d) return scrollTo({ top: 0, behavior: 'smooth' });
  if (d.kind) {
    addEventListener('popstate', () => setTimeout(() => (S.view === 'shop' ? jumpTo(d.kind) : go('all', { all: d.kind }))), { once: true });
    return closeSheet();
  }
  if (d.all) return go('all', { all: d.all });
  if (d.jump) return jumpTo(d.jump);
  if (d.slide) { const r = b.closest('.row').querySelector('.rail'); return r.scrollBy({ left: d.slide * Math.max(250, r.clientWidth * 0.8), behavior: 'smooth' }); }
  if (d.b) return go('birth', { b: { ...S.b, [d.b]: d.b === 'age' ? d.v : Number(d.v) } });
  if ('rebirth' in d) return go('birth', { b: {} });
  if (d.go === 'birth') return go('birth', { b: S.view === 'take' ? { age: S.a.age } : savedBirth() ?? {} });
  if (d.go === 'who' && S.kid) return ring(S.kid);
  if (d.go) return go(d.go);
  if (d.ask) {
    const i = find(data.items, d.ask);
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('ask', i.id);
    if (S.a.day) u.searchParams.set('day', S.a.day);
    return send(`${i.name}, 우리 손주가 이미 갖고 있니? 눌러서 답해 다오.`, u.href);
  }
  if (d.reply) { const i = find(data.items, S.ask); return send(`[${i.name}] ${d.reply}`); }
});
addEventListener('popstate', (e) => {
  if (!e.state?.view) return;
  if (sheet.open) return sheet.close();
  if (e.state.sheet) return history.back(); // 닫은 상품 창으로 '앞으로' 간 경우
  S = e.state;
  render();
});

history.scrollRestoration = 'manual';
try {
  data = await loadGifts(toast);
  $('#week').textContent = `(${data.week.replace(/-0?/g, '.')} 주간)`;
  const q = new URLSearchParams(location.search);
  if (find(data.items, q.get('ask'))) S = { ...S, view: 'ask', ask: q.get('ask'), askDay: q.get('day') };
  else if (q.has('ask')) S = { ...S, view: 'missing' };
  else if (find(AGES, q.get('call'))) S = { ...S, kid: q.get('call') }; // 달력 알림에서 온 경우
  else if (find(AGES, q.get('age'))) S = { ...S, view: 'gender', a: { age: q.get('age') } };
  history.replaceState(S, '');
  render(false);
} catch (err) {
  console.error(err);
  const [title, text] = MESSAGES[err.kind] ?? MESSAGES.server;
  document.body.dataset.view = 'error';
  app.innerHTML = `<h1>${title}</h1><p class="lead">${text}</p><a class="btn" href="">다시 불러오기</a>`;
}
