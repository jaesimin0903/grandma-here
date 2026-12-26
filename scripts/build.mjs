// public/data.json으로 첫 화면 HTML과 종류별, 상품별, 나이별 페이지, sitemap.xml을 만든다. 실행: npm run build
import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import { sprite, artOf, thing, portrait, TINTS } from '../public/art.js';
import { PARTNERS, PRICE_DATE } from '../public/partners.js';
import { validate } from './validate.mjs';
import { startHtml, weekText, catUrl, itemUrl } from '../public/start.js';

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

for (const d of ['g/', 'age/', 'why/']) await rm(pub(d), { recursive: true, force: true });
const jobs = [];
const rankLink = (i) => `<a class="src" href="${itemUrl(i.slug)}" target="_blank" rel="noopener">GenRank.com ${week} ${i.rank}위</a>`;
const giftRow = (i) => `<li><a href="${pathOf(i)}"><span class="mini" style="background:${TINTS[i.rank % 5]}">${thing(artOf(i), i.rank)}</span><span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></span></a>${rankLink(i)}</li>`;

for (const c of data.categories) {
  const items = itemsOf(c.key);
  const known = items.filter((i) => i.desc && i.slug);
  jobs.push(page(`/g/${c.key}/`, {
    title: `손주 선물 ${c.name}: ${known.slice(0, 3).map((i) => i.name).join(', ')}`,
    desc: `손주에게 줄 ${c.name}, 무엇이 있는지 쉬운 말로 알려 드려요. ${c.hint}. ${known.slice(0, 4).map((i) => i.name).join(', ')} 등 ${items.length}가지.`,
    image: c.key,
    body: `<h1>손주 선물, ${esc(c.name)}</h1><p class="lead">${esc(c.hint)}</p><p class="from"><a href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${week} 순위</a>를 보고 골랐어요.</p>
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
<p class="from"><a href="/g/${c.key}/">${esc(c.name)}</a></p><h1>${esc(i.name)}</h1><p class="lead">${esc(i.desc)}</p>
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
${cats.map((c) => `<h2 class="sub">${esc(c.name)}</h2><p class="from"><a href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${week} 순위</a></p><ul class="gifts">${written.filter((i) => i.cat === c.key && i.ages.includes(id)).slice(0, 4).map(giftRow).join('')}</ul>`).join('')}`,
  }));
}
jobs.push(page('/why/', {
  title: `AI 답 ${facts.answers}편에 ‘할머니’는 ${facts.grandparents}번`, image: 'why',
  desc: `선물과 상품을 추천한 AI 답 ${facts.answers}편을 읽었어요. 할머니, 할아버지, 손주라는 말은 ${facts.grandparents}번 나왔어요. 어떻게 셌는지 보여 드려요.`,
  body: `<h1>AI 답 ${facts.answers}편에<br>‘할머니’는 ${facts.grandparents}번</h1>
<p class="lead">할아버지, 조부모, 손주, 손녀, 손자도 한 번도 안 나왔어요. 물어본 말에도 할머니는 없었으니, 할머니가 쓰시려면 누군가 쉬운 말로 옮겨 드려야 해요.</p>
<h2 class="sub">너무 길어요</h2><p>답 하나가 평균 ${facts.averageChars.toLocaleString('ko-KR')}자예요. 선물을 콕 집어 물은 질문마다 AI 여섯 곳의 답을 합치면 이만큼이에요.</p>
<ul class="ranks">${facts.giftQuestions.map((q) => `<li><a href="https://www.genrank.com/ko-kr/q/${q.slug}" target="_blank" rel="noopener">${esc(q.text)}</a><br>답 ${q.answers}편, ${q.chars.toLocaleString('ko-KR')}자</li>`).join('')}</ul>
<h2 class="sub">이미 있는지는 안 물어봐요</h2><p>선물 받을 아이에게 같은 것이 있는지 확인하라고 한 답은 ${facts.answers}편 가운데 ${facts.already}편이었어요.</p>
<h2 class="sub">여기서는 전화로 들어요</h2><p>여기서는 손주 또래가 한 번에 하나씩, 쉬운 말로 선물을 말해요. 고르면 이미 있는지 아이 부모에게 물어볼 수 있어요.</p><a class="btn" href="/">전화 받으러 가기</a>
<h2 class="sub">이렇게 셌어요</h2><p>GenRank.com이 ${weekText(facts.week)}에 측정한 질문 ${facts.questions}개의 AI 답 ${facts.answers}편을 읽었어요. 링크 주소와 꾸밈 기호를 뺀 글자를 셌고, 같은 것이 있는지 확인하라는 문장은 직접 읽어 뜻을 확인했어요. 우리가 다루는 종류 일부의 답이라, 모든 AI 답이 그렇다는 뜻은 아니에요. <a href="https://github.com/jaesimin0903/grandma-here/blob/main/scripts/count-answers.mjs">세는 코드 보기</a></p>`,
}));
await Promise.all(jobs);

// 첫 화면 HTML에도 실제 순위를 넣는다. 나이마다 종류가 다른 선물 세 가지.
const ageGifts = (id) => {
  const seen = new Set();
  return written.filter((i) => i.ages.includes(id)).sort((a, b) => a.rank - b.rank).filter((i) => !seen.has(i.cat) && seen.add(i.cat)).slice(0, 3);
};
const said = (i) => { const c = data.categories.find((x) => x.key === i.cat); return `<li><a class="what" href="${pathOf(i)}"><span class="mini" style="background:${TINTS[i.rank % 5]}">${thing(artOf(i), i.rank)}</span><span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></span></a><p class="srcs"><a href="${catUrl(c.key)}" target="_blank" rel="noopener">GenRank.com ${esc(c.name)} ${i.rank}위</a> <a href="${itemUrl(i.slug)}" target="_blank" rel="noopener">${esc(i.name)} 순위</a> <span>${week}</span></p></li>`; };
const more = `<section id="more"><a class="fact" href="/why/"><b>AI 답 ${facts.answers}편에<br>‘할머니’는 ${facts.grandparents}번</b><span>선물과 상품을 추천한 답을 모두 읽어 봤어요. 할아버지, 손주라는 말도 없었고 답 하나가 평균 ${facts.averageChars.toLocaleString('ko-KR')}자였어요. 여기서는 전화로 하나씩 짧게 들어요.</span></a>
<h2>이번 주 손주들이 전화로 말할 선물</h2>${AGES.map(([id, n, hint]) => `<section class="said"><h3>${portrait(`${id}f`)}<a href="/age/${id}/">${n}<small>${hint}</small></a></h3><ul>${ageGifts(id).map(said).join('')}</ul></section>`).join('')}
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
