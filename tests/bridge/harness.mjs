import crypto from 'node:crypto';
const { subtle } = crypto.webcrypto;

export const REAL = 'daybook-real-test', DEMO = 'daybook-demo-34eae';
const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const google = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
export const attacker = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const saKey = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
export const KID = 'kid-google-1';
let jwks = [{ ...google.publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' }];
export function setJwks(list) { jwks = list; }
export function token(claims = {}, opts = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', kid: KID, typ: 'JWT', ...(opts.header || {}) };
  const aud = claims.aud || REAL;
  const body = { iss: 'https://securetoken.google.com/' + aud, aud, sub: 'u1', iat: now - 10, exp: now + 3600, auth_time: now - 10, email: 'pat@example.com', email_verified: true, firebase: { sign_in_provider: 'password' }, ...claims };
  const head = b64u(JSON.stringify(header)) + '.' + b64u(JSON.stringify(body));
  if (opts.nosig) return head + '.';
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head), opts.key || google.privateKey);
  return head + '.' + b64u(sig);
}
export const db = new Map();
export const stats = { reads: 0, writes: 0, deletes: 0, calls: [], emails: [], claude: [], off: [], push: [], idtk: [], fsDelay: 0, claudeStatus: 200, resendStatus: 200, maxDoc: 1048576 };
let tick = 0;
const stamp = () => new Date(Date.now() + (tick++)).toISOString().replace('Z', String(tick % 10) + 'Z');
export function put(path, obj) { db.set(path, { fields: toFields(obj), updateTime: stamp() }); }
export function get(path) { const d = db.get(path); return d ? fromFields(d.fields) : null; }
export function toVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toVal) } };
  return { mapValue: { fields: toFields(v) } };
}
export function toFields(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toVal(v)])); }
export function fromVal(v) {
  if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue; if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromVal);
  if ('mapValue' in v) return fromFields(v.mapValue.fields || {}); return null;
}
export function fromFields(f) { return Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromVal(v)])); }
export function docSize(path, fields) {
  const val = (v) => 'stringValue' in v ? Buffer.byteLength(v.stringValue) + 1 : 'booleanValue' in v ? 1 : 'integerValue' in v || 'doubleValue' in v || 'timestampValue' in v ? 8 : 'arrayValue' in v ? (v.arrayValue.values || []).reduce((n, x) => n + val(x), 0) : 'mapValue' in v ? flds(v.mapValue.fields || {}) : 1;
  const flds = (f) => Object.entries(f).reduce((n, [k, v]) => n + Buffer.byteLength(k) + 1 + val(v), 0);
  return path.split('/').reduce((n, s) => n + Buffer.byteLength(s) + 1, 16) + 32 + flds(fields);
}
const BASE = 'https://firestore.googleapis.com/v1/projects/' + REAL + '/databases/(default)/documents';
const nameOf = (p) => 'projects/' + REAL + '/databases/(default)/documents/' + p;
const J = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...headers } });
function setPath(fields, segs, val) {
  if (segs.length === 1) { if (val === undefined) delete fields[segs[0]]; else fields[segs[0]] = val; return; }
  const k = segs[0];
  if (!fields[k] || !fields[k].mapValue) { if (val === undefined) return; fields[k] = { mapValue: { fields: {} } }; }
  fields[k].mapValue.fields = fields[k].mapValue.fields || {};
  setPath(fields[k].mapValue.fields, segs.slice(1), val);
}
function getPath(fields, segs) { let v = { mapValue: { fields } }; for (const s of segs) { v = v && v.mapValue && v.mapValue.fields ? v.mapValue.fields[s] : undefined; } return v; }
const splitMask = (m) => { const out = []; let cur = '', q = false; for (const ch of m) { if (ch === '`') { q = !q; continue; } if (ch === '.' && !q) { out.push(cur); cur = ''; continue; } cur += ch; } out.push(cur); return out; };
function writeDoc(path, fields) {
  if (path.split('/').length % 2) throw Object.assign(new Error('bad doc path ' + path), { status: 400 });
  if (docSize(path, fields) > stats.maxDoc) return J({ error: { code: 400, status: 'INVALID_ARGUMENT', message: 'Document exceeds the maximum allowed size' } }, 400);
  db.set(path, { fields, updateTime: stamp() }); stats.writes++;
  return null;
}
async function fakeFirestore(url, init) {
  if (stats.fsDelay) await new Promise((r) => setTimeout(r, stats.fsDelay));
  const u = new URL(url);
  let path = decodeURIComponent(u.pathname.slice(new URL(BASE).pathname.length)).replace(/^\//, '');
  const method = (init && init.method) || 'GET';
  const body = init && init.body ? JSON.parse(init.body) : null;
  stats.calls.push(method + ' ' + path);
  if (path.endsWith(':commit')) {
    for (const w of body.writes) {
      const c = w.currentDocument, now = c && db.get((w.delete || w.update.name).split('/documents/')[1]);
      if (c && ((c.updateTime && (!now || now.updateTime !== c.updateTime)) || (c.exists === false && now) || (c.exists === true && !now))) return J({ error: { code: 400, status: 'FAILED_PRECONDITION' } }, 400);
    }
    const wr = []; for (const w of body.writes) { const tr = []; wr.push({ transformResults: tr });
      if (w.delete) { db.delete(w.delete.split('/documents/')[1]); stats.deletes++; continue; }
      const p = w.update.name.split('/documents/')[1];
      const cur = db.get(p); const fields = cur ? structuredClone(cur.fields) : {};
      for (const k of (w.updateMask ? w.updateMask.fieldPaths : Object.keys(w.update.fields || {}))) { const ps = splitMask(k); let v = { mapValue: { fields: w.update.fields || {} } }; for (const q of ps) v = v && v.mapValue && v.mapValue.fields ? v.mapValue.fields[q] : undefined; setPath(fields, ps, v); }
      for (const t of w.updateTransforms || []) {
        const segs = splitMask(t.fieldPath);
        if (t.increment) { const old = getPath(fields, segs); setPath(fields, segs, { integerValue: String(Number(old && old.integerValue || 0) + Number(t.increment.integerValue)) }); tr.push(getPath(fields, segs)); }
        if (t.appendMissingElements) { const old = getPath(fields, segs); const vals = old && old.arrayValue ? old.arrayValue.values || [] : []; for (const v of t.appendMissingElements.values) if (!vals.some((x) => JSON.stringify(x) === JSON.stringify(v))) vals.push(v); setPath(fields, segs, { arrayValue: { values: vals } }); }
      }
      const bad = writeDoc(p, fields); if (bad) return bad;
    }
    return J({ writeResults: wr });
  }
  if (path.endsWith(':runQuery') || path.endsWith(':runAggregationQuery')) {
    const agg = path.endsWith(':runAggregationQuery');
    const parent = path.replace(/:run(Aggregation)?Query$/, '');
    const q = agg ? body.structuredAggregationQuery.structuredQuery : body.structuredQuery;
    const from = q.from[0];
    let rows = [...db.entries()].filter(([p]) => {
      if (from.allDescendants) return p.startsWith(parent + '/');
      const rest = parent ? (p.startsWith(parent + '/') ? p.slice(parent.length + 1) : null) : p;
      if (rest == null) return false; const s = rest.split('/'); return s.length === 2 && s[0] === from.collectionId;
    });
    const test = (w, [p, d]) => {
      if (!w) return true;
      if (w.compositeFilter) return w.compositeFilter.filters.every((x) => test(x, [p, d]));
      const ff = w.fieldFilter; const fp = ff.field.fieldPath;
      if (fp === '__name__') return (ff.value.arrayValue.values || []).some((v) => v.referenceValue === nameOf(p));
      const v = getPath(d.fields, splitMask(fp)); if (!v) return false; const a = fromVal(v), b = fromVal(ff.value);
      return ff.op === 'EQUAL' ? a === b : ff.op === 'GREATER_THAN_OR_EQUAL' ? a >= b : ff.op === 'LESS_THAN' ? a < b : false;
    };
    rows = rows.filter((r) => test(q.where, r)).sort((a, b) => a[0] < b[0] ? -1 : 1);
    if (q.orderBy && q.orderBy[0].field.fieldPath !== '__name__') { const fp = q.orderBy[0].field.fieldPath, dir = q.orderBy[0].direction === 'DESCENDING' ? -1 : 1; rows = rows.filter(([, d]) => d.fields[fp]).sort((a, b) => (fromVal(a[1].fields[fp]) < fromVal(b[1].fields[fp]) ? -1 : 1) * dir); }
    if (q.limit) rows = rows.slice(0, q.limit);
    stats.reads += Math.max(1, agg ? Math.ceil(rows.length / 1000) : rows.length);
    if (agg) return J([{ result: { aggregateFields: { n: { integerValue: String(rows.length) } } } }]);
    return J(rows.length ? rows.map(([p, d]) => ({ document: { name: nameOf(p), fields: d.fields } })) : [{ readTime: 'x' }]);
  }
  const segs = path.split('/');
  if (method === 'GET' && segs.length % 2 === 1) {
    const docs = [...db.entries()].filter(([p]) => p.startsWith(path + '/') && p.split('/').length === segs.length + 1).sort((a, b) => a[0] < b[0] ? -1 : 1);
    stats.reads += Math.max(1, docs.length);
    return J({ documents: docs.map(([p, d]) => ({ name: nameOf(p), fields: d.fields })) });
  }
  if (method === 'GET') { stats.reads++; const d = db.get(path); return d ? J({ name: nameOf(path), fields: d.fields, updateTime: d.updateTime }) : J({ error: { code: 404 } }, 404); }
  if (method === 'DELETE') { db.delete(path); stats.deletes++; return J({}); }
  if (method === 'PATCH') {
    const mask = u.searchParams.getAll('updateMask.fieldPaths');
    const cur = db.get(path);
    const ut = u.searchParams.get('currentDocument.updateTime');
    if (ut && (!cur || cur.updateTime !== ut)) return J({ error: { code: 400, status: 'FAILED_PRECONDITION', message: 'FAILED_PRECONDITION' } }, 400);
    if (u.searchParams.get('currentDocument.exists') === 'true' && !cur) return J({ error: { code: 404, status: 'NOT_FOUND' } }, 404);
    let fields;
    if (!mask.length) fields = body.fields || {};
    else { fields = cur ? structuredClone(cur.fields) : {}; for (const k of mask) setPath(fields, splitMask(k), getPath(body.fields || {}, splitMask(k))); }
    const bad = writeDoc(path, fields); if (bad) return bad;
    return J({ name: nameOf(path), fields });
  }
  return J({ error: 'unhandled' }, 500);
}
export const fakeCache = { on: true, m: new Map(), async match(req) { if (!this.on) return undefined; const v = this.m.get(req.url); return v == null ? undefined : new Response(v); }, async put(req, res) { if (!this.on) return; this.m.set(req.url, await res.text()); } };
globalThis.caches = { default: fakeCache };
export let outside = [];
globalThis.fetch = async (url, init) => {
  url = String(url);
  const host = new URL(url).host;
  if (host === 'firestore.googleapis.com') return fakeFirestore(url, init);
  outside.push({ host, url, method: init && init.method });
  if (url.startsWith('https://www.googleapis.com/service_accounts/v1/jwk/')) return J({ keys: jwks }, 200, { 'Cache-Control': 'public, max-age=1' });
  if (host === 'oauth2.googleapis.com') return J({ access_token: 'fake-access', expires_in: 3600 });
  if (host === 'identitytoolkit.googleapis.com') {
    const b = JSON.parse(init.body); stats.idtk.push({ url, b });
    if (url.endsWith('accounts:lookup')) return J({ users: (stats.people || []).filter((x) => x.localId === b.localId[0]) });
    if (url.endsWith(':sendOobCode')) return (b.email || '').startsWith('nobody') ? J({ error: { message: 'EMAIL_NOT_FOUND' } }, 400) : J({ oobLink: 'https://x.firebaseapp.com/__/auth/action?mode=x&oobCode=CODE' + stats.idtk.length });
    return J({});
  }
  if (host === 'api.resend.com') {
    let raw = init.body; if (raw instanceof Blob) raw = await raw.text();
    let parsed = null; try { parsed = JSON.parse(raw); } catch (e) { parsed = { unparseable: true, raw: raw.slice(0, 300) }; }
    if (parsed.attachments) parsed.attachments = parsed.attachments.map((a) => ({ ...a, content: String(a.content).slice(0, 24) + '...(' + String(a.content).length + ')' }));
    stats.emails.push(parsed);
    return stats.resendStatus === 200 ? J({ id: 'email-' + stats.emails.length }) : J({ name: 'daily_quota_exceeded', message: 'You have reached your daily email sending quota' }, stats.resendStatus);
  }
  if (host === 'api.anthropic.com') {
    const b = JSON.parse(init.body); stats.claude.push(b);
    await new Promise((r) => setTimeout(r, 5));
    const img = (b.messages[0].content || []).find((c) => c.type === 'image');
    if (img && !/^\/9j\//.test(img.source.data)) return J({ type: 'error', error: { type: 'invalid_request_error', message: 'messages.0.content.0.image.source.base64.data: The image was specified using the image/jpeg media type, but does not appear to be a valid jpeg image' } }, 400);
    if (stats.claudeStatus !== 200) return J({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }, stats.claudeStatus);
    return J({ model: b.model, stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 15000, output_tokens: 4000 } });
  }
  if (host === 'world.openfoodfacts.org') { stats.off.push(url); return J({ status: 0, products: [] }); }
  if (host === 'api.nal.usda.gov') return J({ foods: [] });
  stats.push.push({ host, url });
  return new Response('', { status: 201 });
};

export const env = {
  DEMO_PROJECT_ID: DEMO, BETA_CODES_REQUIRED: '', SEND_FROM: 'reporting@mymedicaldaybook.co.uk',
  BRIDGE_KEY: 'operator-key-0123456789abcdef', ANTHROPIC_API_KEY: 'test-anthropic', RESEND_API_KEY: 'test-resend',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'sa@x.iam.gserviceaccount.com', project_id: REAL, private_key: saKey.privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
};
const vapid = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
env.VAPID_PRIVATE_KEY = JSON.stringify(vapid.privateKey.export({ format: 'jwk' }));

export const worker = (await import('../../worker/src/index.js'));
export const HOST = { custom: 'https://bridge.mymedicaldaybook.co.uk', dev: 'https://care-log-bridge.example.workers.dev' };
export async function call(path, { method = 'POST', tok, body, headers = {}, raw, ip = '203.0.113.7', host = HOST.custom } = {}) {
  const h = { 'CF-Connecting-IP': ip, ...headers };
  if (tok) h.Authorization = 'Bearer ' + tok;
  let b;
  if (raw !== undefined) b = raw; else if (body !== undefined) { b = JSON.stringify(body); h['Content-Type'] = h['Content-Type'] || 'application/json'; }
  const res = await worker.default.fetch(new Request(host + path, { method, headers: h, body: method === 'GET' ? undefined : b }), env);
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (e) {  }
  return { status: res.status, json, text, headers: Object.fromEntries(res.headers) };
}
export function circle(hid, members, extra = {}) {
  const owner = Object.keys(members)[0];
  put('households/' + hid, { name: 'Pat', owner, createdAt: new Date(), consent: { status: 'given' }, aiConsent: { version: 2 }, ...extra });
  for (const [uid, m] of Object.entries(members)) {
    put('households/' + hid + '/members/' + uid, { name: m.name || uid, role: m.role || 'family', relation: m.relation || '', ...(m.extra || {}) });
    put('users/' + uid, { household: hid, circles: [hid], name: m.name || uid, aiConsent: { version: 2 } });
  }
}
export function reset() { db.clear(); for (const k of ['calls', 'emails', 'claude', 'off', 'push', 'idtk']) stats[k].length = 0; stats.reads = stats.writes = stats.deletes = 0; outside.length = 0; fakeCache.m.clear(); fakeCache.on = true; stats.claudeStatus = 200; stats.resendStatus = 200; stats.fsDelay = 0; }
export const log = (...a) => console.log(...a);
