const { chromium } = require('playwright-core');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'guide', 'voice');
const who = process.argv[2] === 'm' ? 'm' : 'w', share = Number(process.argv[3] || 0), of = Number(process.argv[4] || 1);
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.txt': 'text/plain' };
const captions = () => {
  const set = new Set();
  for (const t of JSON.parse(fs.readFileSync(path.join(ROOT, 'guide', 'guide.json'), 'utf8')).topics) for (const s of t.steps) [s.caption, ...Object.values(s.captions || {})].forEach((c) => set.add(c));
  return [...set];
};
const nameOf = (v, text) => v + '-' + createHash('sha256').update(text).digest('hex').slice(0, 12) + '.mp3';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (process.argv[2] === 'index') {
    const list = captions(), index = {}, keep = new Set(['index.json']);
    for (const text of list) { index[text] = nameOf('w', text).slice(2, -4); for (const v of ['w', 'm']) { const f = nameOf(v, text); if (!fs.existsSync(path.join(OUT, f))) throw new Error('Not recorded: ' + v + ' ' + text); keep.add(f); } }
    for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
    console.log(list.length + ' captions');
    return;
  }
  const todo = captions().filter((t, i) => i % of === share && !fs.existsSync(path.join(OUT, nameOf(who, t))));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const page = await (await browser.newContext()).newPage();
  await page.route('**/*', (r) => {
    const f = path.join(ROOT, new URL(r.request().url()).pathname);
    return f.endsWith('/') ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : r.fulfill({ path: f, contentType: types[path.extname(f)] || 'application/octet-stream' });
  });
  await page.goto('http://127.0.0.1/');
  await page.evaluate(() => { window.w = new Worker('voice/worker.js'); window.job = 0; });
  for (const text of todo) {
    const b64 = await page.evaluate(([text, who]) => new Promise((ok, no) => {
      const parts = [], job = ++window.job;
      window.w.onmessage = ({ data: m }) => {
        if (m.type === 'speech') parts.push(m.pcm);
        if (m.type === 'error') no(new Error(m.message));
        if (m.type === 'done') {
          const all = new Int16Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
          for (const p of parts) for (const x of p) all[at++] = Math.max(-1, Math.min(1, x)) * 32767;
          const u = new Uint8Array(all.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
          ok(btoa(s));
        }
      };
      const spans = []; let from = 0;
      for (const x of text.matchAll(/[.!?]+(?=\s|$)/g)) { spans.push([from, x.index + x[0].length]); from = x.index + x[0].length + 1; }
      if (from < text.length) spans.push([from, text.length]);
      window.w.postMessage({ job, text, spans, who, speed: 'steady', names: {}, may: true, from: './' });
    }), [text, who]);
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '22050', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '40k', path.join(OUT, nameOf(who, text))], { input: Buffer.from(b64, 'base64') });
    if (r.status) throw new Error(String(r.stderr));
  }
  console.log(who, share, todo.length);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
