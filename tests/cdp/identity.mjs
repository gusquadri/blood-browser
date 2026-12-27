// Whether a browser started with an identity (docs/identity.md) is that device everywhere a page or a server can look.
//   node identity.mjs PATH_TO_BLOOD_BROWSER
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { chromium } from 'playwright-core';
import { identity, start } from '../../tools/identity/identity.mjs';
import { click } from '../../tools/identity/mouse.mjs';

const exe = path.resolve(process.argv[2]);
const asked = [];
const server = http.createServer((q, r) => {
  asked.push({ url: q.url, headers: q.headers });
  if (q.url === '/picky') {
    r.setHeader('accept-ch', 'Sec-CH-UA-Full-Version-List, Sec-CH-UA-Platform-Version, Sec-CH-UA-Arch, Sec-CH-UA-Model');
    r.setHeader('critical-ch', 'Sec-CH-UA-Platform-Version');
  }
  r.setHeader('access-control-allow-origin', '*');
  const script = q.url === '/worker.js';
  r.setHeader('content-type', script ? 'text/javascript' : 'text/html');
  r.end(script ? `postMessage((${common})())` : `<!doctype html><title>x</title><button style="position:absolute;left:300px;top:200px;width:90px;height:30px">buy</button>
    <script>first = [navigator.webdriver, navigator.platform, screen.width, outerHeight - innerHeight].join(); moves = [];
    for (const n of ['mousemove', 'click']) addEventListener(n, e => moves.push([n, e.clientX, e.clientY, e.screenX, e.screenY, e.isTrusted]))</script>`);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

/** What windows and workers both have. */
function common() {
  const n = navigator, d = n.userAgentData;
  return {
    agent: n.userAgent, platform: n.platform, languages: [...n.languages], language: n.language, cores: n.hardwareConcurrency, memory: n.deviceMemory,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone, brands: d?.brands.map(b => `"${b.brand}";v="${b.version}"`).join(', '), system: d?.platform, mobile: d?.mobile,
  };
}
async function look() {
  const n = navigator;
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const frame = document.body.appendChild(document.createElement('iframe'));
  const pen = document.createElement('canvas').getContext('2d');
  const width = font => { pen.font = `72px ${font}`; return pen.measureText('mmmmmmmmmmlli WQ').width; };
  const has = f => ['monospace', 'serif'].some(g => width(`"${f}", ${g}`) !== width(g));
  return {
    first, vendor: n.vendor, oscpu: 'oscpu' in n, taint: 'taintEnabled' in n, chrome: typeof window.chrome, runtime: 'runtime' in (window.chrome ?? {}),
    plugins: [...n.plugins].map(p => p.name), types: n.mimeTypes.length, pdf: n.pdfViewerEnabled, touch: n.maxTouchPoints,
    screen: [screen.width, screen.height, screen.availLeft, screen.availTop, screen.availWidth, screen.availHeight, screen.colorDepth, devicePixelRatio],
    window: [screenX, screenY, outerWidth, outerHeight, innerWidth, innerHeight],
    gl: info && [gl.getParameter(info.UNMASKED_VENDOR_WEBGL), gl.getParameter(info.UNMASKED_RENDERER_WEBGL)],
    hints: await n.userAgentData?.getHighEntropyValues(['platformVersion', 'uaFullVersion', 'fullVersionList', 'architecture', 'bitness']),
    frame: [frame.contentWindow.navigator.webdriver, frame.contentWindow.navigator.platform, frame.contentWindow.navigator.languages.join(), typeof frame.contentWindow.chrome],
    fonts: ['Segoe UI', 'Helvetica Neue', 'Liberation Sans', 'No Such Family'].filter(has),
  };
}
const voices = async () => {
  const all = speechSynthesis.getVoices();
  if (!all.length) await new Promise(r => { speechSynthesis.onvoiceschanged = r; setTimeout(r, 1000); });
  return speechSynthesis.getVoices().map(v => [v.name, v.lang, v.localService, v.default, v.voiceURI]);
};
const inWorker = () => new Promise((yes, no) => { const w = new Worker('/worker.js'); w.onmessage = e => yes(e.data); w.onerror = e => no(new Error(e.message)); });

async function check(page, d, plain) {
  asked.length = 0;
  await page.goto(`${base}/`);
  const system = d.user_agent.includes('Windows') ? 'Windows' : 'macOS';
  const platform = { Windows: 'Win32', macOS: 'MacIntel' }[system];
  const both = await page.evaluate(common);
  assert.deepEqual({ ...both, brands: 0 }, {
    agent: d.user_agent, platform, languages: d.languages, language: d.languages[0], cores: d.cores, memory: d.memory, zone: d.timezone, brands: 0, system, mobile: false,
  });
  assert.deepEqual(await page.evaluate(inWorker), both, 'a worker sees the same');
  // The server hears what the page sees.
  const { headers } = asked[0];
  assert.equal(headers['user-agent'], d.user_agent);
  assert.equal(headers['accept-language'], d.languages.map((l, i) => (i ? `${l};q=0.${10 - i}` : l)).join());
  assert.equal(headers['sec-ch-ua'], both.brands);
  assert.equal(headers['sec-ch-ua-platform'], `"${system}"`);
  assert.equal(headers['sec-ch-ua-mobile'], '?0');

  const seen = await page.evaluate(look);
  const { screen: s, window: w } = d;
  assert.equal(seen.first, `false,${platform},${s.width},${w.bar}`, 'from the first script on');
  assert.deepEqual([seen.vendor, seen.oscpu, seen.taint, seen.chrome, seen.runtime, seen.pdf, seen.touch], ['Google Inc.', false, false, 'object', false, true, 0]);
  assert.deepEqual([seen.plugins, seen.types], [['PDF Viewer', 'Chrome PDF Viewer', 'Chromium PDF Viewer', 'Microsoft Edge PDF Viewer', 'WebKit built-in PDF'], 2]);
  assert.deepEqual(seen.screen, [s.width, s.height, 0, s.top, s.width, s.height - s.top - s.bottom, s.depth, s.scale]);
  assert.deepEqual(seen.window, [w.x, w.y, w.width, w.height, w.width, w.height - w.bar]);
  assert.deepEqual(seen.gl, [d.gpu_vendor, d.gpu_renderer]);
  assert.equal(seen.hints.platformVersion, d.hints.platformVersion);
  assert.equal(seen.hints.uaFullVersion, d.hints.uaFullVersion);
  assert.equal(seen.hints.architecture, system === 'macOS' ? 'arm' : 'x86');
  assert.ok(seen.hints.fullVersionList.some(b => b.brand === 'Google Chrome' && b.version === d.hints.uaFullVersion));
  assert.deepEqual(seen.frame, [false, platform, d.languages.join(), 'object']);
  assert.deepEqual(seen.fonts, system === 'macOS' ? ['Helvetica Neue'] : ['Segoe UI']);
  assert.deepEqual(await page.evaluate(voices), d.voices.map(v => [v.name, v.lang, v.local ?? true, v.default ?? false, v.name]));

  // The mouse is on the screen where the window is.
  await click(page, 'button');
  const moves = await page.evaluate(() => moves);
  assert.ok(moves.length > 5 && moves.at(-1)[0] === 'click', JSON.stringify(moves.slice(-3)));
  for (const [, x, y, sx, sy, trusted] of moves) assert.deepEqual([sx - x, sy - y, trusted], [w.x, w.y + w.bar, true], plain);
}

/** A server that asks for more client hints gets them, at once if it can't do without, and nobody else does. */
async function hints(page, d) {
  asked.length = 0;
  await page.goto(`${base}/picky`);
  await page.evaluate(async other => { await fetch('/own'); await fetch(other); }, `${base.replace('127.0.0.1', 'localhost')}/other`);
  await page.goto(`${base}/next`);
  const more = ({ headers }) => ['full-version-list', 'platform-version', 'arch', 'model', 'bitness'].map(n => headers[`sec-ch-ua-${n}`]);
  const own = await page.evaluate(() => navigator.userAgentData.getHighEntropyValues(['fullVersionList', 'architecture']));
  const list = own.fullVersionList.map(b => `"${b.brand}";v="${b.version}"`).join(', ');
  const all = [list, `"${d.hints.platformVersion}"`, `"${own.architecture}"`, '""', undefined], none = Array(5).fill(undefined);
  assert.deepEqual(asked.filter(a => a.url !== '/favicon.ico').map(a => [a.url, more(a)]), [['/picky', none], ['/picky', all], ['/own', all], ['/other', none], ['/next', all]]);
}

let bad = 0;
for (const [system, seed, country, timezone] of [['Windows', 'a', 'BR', 'America/Sao_Paulo'], ['macOS', 'b', 'DE', 'Europe/Berlin']]) {
  const d = identity({ system, seed, country, timezone });
  const browser = await start({ exe, identity: d });
  const ways = {
    'Playwright, first context': async () => { const b = await chromium.connectOverCDP(browser.url); const p = await b.contexts()[0].newPage(); await check(p, d); await hints(p, d); await b.close(); },
    'Playwright, own context': async () => { const b = await chromium.connectOverCDP(browser.url); const c = await b.newContext({ viewport: null }); await check(await c.newPage(), d); await c.close(); await b.close(); },
    Puppeteer: async () => { const b = await puppeteer.connect({ browserWSEndpoint: browser.url, defaultViewport: null }); const p = await b.newPage(); await check(p, d); await p.close(); const q = await b.newPage(); await hints(q, d); await q.close(); await b.disconnect(); },
  };
  for (const [name, run] of Object.entries(ways)) {
    try { await run(); console.log(`ok   ${system}: ${name}`); } catch (e) { bad++; console.log(`FAIL ${system}: ${name}\n${e.stack}`); }
  }
  await browser.close();
}
server.close();
process.exit(bad ? 1 : 0);
