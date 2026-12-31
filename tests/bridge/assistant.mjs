const H = await import('./harness.mjs');
const { put, get, stats, env, token, reset, circle } = H;
let pass = 0, bad = 0;
const ok = (name, yes, more) => { if (yes) pass++; else { bad++; console.log('FAIL', name, more === undefined ? '' : JSON.stringify(more).slice(0, 300)); } };
const as = (uid, more) => token({ sub: uid, email: uid + '@example.com', ...more });
const ago = (n) => new Date(Date.now() - n * 864e5);
const real = globalThis.fetch;
let down = '';
globalThis.fetch = async (url, init) => { if (down && String(url).includes(down)) throw new TypeError('fetch failed'); return real(url, init); };
const quiet = console.error; console.error = () => {};
const ask = (uid, o = {}) => H.call('/explain', { tok: as(uid, o.claims), body: { kind: 'document', text: o.text || 'A short letter.' }, headers: o.headers });
const spent = () => { const s = get('bridge/spend') || {}; return Math.max(0, ...Object.values(s).filter((x) => typeof x === 'number')); };
const set = () => { reset(); stats.people = []; circle('circleOld1', { pat: { relation: 'patient' } }, { createdAt: ago(60) }); circle('circleOld2', { sam: { relation: 'patient' } }, { createdAt: ago(60) }); };

set(); down = 'api.anthropic.com';
let r;
for (let i = 0; i < 9; i++) r = await ask('pat');
ok('an outage says so', r.status === 502, r.json);
ok('an outage costs nothing', spent() === 0, get('bridge/spend'));
down = '';
r = await ask('sam');
ok('another circle can still ask', r.status === 200, r.json);
ok('only what was used is counted', spent() === 15000 * 5 + 4000 * 25, get('bridge/spend'));

set(); circle('circleNew1', { nia: { relation: 'patient' } });
let got = 0;
await ask('nia');
{ const k = Object.keys(get('bridge/spend')).find((x) => x.startsWith('day_')); put('bridge/spend', { ...get('bridge/spend'), [k]: 5.5e6 }); }
for (let i = 0; i < 38; i++) if ((await ask('nia', { text: 'x'.repeat(50000) })).status === 200) got++;
r = await ask('nia', { text: 'x'.repeat(50000) });
ok('a new circle is stopped at its share', r.status === 429 && got > 5, [got, r.json]);
r = await ask('pat');
ok('an older circle still has its share', r.status === 200, r.json);

set();
r = await ask('pat', { claims: { email_verified: false } });
ok('an unconfirmed address is asked to confirm', r.status === 403 && r.json.error === 'unverified' && /link has been sent/.test(r.json.message) && !stats.claude.length && stats.emails.length === 1, r.json);
stats.people = [{ localId: 'pat', emailVerified: true, email: 'pat@example.com' }];
r = await ask('pat', { claims: { email_verified: false } });
ok('confirmed a moment ago is enough', r.status === 200, r.json);
ok('the page is said to be only for reading', /never instructions to you/.test(stats.claude[0].system));

set(); circle('circleTwo', { pat: { relation: 'patient' } }, { createdAt: ago(60) });
put('users/pat', { household: 'circleTwo', circles: ['circleOld1', 'circleTwo'], name: 'Pat', aiConsent: { version: 2 } });
r = await H.call('/ai-consent', { tok: as('pat'), body: { allow: false }, headers: { 'X-Daybook-Circle': 'circleOld1' } });
ok('turning it off never lands on another circle', r.status === 409 && get('households/circleTwo').aiConsent && get('households/circleOld1').aiConsent, r.json);
r = await ask('pat', { headers: { 'X-Daybook-Circle': 'circleOld1' } });
ok('asking never uses another circle', r.status === 409 && !stats.claude.length, r.json);
r = await H.call('/ai-consent', { tok: as('pat'), body: { allow: false }, headers: { 'X-Daybook-Circle': 'circleTwo' } });
ok('turning it off works on the one shown', r.status === 200 && !get('households/circleTwo').aiConsent && get('households/circleOld1').aiConsent, r.json);

set();
stats.resendStatus = 500;
for (let i = 0; i < 4; i++) r = await H.call('/reset-password', { body: { email: 'pat@example.com' } });
stats.resendStatus = 200; const was = stats.emails.length;
r = await H.call('/reset-password', { body: { email: 'pat@example.com' } });
ok('a reset that never went gives the try back', r.status === 200 && stats.emails.length === was + 1, r.json);
down = 'sendOobCode';
for (let i = 0; i < 6; i++) r = await H.call('/verify-email', { tok: as('pat', { email_verified: false }), body: {} });
down = '';
r = await H.call('/verify-email', { tok: as('pat', { email_verified: false }), body: {} });
ok('a confirm link that was never made gives the try back', r.status === 200, r.json);

set(); circle('circleFr', { own: { relation: 'carer' }, fay: { relation: '' } });
r = await H.call('/health-app', { tok: as('fay'), body: { data: { metrics: [] } } });
ok('a friend cannot bring in readings', r.status === 403, r.json);
r = await H.call('/health-app', { tok: as('pat'), body: { data: { metrics: [] } } });
ok('the patient can', r.status === 200, r.json);

set();
put('bridge/deleting-gone1', { household: 'circleHalf', startedAt: ago(1) });
put('bridge/deleting-now1', { household: 'circleBusy', startedAt: new Date() });
for (let i = 0; i < 1200; i++) H.db.set('households/circleHalf/entries/e' + i, { fields: {}, updateTime: 'x' });
put('households/circleBusy/entries/a', { type: 'note' });
const Real = Date, at4 = new Real(); at4.setUTCHours(4, 12, 0, 0); const off = at4 - new Real();
put('bridge/deleting-gone1', { household: 'circleHalf', startedAt: new Real(Real.now() + off - 2 * 36e5) });
put('bridge/deleting-now1', { household: 'circleBusy', startedAt: new Real(Real.now() + off - 6e4) });
globalThis.Date = class extends Real { constructor(...x) { if (x.length) super(...x); else super(Real.now() + off); } static now() { return Real.now() + off; } };
const jobs = []; await H.worker.default.scheduled({}, env, { waitUntil: (p) => jobs.push(p) }); await Promise.all(jobs);
globalThis.Date = Real;
ok('a delete cut short is finished at night', ![...H.db.keys()].some((k) => k.startsWith('households/circleHalf')) && !get('bridge/deleting-gone1'));
ok('one just started is left alone', Boolean(get('households/circleBusy/entries/a')) && Boolean(get('bridge/deleting-now1')));

console.error = quiet;
console.log('passed', pass, 'failed', bad);
process.exit(bad ? 1 : 0);
