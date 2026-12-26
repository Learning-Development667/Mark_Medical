importScripts('ort.js' + self.location.search, 'words.js' + self.location.search);
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
let latest = 0, ids, current = null, words = null;
const VOICES = {
  w: { sid: 15, vary: 0.5, quick: [1.36, 0.25, 0.22, 0.5], steady: [1.5, 0.3, 0.26, 0.6], slow: [1.72, 0.42, 0.36, 0.8] },
  m: { sid: 19, vary: 0.8, quick: [1.2, 0.2, 0.19, 0.45], steady: [1.35, 0.26, 0.24, 0.55], slow: [1.58, 0.38, 0.34, 0.75] }
};
const store = new Promise((ok) => {
  const none = setTimeout(() => ok(null), 1500), done = (v) => { clearTimeout(none); ok(v); };
  try { const q = indexedDB.open('daybook-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('parts'); q.onsuccess = () => done(q.result); q.onerror = () => done(null); } catch (e) { done(null); }
});
const kept = async (mode, key, value) => {
  const db = await store; if (!db) return null;
  return new Promise((ok) => { const t = setTimeout(() => ok(null), 4000), end = (v) => { clearTimeout(t); ok(v); }; try { const o = db.transaction('parts', mode).objectStore('parts'), q = value ? o.put(value, key) : o.get(key); q.onsuccess = () => end(q.result || null); q.onerror = () => end(null); } catch (e) { end(null); } });
};
const forget = async () => {
  const db = await store; if (!db) return;
  await new Promise((ok) => { const t = setTimeout(ok, 4000), end = () => { clearTimeout(t); ok(); }; try { const o = db.transaction('parts', 'readwrite'); o.objectStore('parts').clear(); o.oncomplete = end; o.onerror = end; o.onabort = end; } catch (e) { end(); } });
};
let cancel = null;
async function part(url, onBytes) {
  for (let go = 1; ; go++) {
    const stop = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 20000); };
    let dropped = false; cancel = () => { dropped = true; stop.abort(); };
    try {
      alive(); const res = await fetch(url, { signal: stop.signal }); if (!res.ok) throw new Error('answer ' + res.status);
      const bits = []; let n = 0;
      if (res.body && res.body.getReader) { const rd = res.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); bits.push(value); n += value.length; onBytes(n); } }
      else { const b = new Uint8Array(await res.arrayBuffer()); bits.push(b); n = b.length; }
      clearTimeout(timer); cancel = null;
      return new Uint8Array(await new Blob(bits).arrayBuffer());
    } catch (e) { clearTimeout(timer); if (dropped) { cancel = null; throw new Error('stopped'); } onBytes(0); if (go >= 4) throw new Error('The download keeps stopping. Check the Wi-Fi and try again: it carries on from where it got to.'); await new Promise((r) => setTimeout(r, go * 1500)); }
  }
}
const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
let loading = null, from = './', may = false;
function voice() {
  if (!loading) loading = (async () => {
    const tell = (o) => self.postMessage({ job: 'all', ...o });
    const man = await (await fetch('files.json')).json(), web = from === './', all = new Uint8Array(man.bytes);
    const want = web ? [man.engine, ...man.parts] : man.parts, total = want.reduce((t, x) => t + x[1], 0);
    let room = true, at = 0, done = 0, engine = null, reused = false;
    for (const [name, size, sum] of want) {
      const key = man.v + ':' + name; let got = await kept('readonly', key);
      if (!got || got.length !== size) {
        if (!may) throw new Error('need');
        got = await part(from + name, (n) => tell({ type: 'progress', got: done + n, total }));
        if (got.length !== size || (sum && await hex(got) !== sum)) throw new Error('The voice did not arrive whole. Try again.');
        if (!await kept('readwrite', key, got)) room = false;
      } else reused = true;
      if (name === man.engine[0]) engine = got; else { all.set(got, at); at += got.length; }
      done += size; tell({ type: 'progress', got: done, total });
    }
    if (at !== man.bytes) throw new Error('The voice did not arrive whole. Try again.');
    if (engine) ort.env.wasm.wasmBinary = engine.buffer;
    tell({ type: 'opening' });
    try { current = await ort.InferenceSession.create(all, { executionProviders: ['wasm'] }); }
    catch (e) { if (!reused) throw e; await forget(); throw new Error('need'); }
    tell({ type: 'ready', room });
  })().catch((e) => { loading = null; throw e; });
  return loading;
}
function joined(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const pair = list[i] + (list[i + 1] || '');
    if (list[i + 1] && pair.length === 2 && ids[pair]) { out.push(pair); i++; } else out.push(list[i]);
  }
  return out;
}
function toIds(list) {
  const out = [ids['^'][0], 0];
  for (const c of joined(list)) if (ids[c]) out.push(ids[c][0], 0);
  out.push(ids.$[0]);
  return out;
}
function shape(x, v) {
  const n = x.length, lo = new Float32Array(n), hi = new Float32Array(n).fill(400), S = ids[' '][0], C = [ids[','][0], ids[';'][0]], K = ids[':'][0], P = [...C, K, ids['.'][0], ids['?'][0]];
  const marks = x.filter((y) => C.includes(y) || y === K).length;
  x.forEach((y, i) => { if (y === S && !x.slice(Math.max(i - 3, 0), i).some((z) => P.includes(z))) for (let k = i - 1; k <= i + 1; k++) hi[k] = 4; });
  x.forEach((y, i) => {
    const want = C.includes(y) ? v.comma : y === K ? v.colon : 0; if (!want || i >= n - 4) return;
    const opener = marks === 1 && C.includes(y) && x.slice(0, i).filter((z) => z === S).length < 3;
    lo[i + 1] = hi[i + 1] = Math.round((opener ? 0.05 : want) * 22050 / 256); hi[i] = 4; hi[i + 2] = 3; hi[i + 3] = 2;
  });
  return { lo, hi };
}
let turn = Promise.resolve();
const one = (f) => (turn = turn.catch(() => {}).then(f));
self.onmessage = async ({ data: m }) => {
  const say = (o, t) => self.postMessage({ job: m.job, ...o }, t || []);
  latest = m.job;
  if (m.stop) { if (cancel) cancel(); return; }
  if (m.from) from = m.from;
  if (m.may) may = true;
  try {
    if (!ids) {
      const text = async (f) => { const r = await fetch(f + self.location.search); if (!r.ok) throw new Error('Could not download ' + f + ' (' + r.status + ')'); return r.text(); };
      const [i, d, l, c, p, k, e] = await Promise.all(['ids.json', 'dict.txt', 'lts.json', 'common.txt', 'pairs.txt', 'keep.txt', 'meds.txt'].map(text));
      words = makeWords(d, JSON.parse(l), c, p, k, e); ids = JSON.parse(i);
    }
    words.own(m.names || {});
    const list = m.spans.flatMap((x) => words.split(words.named(m.text.slice(x[0], x[1]))).map((t) => ({ ...words.say(t), at: x })));
    const who = VOICES[m.who] || VOICES.w, [pace, comma, colon, stop] = who[m.speed] || who.steady, v = { sid: who.sid, vary: who.vary, pace, comma, colon, stop };
    await voice().catch((e) => (e.message === 'stopped' && m.job === latest ? voice() : Promise.reject(e)));
    if (latest !== m.job) return;
    for (let i = 0; i < list.length; i++) {
      await new Promise((ok) => setTimeout(ok, 0));
      if (latest !== m.job) return;
      const x = toIds([...list[i].s]), n = x.length, { lo, hi } = shape(x, v), big = (a, d) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), d);
      const r = await one(() => current.run({ input: big(x, [1, n]), input_lengths: big([n], [1]), scales: new ort.Tensor('float32', Float32Array.from([0.333, v.pace, v.vary]), [3]), sid: big([v.sid], [1]), lo: new ort.Tensor('float32', lo, [1, 1, n]), hi: new ort.Tensor('float32', hi, [1, 1, n]) }));
      const a = r.output.data, pcm = new Float32Array(a.length + Math.round(v.stop * 22050));
      let peak = 0.05; for (const y of a) peak = Math.max(peak, Math.abs(y));
      for (let k = 0; k < a.length; k++) pcm[k] = a[k] * 0.85 / peak;
      say({ type: 'speech', i, at: list[i].at, pcm }, [pcm.buffer]);
    }
    say({ type: 'done' });
  } catch (e) { say({ type: 'error', message: String((e && e.message) || e) }); }
};
