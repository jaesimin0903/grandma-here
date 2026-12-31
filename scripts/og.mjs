// 공유 그림을 public/og/에 만든다. 그림이나 종류를 바꿨을 때만 돌린다. 실행: CHROME=크롬경로 npm run og
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { sprite, thing, portrait, TINTS } from '../public/art.js';
import { oldName } from '../public/years.js';
const data = JSON.parse(await readFile(new URL('../public/data.json', import.meta.url), 'utf8'));
const old = data.categories.filter((c) => oldName(data.items.find((i) => i.cat === c.key), data.week)).length;
const PORT = 9377, dir = await mkdtemp(`${tmpdir()}/og-`);
const chrome = spawn(process.env.CHROME, ['--headless', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 40 && !tab; i++) { await new Promise((r) => setTimeout(r, 150)); tab = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page'), () => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
const cdp = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
const { frameTree } = await cdp('Page.getFrameTree');
const AGES = { p: '유치원생', e: '초등학생', t: '중학생, 고등학생', y: '20대', w: '30대' };
const list = [['home', '#FFC93C', '할머니, 저예요!<br>갖고 싶은 거 있어요', portrait('ef')], ['why', '#FFB6C2', `요즘 선물 1위 ${old}개는<br>40년 넘은 이름`, portrait('grandma')], ['gift', '#8CCBF2', '순위 1위가<br>선물 1등은 아니에요', portrait('ef')], ['two-weeks', '#8FD6AC', '생일 2주 전에<br>골라도 괜찮을까?', portrait('ef')],
  ...Object.entries(AGES).map(([k, n]) => [`age-${k}`, '#8CCBF2', `${n}<br>손주 선물`, portrait(`${k}f`)]),
  ...data.categories.flatMap((c, n) => [[c.key, TINTS[n % 5], `손주 선물<br>${c.name}`, thing(c.key, n)], [`i/${c.key}`, '#FFC93C', `이거 어때?<br>${c.name}`, thing(c.key, n)]])];
await mkdir(new URL('../public/og/i/', import.meta.url), { recursive: true });
for (const [name, bg, text, pic] of list) {
  await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<style>body{margin:0;width:1200px;height:630px;background:${bg};display:flex;align-items:center;font-family:"Apple SD Gothic Neo",sans-serif;color:#2B2320;word-break:keep-all}div{flex:1;padding-left:76px}h1{font-size:82px;line-height:1.2;margin:0 0 34px;font-weight:900;letter-spacing:-.04em}p{font-size:38px;font-weight:700;margin:0}aside{width:470px;height:470px;margin-right:60px;display:flex;align-items:center;justify-content:center}aside svg{width:100%;height:100%}</style>${sprite()}<div><h1>${text}</h1><p>할머니 이거요!</p></div><aside>${pic}</aside>` });
  const { data: jpg } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 84 });
  await writeFile(new URL(`../public/og/${name}.jpg`, import.meta.url), Buffer.from(jpg, 'base64'));
}
chrome.kill(); console.log(`공유 그림 ${list.length}장`); process.exit(0);
