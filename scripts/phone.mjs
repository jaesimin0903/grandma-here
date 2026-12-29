// 화면 없는 크롬을 휴대폰 크기로 띄워 누르고 찍는다. shots.mjs와 check.mjs가 함께 쓴다.
// 쿠팡 주소로는 요청을 보내지 않고 빈 상자를 대신 보여 준다.
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const SITE = process.env.SITE ?? 'http://localhost:4173';
const COUPANG = /coupang\.com|coupa\.ng/;
export async function phone({ width = 390, height = 844, scale = 2, port = 9412, mobile = true } = {}) {
  if (!process.env.CHROME) throw new Error('CHROME=크롬경로 를 넣어 주세요.');
  const chrome = spawn(process.env.CHROME, ['--headless', `--remote-debugging-port=${port}`, `--user-data-dir=${await mkdtemp(`${tmpdir()}/phone-`)}`, '--hide-scrollbars', '--mute-audio', '--disable-features=IsolateOrigins,site-per-process', 'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => chrome.kill('SIGKILL')); // 검사가 중간에 멈춰도 크롬이 남지 않게
  let tab;
  for (let i = 0; i < 40 && !tab; i++) { await sleep(150); tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page'), () => null); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  const cdp = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const p = { cdp, mode: '', errors: [] };
  const answer = ({ requestId, request }) => {
    const fail = (errorReason) => cdp('Fetch.failRequest', { requestId, errorReason });
    const body = (type, text) => cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: type }], body: Buffer.from(text).toString('base64') });
    if (COUPANG.test(new URL(request.url).hostname)) return body('text/html', '<body style="margin:0;background:#eee">');
    if (request.url.endsWith('/partners.js')) return p.mode === 'code' ? fail('ConnectionReset') : cdp('Fetch.continueRequest', { requestId });
    if (p.mode === 'offline') return fail('InternetDisconnected');
    if (p.mode === 'server') return cdp('Fetch.fulfillRequest', { requestId, responseCode: 503 });
    if (p.mode === 'empty') return body('application/json', '{"items":[]}');
    if (p.mode !== 'slow') return cdp('Fetch.continueRequest', { requestId });
  };
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { wait.get(d.id)?.(d.result ?? { failed: d.error }); return wait.delete(d.id); }
    if (d.method === 'Fetch.requestPaused') return answer(d.params);
    if (d.method === 'Runtime.exceptionThrown') p.errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  };
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Fetch.enable', { patterns: ['*/data.json', '*/partners.js', '*://*.coupang.com/*', '*://coupa.ng/*'].map((urlPattern) => ({ urlPattern })) });
  p.size = (w, h, s = scale, m = mobile) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: m });
  await p.size(width, height);
  p.ask = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(`${expression}\n${r.exceptionDetails.exception?.description}`); return r.result?.value; };
  p.until = async (expression, rest = 500) => { for (let i = 0; i < 100; i++) { if (await p.ask(expression)) return sleep(rest); await sleep(100); } throw new Error(`기다려도 안 됨: ${expression} (지금: ${await p.ask("document.readyState + \" \" + document.body?.dataset.view + \" \" + document.querySelector(\"h1\")?.innerText")})`); };
  p.open = async (path, ready = '!!history.state?.view') => { await cdp('Page.navigate', { url: SITE + path }); await sleep(300); await p.until(ready === 'true' ? "document.readyState === 'complete'" : `document.readyState !== 'loading' && (${ready})`); };
  p.tap = async (sel, view) => { await p.ask(`document.querySelector(${JSON.stringify(sel)}).click()`); if (view) await p.until(`document.body.dataset.view === '${view}'`); };
  p.shot = async (file, full = false) => { const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: full }); await writeFile(file, Buffer.from(data, 'base64')); };
  p.close = () => { ws.close(); chrome.kill('SIGKILL'); };
  return p;
}
