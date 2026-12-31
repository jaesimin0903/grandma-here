// README에 넣는 휴대폰 화면을 docs/에 찍는다. 오류 화면은 목록 요청을 실제로 막거나 늦춰서 찍는다.
// 실행: npm run dev 를 켜 두고 CHROME=크롬경로 npm run shots
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { phone } from './phone.mjs';
const docs = new URL('../docs/', import.meta.url);
await mkdir(docs, { recursive: true });
const p = await phone();
const shot = (name) => p.shot(fileURLToPath(new URL(`${name}.jpg`, docs)));
const error = "document.body.dataset.view === 'error'";
await p.open('/'); await shot('1-start');
await p.tap('[data-go=who]', 'who'); await shot('2-who');
await p.tap('[data-call=e]', 'call'); await shot('3-call');
await p.size(360, 640); await p.open('/'); await p.tap('[data-go=who]', 'who'); await p.tap('[data-call=e]', 'call'); await shot('8-call-small'); await p.size(390, 844);
await p.open('/why/', 'true'); await shot('4-why');
await p.open('/gift/', 'true'); await shot('7-gift');
await p.open('/two-weeks/', 'true'); await shot('6-two-weeks');
await p.open('/'); await p.ask('localStorage.clear()'); await p.open('/'); await p.tap('[data-go=birth]', 'birth');
for (const sel of ['[data-b=age][data-v=e]', '[data-b=m][data-v="3"]', '[data-b=d][data-v="14"]']) await p.tap(sel, 'birth');
await shot('5-birthday');
// 2주 전에 레고를 고르고 다시 온 분의 첫 화면. 지난번 기록만 넣고 순위는 실제 이번 주 것이다.
await p.ask(`localStorage.setItem('picked', JSON.stringify({ id: 'products-baby-toys~레고', name: '레고 블록', rank: 1, week: '2026-12-13', age: 'e' }))`);
await p.open('/'); await p.ask('scrollTo(0, 330)'); await shot('9-back');
for (p.mode of ['offline', 'server', 'empty']) { await p.open('/', error); await shot(`error-${p.mode}`); }
p.mode = 'slow'; await p.open('/', "document.querySelector('#toast').textContent.includes('느려요')"); await shot('error-slow');
p.close(); process.exit(0);
