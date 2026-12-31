const HUMAN = { host: 'app.mymedicaldaybook.co.uk', waitMs: 2500, giveUpMs: 15000, askMs: 120000, restMs: 300000 };
function askHuman(bridge) {
  const box = document.getElementById('human-check'), from = new URL(bridge).origin;
  return new Promise((ok, no) => {
    let over = false, timer = 0, asked = false;
    const frame = document.createElement('iframe');
    for (const [k, v] of [['class', 'human-frame'], ['title', 'Check that you are a person'], ['sandbox', 'allow-scripts allow-same-origin'], ['referrerpolicy', 'strict-origin']]) frame.setAttribute(k, v);
    const asking = (on) => { box.classList.toggle('is-asking', on); box.inert = !on; };
    const end = (fn, v) => {
      if (over) return;
      over = true; clearTimeout(timer); asking(false);
      window.removeEventListener('message', hear); frame.remove();
      fn(v);
    };
    const limit = (ms) => { clearTimeout(timer); timer = setTimeout(() => end(no, new Error('human check took too long')), ms); };
    function hear(ev) {
      if (ev.origin !== from || !frame.contentWindow || ev.source !== frame.contentWindow) return;
      const m = ev.data;
      if (!m || typeof m !== 'object' || typeof m.human !== 'string') return;
      if (m.human === 'ready') {
        if (asked) return;
        asked = true;
        const set = document.documentElement.getAttribute('data-theme');
        frame.contentWindow.postMessage({ human: 'start', theme: set === 'dark' || (set !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light' }, from);
      } else if (!asked) return;
      else if (m.human === 'asking') { asking(true); limit(HUMAN.askMs); }
      else if (m.human === 'asked') { asking(false); limit(HUMAN.giveUpMs); }
      else if (m.human === 'answer' && typeof m.answer === 'string' && m.answer && m.answer.length <= 2048) end(ok, m.answer);
      else if (m.human === 'failed') end(no, new Error('human check failed'));
    }
    window.addEventListener('message', hear);
    limit(HUMAN.giveUpMs);
    frame.src = bridge + '/human';
    document.getElementById('human-check-box').replaceChildren(frame);
  });
}
async function webCheckToken(bridge) {
  const answer = await askHuman(bridge);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 10000);
  try {
    const r = await fetch(bridge + '/app-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }), signal: stop.signal });
    const d = r.ok ? await r.json() : null;
    if (!d || !d.token || !(d.ttlMillis > 0)) throw new Error('no app check token');
    return { token: d.token, expireTimeMillis: Date.now() + d.ttlMillis };
  } finally { clearTimeout(timer); }
}
export async function startWebAppCheck(app) {
  const bridge = window.DAYBOOK_BRIDGE && window.DAYBOOK_BRIDGE.url;
  if (!bridge || location.hostname !== HUMAN.host) return;
  let restUntil = 0, job = null, waitUntil = 0, ready = null, check = null;
  try {
    const { initializeAppCheck, CustomProvider, getToken } = await Promise.race([import('./vendor/firebase-10.12.2/firebase-app-check.js'), new Promise((ok, no) => setTimeout(() => no(new Error('app check took too long')), HUMAN.waitMs))]);
    check = initializeAppCheck(app, { isTokenAutoRefreshEnabled: true, provider: new CustomProvider({ getToken: async () => {
      if (ready && ready.token.expireTimeMillis - Date.now() > ready.life * 0.45) return ready.token;
      if (!job) {
        if (Date.now() < restUntil || !navigator.onLine) throw new Error('app check is resting');
        waitUntil = Date.now() + HUMAN.waitMs;
        job = webCheckToken(bridge.replace(/\/$/, '')).then((t) => { ready = { token: t, life: t.expireTimeMillis - Date.now() }; if (Date.now() >= waitUntil) setTimeout(() => { if (check) getToken(check).catch(() => {}); }, 0); return t; }, () => { restUntil = Date.now() + HUMAN.restMs; return null; }).finally(() => { job = null; });
      }
      const left = waitUntil - Date.now();
      const t = left > 0 ? await Promise.race([job, new Promise((ok) => setTimeout(() => ok(null), left))]) : null;
      if (!t) throw new Error('no app check token yet');
      return t;
    } }) });
  } catch (e) { console.warn('app check', e && e.message); }
}
