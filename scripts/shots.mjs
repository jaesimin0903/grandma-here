// README에 넣는 휴대폰 화면을 docs/에 찍는다. 오류 화면은 목록 요청을 실제로 막거나 늦춰서 찍는다.
// 실행: npm run dev 를 켜 두고 CHROME=크롬경로 npm run shots
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
const SITE = process.env.SITE ?? 'http://localhost:4173', PORT = 9412;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME, ['--headless', `--remote-debugging-port=${PORT}`, `--user-data-dir=${await mkdtemp(`${tmpdir()}/shots-`)}`, '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 40 && !tab; i++) { await sleep(150); tab = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page'), () => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0, mode = ''; const wait = new Map();
const cdp = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.method !== 'Fetch.requestPaused') return wait.get(d.id)?.(d.result);
  const { requestId, request } = d.params;
  if (request.url.endsWith('.js')) return cdp(mode === 'code' ? 'Fetch.failRequest' : 'Fetch.continueRequest', { requestId, ...(mode === 'code' && { errorReason: 'ConnectionReset' }) });
  if (mode === 'offline') return cdp('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
  if (mode === 'server') return cdp('Fetch.fulfillRequest', { requestId, responseCode: 503 });
  if (mode === 'empty') return cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body: btoa('{"items":[]}') });
  if (mode !== 'slow') return cdp('Fetch.continueRequest', { requestId });
};
await cdp('Page.enable');
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/data.json' }, { urlPattern: '*/partners.js' }] });
await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await mkdir(new URL('../docs/', import.meta.url), { recursive: true });
const ask = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
const until = async (expression) => { for (let i = 0; i < 100; i++) { if (await ask(expression)) return sleep(700); await sleep(150); } throw new Error(`기다려도 안 됨: ${expression}`); };
const open = async (path, ready) => { await cdp('Page.navigate', { url: SITE + path }); await sleep(500); await until(ready); };
const tap = async (sel, view) => { await ask(`document.querySelector(${JSON.stringify(sel)}).click()`); await until(`document.body.dataset.view === '${view}'`); };
const shot = async (name) => { const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 }); await writeFile(new URL(`../docs/${name}.jpg`, import.meta.url), Buffer.from(data, 'base64')); };
await open('/', '!!history.state'); await shot('1-start');
await tap('[data-go=who]', 'who'); await shot('2-who');
await tap('[data-call=e]', 'call'); await shot('3-call');
await open('/why/', "document.readyState === 'complete'"); await shot('4-why');
await open('/two-weeks/', "document.readyState === 'complete'"); await shot('6-two-weeks');
mode = ''; await open('/', '!!history.state'); await tap('[data-go=birth]', 'birth');
for (const sel of ['[data-b=age][data-v=e]', '[data-b=m][data-v="3"]', '[data-b=d][data-v="14"]']) await tap(sel, 'birth');
await shot('5-birthday');
for (mode of ['offline', 'server', 'empty']) { await open('/', "document.body.dataset.view === 'error'"); await shot(`error-${mode}`); }
mode = 'code'; await open('/', "document.body.dataset.view === 'error'"); console.log('코드 파일을 못 받았을 때도 안내함');
mode = 'slow'; await open('/', "document.querySelector('.toast, #toast')?.textContent.includes('느려요')"); await shot('error-slow');
await cdp('Page.navigate', { url: 'about:blank' }); chrome.kill('SIGKILL'); process.exit(0);
