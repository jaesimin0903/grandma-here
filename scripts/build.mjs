// public/data.json으로 첫 화면 HTML과 종류별, 상품별, 나이별 페이지, sitemap.xml을 만든다. 실행: npm run build
import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import { sprite, artOf, thing, portrait, TINTS } from '../public/art.js';
import { PARTNERS, PRICE_DATE } from '../public/partners.js';
import { validate } from './validate.mjs';
import { oldName } from '../public/years.js';
import { startHtml, weekText, catUrl, itemUrl, rankTag, rankPage } from '../public/start.js';
import { freshGifts } from '../public/week.js';
import { DAYS_IN, calFile, icsText } from '../public/birthday.js';

const SITE = 'https://grandma-here.vercel.app';
const pub = (p) => new URL(`../public/${p}`, import.meta.url);
const data = validate(JSON.parse(await readFile(pub('data.json'), 'utf8')));
const facts = JSON.parse(await readFile(new URL('../data/facts.json', import.meta.url), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const week = weekText(data.week);
const AGES = [['p', '유치원생', '3살 ~ 6살'], ['e', '초등학생', '7살 ~ 12살'], ['t', '중학생, 고등학생', '13살 ~ 18살'], ['y', '20대', '대학생, 사회 초년생'], ['w', '30대', '다 큰 손주']];
const itemsOf = (key) => data.items.filter((i) => i.cat === key);
const written = data.items.filter((i) => i.desc && i.slug);
const pathOf = (i) => `/g/${i.cat}/${encodeURIComponent(i.slug.normalize('NFC'))}/`;
const FEE = '<p class="fee">이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>';
const symbols = (html) => { const ids = new Set([...html.matchAll(/href="#(a-[^"]+)"/g)].map((m) => m[1])); return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[...sprite().matchAll(/<symbol id="([^"]+)"[\s\S]*?<\/symbol>/g)].filter((m) => ids.has(m[1])).map((m) => m[0]).join('')}</svg>`; };
const exists = (p) => access(pub(p)).then(() => true, () => false);
const home = await readFile(pub('index.html'), 'utf8');
const icon = home.match(/<link rel="icon"[^>]*>/)[0];
const font = home.match(/<link rel="stylesheet" href="https:[^>]*>/)[0];
const urls = ['/'];

async function page(path, { title, desc, image, body, view = 'all' }) {
  urls.push(path);
  const og = `${SITE}/og/${(await exists(`og/${image}.jpg`)) ? image : 'home'}.jpg`;
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} | 할머니 이거요!</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFBF3">
${icon}
${font}
<link rel="stylesheet" href="/style.css">
</head>
<body data-view="${view}">
${symbols(body)}
<header class="top"><a class="brand" href="/">할머니 이거요!</a></header>
<main>${body}</main>
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (${data.week.replace(/-0?/g, '.')} 주간)</p><p>순위는 AI 답변에 자주 나온 차례예요. 판매량이나 품질 순위가 아니에요.</p><p>손주 목소리: elevenlabs.io (AI 음성)</p></footer>
<script type="module" src="/page.js"></script>
</body>
</html>
`;
  const dir = pub(`${decodeURIComponent(path).slice(1)}`);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('index.html', dir), html);
}

for (const d of ['g/', 'age/', 'why/', 'two-weeks/', 'gift/', 'cal/']) await rm(pub(d), { recursive: true, force: true });
const jobs = [];
const rankLink = (i) => rankTag(itemUrl(i.slug), i.rank, esc(data.categories.find((c) => c.key === i.cat).name), data.week);
const giftRow = (i) => `<li><a href="${pathOf(i)}"><span class="mini" style="background:${TINTS[i.rank % 5]}">${thing(artOf(i), i.rank)}</span><span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></span></a>${rankLink(i)}</li>`;

for (const c of data.categories) {
  const items = itemsOf(c.key);
  const known = items.filter((i) => i.desc && i.slug);
  jobs.push(page(`/g/${c.key}/`, {
    title: `손주 선물 ${c.name}: ${known.slice(0, 3).map((i) => i.name).join(', ')}`,
    desc: `손주에게 줄 ${c.name}, 무엇이 있는지 쉬운 말로 알려 드려요. ${c.hint}. ${known.slice(0, 4).map((i) => i.name).join(', ')} 등 ${items.length}가지.`,
    image: c.key,
    body: `<h1>손주 선물, ${esc(c.name)}</h1><p class="lead">${esc(c.hint)}</p>${rankPage(c.key, esc(c.name), data.week)}
<a class="btn" href="/">우리 손주에게 맞춰 고르기</a>
<h2 class="sub">쉬운 말로 풀어 봤어요</h2><ul class="gifts">${known.map(giftRow).join('')}</ul>
<h2 class="sub">1위부터 ${items.length}위까지</h2><ol class="ranks">${items.map((i) => `<li value="${i.rank}">${i.slug ? `<a href="${itemUrl(i.slug)}" target="_blank" rel="noopener">${esc(i.name)}</a>` : esc(i.name)}</li>`).join('')}</ol>`,
  }));
}
for (const i of written) {
  const c = data.categories.find((x) => x.key === i.cat);
  const p = PARTNERS[i.id];
  const who = AGES.filter(([id]) => i.ages?.includes(id)).map((a) => a[1]).join(', ');
  const others = written.filter((x) => x.cat === i.cat && x !== i && [...i.ages].some((a) => x.ages.includes(a))).slice(0, 4);
  jobs.push(page(pathOf(i), {
    title: `${i.name}, 손주 선물로 어떨까요?`,
    desc: `${i.name}: ${i.desc} ${who} 손주에게 어울려요. 이미 있는지 아이 부모에게 바로 물어볼 수 있어요.`,
    image: `i/${i.cat}`,
    body: `${p ? FEE : ''}<article class="one">${p?.banner ? `<div class="banner"><iframe src="${esc(p.banner)}" title="${esc(i.name)} 쿠팡 상품" width="120" height="240" loading="lazy" scrolling="no" referrerpolicy="unsafe-url"></iframe></div>` : `<div class="pic-box" style="background:${TINTS[i.rank % 5]}">${thing(artOf(i), i.rank)}</div>`}
<p class="crumb"><a href="/g/${c.key}/">${esc(c.name)}</a></p><h1>${esc(i.name)}</h1><p class="lead">${esc(i.desc)}</p>
<p>${esc(who)} 손주에게 어울려요. ${esc(c.hint)}.</p>${p?.price ? `<p class="price">약 ${p.price.toLocaleString('ko-KR')}원<small>${PRICE_DATE} 기준</small></p>` : ''}
<div class="stack"><button class="btn dark" data-ask="${esc(i.id)}" data-name="${esc(i.name)}">아이 부모에게 물어보기</button><a class="btn" href="${esc(p?.url ?? `https://www.coupang.com/np/search?q=${encodeURIComponent(i.name)}`)}" target="_blank" rel="noopener${p?.url ? ' sponsored' : ''}">쿠팡에서 보기</a></div>${rankLink(i)}</article>
${others.length ? `<h2 class="sub">비슷한 나이에 주는 다른 ${esc(c.name)}</h2><ul class="gifts">${others.map(giftRow).join('')}</ul>` : ''}`,
  }));
}
for (const [id, name, hint] of AGES) {
  const cats = data.categories.filter((c) => c.ages.includes(id));
  jobs.push(page(`/age/${id}/`, {
    title: `${name} 손주 선물`, image: `age-${id}`,
    desc: `${name}(${hint}) 손주에게 줄 선물을 종류별로 모았어요. ${cats.slice(0, 5).map((c) => c.name).join(', ')} 등 ${cats.length}가지 종류.`,
    body: `<section class="sign"><div><h1>${esc(name)}<br>손주 선물</h1></div>${portrait(`${id}f`)}</section><a class="btn" href="/?age=${id}">우리 손주에게 맞춰 고르기</a>
${cats.map((c) => `<h2 class="sub">${esc(c.name)}</h2>${rankPage(c.key, esc(c.name), data.week)}<ul class="gifts">${written.filter((i) => i.cat === c.key && i.ages.includes(id)).slice(0, 4).map(giftRow).join('')}</ul>`).join('')}`,
  }));
}
const tops = data.categories.map((c) => { const i = itemsOf(c.key)[0]; return { c, i, o: oldName(i, data.week) }; });
const old = tops.filter((t) => t.o).sort((a, b) => a.o.year - b.o.year);
const oldTitle = `요즘 손주 선물 1위, ${tops.length}개 가운데 ${old.length}개는 40년 넘은 이름`;
const fresh = [...new Set(old.filter((t) => t.o.fresh).map((t) => t.i.name))];
jobs.push(page('/why/', {
  title: oldTitle, image: 'why',
  desc: `${old.slice(-6).map((t) => `${t.i.name} ${t.o.year}년`).join(', ')}. 요즘 AI가 추천하는 선물 1위에는 할머니도 아실 이름이 많아요. 해마다 출처를 달았어요.`,
  body: `<h1>요즘 손주 선물 1위,<br>${old.length}개는 40년 넘은 이름</h1>
<p class="lead">선물 종류 ${tops.length}개의 1위를 찾아봤더니 ${old.length}개가 40년 넘은 이름이었어요. 요즘 것이라고 다 낯설지는 않아요.</p>
<ul class="old-list">${old.map(({ c, i, o }) => `<li><b>${o.year}</b><span><strong>${esc(i.name)}</strong><small>${o.text}${o.fresh ? ' 상품은 새로 나온 것이에요.' : ''}</small><span class="srcs"><a href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${esc(c.name)} 1위</a> <a href="${esc(o.source)}" target="_blank" rel="noopener">연도 출처</a> <span>${week}</span></span></span></li>`).join('')}</ul>
<h2 class="sub">레고를 추천한 AI 답에는 이 말이 없었어요</h2><p>“${esc(facts.lego.question)}”라고 물은 답이에요.</p>
<blockquote>${esc(facts.lego.quote)}<cite>${esc(facts.lego.model)}, <a href="https://www.genrank.com/ko-kr/q/${facts.lego.slug}" target="_blank" rel="noopener">GenRank.com 답변 원문</a></cite></blockquote>
<p>우리가 읽은 답 ${facts.answers.toLocaleString('ko-KR')}편 가운데 레고를 말한 답은 ${facts.lego.answers}편이에요. 레고가 언제 시작했는지 알려 준 답은 ${facts.lego.withYear}편이었어요. 할머니, 할아버지라는 말이 나온 답은 ${facts.grandparents}편인데 모두 인형이나 책, 옷 이야기였고, 할머니가 주는 선물 이야기는 없었어요. 답 하나는 평균 ${facts.averageChars.toLocaleString('ko-KR')}자였어요. 여기서는 손주가 전화로 한 번에 하나씩, 짧게 말해요.</p><a class="btn" href="/">전화 받으러 가기</a>
<h2 class="sub">이렇게 셌어요</h2><p>1위는 GenRank.com이 ${week}에 측정한 순위예요. AI 답변에 가장 자주 나왔다는 뜻이고 가장 많이 팔렸다는 뜻은 아니에요. 해는 상품 이름에 든 회사, 만년필, 이야기가 시작된 해예요.${fresh.length ? ` ${fresh.map(esc).join(', ')}처럼 회사는 오래됐지만 상품은 새것인 이름도 ${old.filter((t) => t.o.fresh).length}개 들어 있어요.` : ''} 출처를 찾지 못한 이름은 세지 않았어요.</p>
<p>AI 답은 ${weekText(facts.week)}에 측정한 질문 ${facts.questions}개의 답 ${facts.answers.toLocaleString('ko-KR')}편을 읽었어요. 우리가 다루는 종류 25개의 우리말 질문 모두예요. <a href="https://github.com/jaesimin0903/grandma-here/blob/main/public/years.js">연도와 출처</a>, <a href="https://github.com/jaesimin0903/grandma-here/blob/main/scripts/count-answers.mjs">세는 코드</a></p>`,
}));
// 생일 2주 전에 골라도 될까. scripts/trend.mjs가 GenRank.com 주별 순위를 세어 data.json의 trend에 넣어 둔 것.
const t = data.trend, pct = (a, b) => Math.floor((a / b) * 100);
if (t) {
  const changed = t.firstAll - t.first;
  const bar = (n, all, name, cls) => `<li><span>${name}</span><b>100개 가운데 ${pct(n, all)}개</b><i class="${cls}"><i style="width:${pct(n, all)}%"></i></i><small>${all.toLocaleString('ko-KR')}번 가운데 ${n.toLocaleString('ko-KR')}번</small></li>`;
  jobs.push(page('/two-weeks/', {
    title: '생일 2주 전에 골라도 괜찮을까? 3위 안이면 괜찮아요', image: 'two-weeks',
    desc: `손주 선물 종류 ${data.categories.length}개의 주별 순위를 세어 보니, 3위 안 선물은 ${t.topAll}번 가운데 ${t.top}번 2주 뒤에도 10위 안이었어요.`,
    body: `<h1>생일 2주 전에 골라도<br>괜찮을까요?</h1>
<p class="lead"><b>3위 안에서 고르면 괜찮아요.</b> 1위 자리는 ${t.firstAll}번 가운데 ${changed}번이나 바뀌었지만, 3위 안 선물은 거의 다 2주 뒤에도 10위 안에 있었어요.</p>
<h2 class="sub">2주 뒤에도 10위 안에 있던 선물</h2>
<ul class="bars">${bar(t.top, t.topAll, '1위부터 3위에서 고르면', 'hi')}${bar(t.next, t.nextAll, '4위부터 10위에서 고르면', '')}</ul>
<p><a href="/">할머니 이거요!</a>는 손주 생일 2주 전에 알려 드려요. 그때 골라도 너무 이르지 않아요.</p><a class="btn" href="/">전화 받으러 가기</a>
<h2 class="sub">지금 3위 안 선물, 몇 주째일까요?</h2><p>10위 안에 이어서 있었던 주예요.</p>
<ul class="old-list">${data.categories.map((c) => `<li class="col"><strong>${esc(c.name)}</strong>${itemsOf(c.key).slice(0, 3).map((i) => `<small>${i.rank}위 ${i.slug ? `<a href="${itemUrl(i.slug)}" target="_blank" rel="noopener">${esc(i.name)}</a>` : esc(i.name)}, ${i.stay > 1 ? `${i.stay}주째` : '이번 주 새로'}</small>`).join('')}<span class="srcs"><a href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${esc(c.name)} 순위</a> <span>${week}</span></span></li>`).join('')}</ul>
${t.gone.length ? `<h2 class="sub">예외도 있었어요</h2><p>3위 안이었는데 2주 뒤 10위 밖으로 나간 것은 ${t.gone.length}번이에요.</p><ul class="old-list">${t.gone.map((g) => `<li class="col"><strong>${esc(g.name)}</strong><small>${weekText(g.from)} ${g.rank}위 → ${weekText(g.to)} ${g.rankTo ? `${g.rankTo}위` : '순위 밖'}</small><span class="srcs"><a href="${g.slug ? itemUrl(g.slug) : catUrl(g.cat)}" target="_blank" rel="noopener">GenRank.com에서 보기</a></span></li>`).join('')}</ul>` : ''}
<h2 class="sub">이렇게 셌어요</h2><p>GenRank.com의 주별 순위를 2주 간격으로 짝지었어요. 종류 ${data.categories.length}개의 10위까지가 모두 있는 주만 써서 ${weekText(t.weeks[0].from)}부터 ${weekText(t.weeks.at(-1).to)}까지 ${t.weeks.length}쌍이에요.</p>
<table><caption>출발한 주마다 센 수</caption><tr><th>고른 주</th><th>2주 뒤</th><th>1~3위가 남음</th><th>1위가 그대로</th></tr>${t.weeks.map((w) => `<tr><td>${weekText(w.from).slice(0, -2)}</td><td>${weekText(w.to).slice(0, -2)}</td><td>${w.top} / ${w.topAll}</td><td>${w.first} / ${w.firstAll}</td></tr>`).join('')}</table>
<p>GenRank.com은 최근 4주 답변으로 순위를 매겨서 2주 간격이면 답변이 겹쳐요. ${t.wide ? `겹치지 않게 5주 간격으로 세어도 1~3위는 ${pct(t.wide.top, t.wide.topAll)}%, 4~10위는 ${pct(t.wide.next, t.wide.nextAll)}%가 10위 안에 남았어요. ` : ''}이 기간에 GenRank.com이 순위를 매기는 방법도 몇 번 바뀌었어요. 순위는 AI 답변에 자주 나온 차례이고, 앞으로도 꼭 그렇다는 뜻은 아니에요. <a href="https://github.com/jaesimin0903/grandma-here/blob/main/scripts/trend.mjs">세는 코드</a></p>`,
  }));
}
// 순위 1위가 선물로도 1등일까. scripts/gift-words.mjs가 GenRank.com 질문의 답을 세어 data.json의 gift에 넣어 둔 것.
const g = data.gift, turned = g?.filter((x) => x.first.n > x.one.n) ?? [], lead = turned[0];
const qUrl = (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
const nameLink = (x, cat) => `<a href="${x.slug ? itemUrl(x.slug) : catUrl(cat)}" target="_blank" rel="noopener">${esc(x.name)}</a>`;
if (lead) {
  const c = (key) => data.categories.find((x) => x.key === key);
  const bar = (label, n, all, cls, url) => `<li><span>${label}</span><b>${all}편 가운데 ${n}편</b><i class="${cls}"><i style="width:${Math.round((n / all) * 100)}%"></i></i><small><a href="${url}" target="_blank" rel="noopener">GenRank.com 질문과 답</a></small></li>`;
  jobs.push(page('/gift/', {
    title: `순위 1위는 ${lead.one.name}, 선물 1등은 ${lead.first.name}`, image: 'gift',
    desc: `선물로 좋은 것을 물은 질문 ${g.length}개를 세어 보니, ${turned.length}개에서 그 종류의 1위가 아닌 이름이 가장 많이 나왔어요. ${esc(c(lead.cat).name)}은 1위 ${lead.one.name}가 ${lead.one.n}편, ${lead.first.name}가 ${lead.first.n}편이에요.`,
    body: `<h1>순위 1위가<br>선물 1등은 아니에요</h1>
<p class="lead">AI에게 선물로 좋은 것을 물은 질문 ${g.length}개를 찾아 세었어요. <b>${turned.length}개에서 그 종류의 1위보다 더 많이 나온 이름이 따로 있었어요.</b></p>
<h2 class="sub">${esc(c(lead.cat).name)}: “${esc(lead.text)}”</h2>
<ul class="bars">${bar(`${esc(lead.first.name)}${lead.first.rank ? ` (전체 순위 ${lead.first.rank}위)` : ''}`, lead.first.n, lead.asked, 'hi', qUrl(lead.slug))}${bar(`${esc(lead.one.name)} (전체 순위 1위)`, lead.one.n, lead.asked, '', qUrl(lead.slug))}${lead.thrifty ? bar(`“${esc(lead.thrifty.text)}”라고 물었을 때 ${esc(lead.first.name)}`, lead.thrifty.n, lead.thrifty.asked, '', qUrl(lead.thrifty.slug)) : ''}</ul>
<p>순위는 싸고 좋은 것, 매일 쓰는 것을 물은 답까지 모두 합친 차례예요. 그래서 1위만 보고 사면 선물로 많이 권하는 것을 놓칠 수 있어요. 손주와 통화할 때 선물로 많이 나온 것은 따로 알려 드려요.</p><a class="btn" href="/">전화 받으러 가기</a>
<h2 class="sub">선물로 가장 많이 나온 이름</h2>
<ul class="old-list">${g.map((x) => `<li class="col"><strong>${esc(c(x.cat).name)}: ${esc(x.first.name)}</strong><small>선물로 물으면 답 ${x.asked}편 가운데 ${x.first.n}편${x.first.rank === 1 ? '. 순위도 1위예요.' : `. 순위 1위 ${nameLink(x.one, x.cat)} ${x.one.n}편`}</small>${x.thrifty ? `<small>싸고 좋은 것을 물으면 ${x.thrifty.asked}편 가운데 ${x.thrifty.n}편</small>` : ''}<span class="srcs">${x.first.slug ? `<a href="${itemUrl(x.first.slug)}" target="_blank" rel="noopener">GenRank.com ${esc(x.first.name)}</a> ` : ''}<a href="${qUrl(x.slug)}" target="_blank" rel="noopener">“${esc(x.text)}”</a> <span>${weekText(x.from)} ~ ${weekText(x.to)}</span></span></li>`).join('')}</ul>
<h2 class="sub">이미 있는지 물어보라는 답은 ${facts.answers.toLocaleString('ko-KR')}편 가운데 ${facts.askParents.answers}편</h2><p>이미 있는 것을 또 사면 아깝잖아요. 그런데 선물 종류 ${data.categories.length}개의 답에서 찾아보니, 부모에게 미리 물어보라고 한 답은 이것뿐이었어요.</p>
<blockquote>${esc(facts.askParents.quote)}<cite>${esc(facts.askParents.model)}, <a href="${qUrl(facts.askParents.slug)}" target="_blank" rel="noopener">GenRank.com 답변 원문</a></cite></blockquote><p>그래서 여기서는 선물을 고르면 아이 부모에게 바로 물어볼 수 있어요.</p>
<h2 class="sub">이렇게 셌어요</h2><p>GenRank.com이 우리말로 묻는 질문에서 ‘선물’이 든 것을 모두 골랐어요. AI 6가지가 최근 4주 동안 한 답에 이름이 나온 횟수예요.</p>
<p>질문이 종류보다 좁은 것도 있어요. 아이 옷은 아기 옷을, 모자와 소품은 실크 스카프를 물었어요. 그래서 ‘선물’이라는 말 하나 때문에 바뀌었다고는 말할 수 없어요. 답이 ${Math.max(...g.map((x) => x.asked))}편씩이라 두세 편 차이는 우연일 수 있어요. 많이 나왔다고 더 좋은 물건이라는 뜻도 아니에요.</p>
<p>부모에게 물어보라는 답은 ${weekText(facts.week)}에 측정한 질문 ${facts.questions}개의 답에서 찾았어요. <a href="https://github.com/jaesimin0903/grandma-here/blob/main/scripts/gift-words.mjs">선물 답을 세는 코드</a>, <a href="https://github.com/jaesimin0903/grandma-here/blob/main/scripts/count-answers.mjs">답을 읽는 코드</a></p>`,
  }));
}
await Promise.all(jobs);
await mkdir(pub('cal/'), { recursive: true });
for (const [age] of AGES) for (const [m, days] of DAYS_IN.entries()) await Promise.all(Array.from({ length: days }, (_, d) => writeFile(pub(calFile(age, m + 1, d + 1).slice(1)), icsText(age, m + 1, d + 1))));

// 첫 화면 HTML에도 실제 순위를 넣는다. 나이마다 종류가 다른 선물 세 가지.
const ageGifts = (id) => {
  const seen = new Set();
  return written.filter((i) => i.ages.includes(id)).sort((a, b) => a.rank - b.rank).filter((i) => !seen.has(i.cat) && seen.add(i.cat)).slice(0, 3);
};
const said = (i) => { const c = data.categories.find((x) => x.key === i.cat); return `<li><a class="what" href="${pathOf(i)}"><span class="mini" style="background:${TINTS[i.rank % 5]}">${thing(artOf(i), i.rank)}</span><span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></span></a>${rankTag(catUrl(c.key), i.rank, esc(c.name), data.week)}</li>`; };
// 첫 화면의 이름마다 그 순위가 나온 GenRank.com 상품 페이지를 바로 건다.
const srcLink = (i, text = '') => `<a href="${i.slug ? itemUrl(i.slug) : catUrl(i.cat)}" target="_blank" rel="noopener">${esc(i.name)}</a>${text}`;
const catName = (i) => esc(data.categories.find((c) => c.key === i.cat).name);
const freshAll = freshGifts(data);
const seenCat = new Set();
const freshTop = freshAll.filter((i) => !seenCat.has(i.cat) && seenCat.add(i.cat)).slice(0, 6);
const freshHtml = freshTop.length ? `<h2>이번 주 새로 들어온 선물 ${freshAll.length}가지</h2><p>지난주에는 10위 밖이었어요. 순위는 매주 바뀌어요.</p><ul class="tops">${freshTop.map((i) => `<li><b>${esc(i.name)}</b>${rankTag(i.slug ? itemUrl(i.slug) : catUrl(i.cat), i.rank, catName(i), data.week)}</li>`).join('')}</ul>` : '';
const more = `<section id="more">${lead ? `<div class="fact"><b>순위 1위가<br>선물 1등은 아니에요</b><span>${esc(data.categories.find((c) => c.key === lead.cat).name)} 1위는 ${nameLink(lead.one, lead.cat)}인데, 선물로 좋은 것을 물으면 AI 답 ${lead.asked}편 가운데 ${lead.one.n}편에만 나와요. ${nameLink(lead.first, lead.cat)}는 ${lead.first.n}편에 나와요. 선물 질문 ${g.length}개 가운데 ${turned.length}개가 이랬어요.</span><a class="how" href="/gift/">다른 선물도 보기</a></div>` : ''}${t ? `<div class="fact"><b>생일 2주 전에<br>골라도 괜찮아요</b><span>1위는 ${t.firstAll}번 가운데 ${t.firstAll - t.first}번 바뀌었지만, 3위 안 선물은 ${t.topAll}번 가운데 ${t.top}번 2주 뒤에도 10위 안이었어요. <a href="${catUrl(data.categories[0].key)}" target="_blank" rel="noopener">GenRank.com 주별 순위</a>로 셌어요.</span><a class="how" href="/two-weeks/">어떻게 셌는지 보기</a></div>` : ''}<div class="fact"><b>요즘 손주 선물 1위,<br>${old.length}개는 40년 넘은 이름</b><span>${old.filter((t) => !t.o.fresh && t.c.ages.includes('e')).slice(-4).map((t) => srcLink(t.i, ` ${t.o.year}년`)).join(', ')}. 선물 종류 ${tops.length}개의 1위를 찾아봤더니 할머니도 아실 이름이 많았어요.</span><a class="how" href="/why/">40년 넘은 이름 모두 보기</a></div>
${freshHtml}
<h2>이번 주 손주가 말할 선물</h2>${AGES.map(([id, n, hint]) => `<section class="said"><h3>${portrait(`${id}f`)}<a href="/age/${id}/">${n}<small>${hint}</small></a></h3><ul>${ageGifts(id).map(said).join('')}</ul></section>`).join('')}
<h2>종류마다 1위는</h2><ul class="tops">${data.categories.map((c) => { const i = itemsOf(c.key)[0]; return `<li><a href="/g/${c.key}/">${esc(c.name)}</a> <b>${esc(i.name)}</b> <a class="g" href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${week} 순위</a></li>`; }).join('')}</ul></section>`;
const fill = (html, name, text) => { const re = new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`); if (!re.test(html)) throw new Error(`${name} 자리가 없습니다`); return html.replace(re, () => `<!--${name}-->${text}<!--/${name}-->`); };
let out = fill(home, 'START', startHtml());
out = fill(out, 'MORE', more);
out = fill(out, 'SPRITE', sprite());
out = fill(out, 'WEEK', `(${data.week.replace(/-0?/g, '.')} 주간)`);
await writeFile(pub('index.html'), out);
await writeFile(pub('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${data.week}</lastmod></url>`).join('\n')}\n</urlset>\n`);
await writeFile(pub('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`페이지 ${urls.length}개, ${data.week} 주`);
