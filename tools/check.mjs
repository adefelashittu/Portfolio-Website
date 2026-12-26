// QA: no horizontal overflow at 320px and content visible with reduced motion, every page. Uses Chrome's DevTools protocol, no deps.
import { spawn } from 'node:child_process';
const pages = ['/', '/work/yarnin/', '/work/celebration-society/', '/work/ini-oluwa/', '/projects/soc-detection-lab/', '/projects/phishing-email-analyser/', '/projects/recon-scan/', '/projects/malware-simulation/', '/projects/cyberlab/', '/projects/tic-tac-toe/', '/nope/'];
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9333', 'about:blank']);
for (let i = 0; i < 40; i++) { // Chrome can take a while to start
  if (await fetch('http://127.0.0.1:9333/json').then(r => r.ok, () => false)) break;
  await new Promise(r => setTimeout(r, 500));
}
const [{ webSocketDebuggerUrl }] = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter(t => t.type === 'page');
const ws = new WebSocket(webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); pending.get(m.id)?.(m.result); };
const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result.value;
let fail = 0;
for (const [w, reduce] of [[320, false], [1440, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
  for (const p of pages) {
    await send('Page.enable'); await send('Page.navigate', { url: 'http://127.0.0.1:4173' + p }); await new Promise(r => setTimeout(r, 900));
    const r = await evalJs(`({ over: document.documentElement.scrollWidth - innerWidth, hidden: [...document.querySelectorAll('.reveal')].filter(e => getComputedStyle(e).opacity === '0').length, h1: document.querySelectorAll('h1').length, noalt: document.querySelectorAll('img:not([alt])').length, smalltap: [...document.querySelectorAll('a,button')].filter(a => { const b = a.getBoundingClientRect(); return b.width && b.height < 24 && !a.closest('p,li,dd,td'); }).map(a => a.textContent.trim()).slice(0,5) })`);
    const bad = r.over > 0 || (reduce && r.hidden) || r.h1 !== 1 || r.noalt;
    if (bad) fail++;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${w}${reduce ? ' reduced' : ''} ${p}`, JSON.stringify(r));
  }
}
chrome.kill(); process.exit(fail ? 1 : 0);
