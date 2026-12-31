const H = await import('./harness.mjs');
const { db, put, get, env, token, reset, circle, call } = H;
let pass = 0, bad = 0;
const ok = (n, y, m) => { if (y) pass++; else { bad++; console.log('FAIL', n, m === undefined ? '' : JSON.stringify(m).slice(0, 300)); } };
const as = (uid) => token({ sub: uid, email: uid + '@example.com' });
const inner = globalThis.fetch;
let sent = [], refuse = '', fail = null;
globalThis.fetch = async (url, init) => {
  url = String(url);
  const m = (init && init.method) || 'GET', b = String((init && init.body) || '');
  if (url.includes('fcm.googleapis.com/v1')) { const x = JSON.parse(b).message; sent.push(x.token + ' ' + x.notification.body); return new Response('{}', { status: x.token === refuse ? 503 : 200 }); }
  if (fail && fail(url, m, b)) return new Response('{"error":{"code":503}}', { status: 503 });
  return inner(url, init);
};
const Real = Date;
const clock = (iso) => { const off = new Real(iso) - new Real(); globalThis.Date = class extends Real { constructor(...x) { if (x.length) super(...x); else super(Real.now() + off); } static now() { return Real.now() + off; } }; };
globalThis.console.error = () => {};
const run = async (iso) => { clock(iso); sent = []; const jobs = []; try { await H.worker.default.scheduled({}, env, { waitUntil: (p) => jobs.push(p) }); } catch (e) { sent.push('threw'); } await Promise.allSettled(jobs); return sent; };
const A = 'homeabcdefghijklmnop', at = 'households/' + A;
const phone = (id) => put(at + '/pushSubs/' + id, { kind: 'fcm', token: id, uid: 'pat', private: false, addedAt: '2026-12-01T00:00:00Z' });

const once = (test) => { let n = 0; return (...x) => test(...x) && n++ === 0; };
for (const [label, f] of [
  ['the list of circles', once((u, m, b) => /"collectionId":"households"/.test(b))],
  ['a read of the medicines', once((u) => /\/medicines/.test(u))],
  ['a read of the treatment day', once((u) => /days\/2027-01-06/.test(u))]
]) {
  reset(); clock('2027-01-05T06:00:00Z'); circle(A, { pat: { relation: 'patient' } }); phone('ph');
  const med = (id, t, more) => put(at + '/medicines/' + id, { name: id, dose: '1', times: [t], active: true, ...more });
  med('Starts', '09:00', { courseStart: '2027-01-06' }); med('Other', '10:00', { everyDays: 2, everyFrom: '2027-01-06' }); med('Treat', '11:00', { treatmentDays: true, treatAfter: 0 });
  put(at + '/days/2027-01-06', { chemo: true, treatment: 'chemo' });
  for (const t of ['06:00', '06:05']) await run('2027-01-05T' + t + ':30Z');
  fail = f; await run('2027-01-06T00:00:30Z'); fail = null;
  for (const t of ['00:05', '00:10', '08:55']) await run('2027-01-06T' + t + ':30Z');
  const got = []; for (const h of ['09', '10', '11']) got.push(...await run('2027-01-06T' + h + ':00:30Z'));
  ok('reminders survive a failure of ' + label, ['Starts', 'Other', 'Treat'].every((x) => got.some((y) => y.includes(x))), got);
}

reset(); clock('2027-01-05T06:00:00Z'); circle(A, { pat: { relation: 'patient' } }); phone('ph');
put(at + '/medicines/w', { name: 'Weekly', dose: '1', times: ['10:00'], active: true, everyDays: 7, everyFrom: '2027-01-12' });
const early = await run('2027-01-05T10:00:30Z'), due = await run('2027-01-12T10:00:30Z');
ok('a weekly medicine waits for its next due day', !early.length && due.length === 1, [early, due]);

reset(); clock('2027-01-05T20:00:00Z'); circle(A, { pat: { relation: 'patient' } }); phone('good'); phone('poor');
put(at + '/medicines/m', { name: 'Late', dose: '1', times: ['23:45'], active: true });
await run('2027-01-05T20:00:30Z'); refuse = 'poor';
let good = 0; for (const t of ['2027-01-05T23:45', '2027-01-05T23:55', '2027-01-06T00:00', '2027-01-06T00:05']) good += (await run(t + ':30Z')).filter((x) => x.startsWith('good')).length;
refuse = ''; ok('a phone is told once across midnight', good === 1, good);

for (const [label, f] of [['reading the invites', (u) => /\/invites/.test(u)], ['saving', (u, m, b) => u.includes(':commit') && /"delete"/.test(b)]]) {
  reset(); clock('2027-01-05T12:00:00Z'); circle(A, { own: { relation: 'carer' }, sam: { relation: 'friend' } }); put(at + '/entries/e1', { type: 'note' });
  fail = f; const r = await call('/circle-delete', { tok: as('own'), body: { confirm: 'DELETE' } }); fail = null;
  await run('2027-01-06T04:12:30Z');
  ok('a delete that failed at ' + label + ' is not finished at night', r.status === 500 && get(at) && get(at + '/entries/e1') && get('users/own') && get('users/sam'));
}
reset(); clock('2027-01-05T12:00:00Z'); circle(A, { own: { relation: 'carer' }, sam: { relation: 'friend' } }); put(at + '/entries/e1', { type: 'note' });
put('users/sam', { household: A, circles: [A, 'nextabcdefghijklmnop'], name: 'Sam' });
fail = (u, m, b) => /allDescendants/.test(b); await call('/circle-delete', { tok: as('own'), body: { confirm: 'DELETE' } }); fail = null;
ok('a started delete is off every screen', !get('users/own') && get('users/sam').household === 'nextabcdefghijklmnop' && !get('users/sam').circles.includes(A) && get('bridge/deleting-own'), get('users/sam'));
await run('2027-01-06T04:12:30Z');
ok('a started delete is finished at night', ![...db.keys()].some((k) => k.startsWith(at)) && !get('bridge/deleting-own') && get('users/sam'));
reset(); clock('2027-01-05T12:00:00Z'); circle(A, { own: { relation: 'carer' } }); put('bridge/deleting-own', { household: A, startedAt: new Date('2027-01-01T00:00:00Z') });
await run('2027-01-06T04:12:30Z'); ok('an old mark on a circle still in use is dropped', get(at) && get('users/own') && !get('bridge/deleting-own'));
clock('2027-01-06T12:00:00Z'); const full = await call('/circle-delete', { tok: as('own'), body: { confirm: 'DELETE' } });
ok('an ordinary delete still works', full.status === 200 && full.json.done && !get(at) && !get('users/own'), full.json);

globalThis.Date = Real;
const day = new Date(Date.now() - 864e5).toISOString().slice(0, 10), night = at + '/entries/' + day + '_sleep';
const body = { source: 'apple-health-app', data: { metrics: [{ name: 'sleep_analysis', units: 'hr', data: [{ sleepStart: day + ' 00:10:00 +0000', sleepEnd: day + ' 08:10:00 +0000', asleep: 8 }] }] } };
reset(); circle(A, { pat: { relation: 'patient' } });
await call('/health-app', { tok: as('pat'), body }); ok('a night comes in', get(night) && get(night).value === 480);
put(night, { ...get(night), value: 390, wokeAt: '06:40', byHand: true });
await call('/health-app', { tok: as('pat'), body });
ok('a corrected night is kept', get(night).value === 390 && get(night).wokeAt === '06:40' && get(night).watch.value === 480, get(night));

for (const [label, f] of [['the member', (u, m) => m === 'PATCH' && /members/.test(u)], ['the pointer', (u, m, b) => m !== 'GET' && /users\/new/.test(u + b)]]) {
  reset(); circle(A, { pat: { relation: 'patient' } });
  const code = (await call('/invite', { tok: as('pat'), body: { name: 'New', relation: 'friend', role: 'readonly' } })).json.code;
  fail = f; const one = await call('/join', { tok: as('new'), body: { code, name: 'New' } }); fail = null;
  const thief = await call('/join', { tok: as('thief'), body: { code, name: 'T' } });
  const two = await call('/join', { tok: as('new'), body: { code, name: 'New' } });
  ok('a join that failed at ' + label + ' can be finished', one.status === 500 && two.status === 200 && get('users/new').household === A && get(at + '/members/new').role === 'readonly', two.json);
  ok('nobody else can use it, after ' + label, thief.status === 400 && !get(at + '/members/thief'));
  ok('it is spent, after ' + label, (await call('/join', { tok: as('thief'), body: { code, name: 'T' } })).status === 400);
}
{
  const home = () => { reset(); circle(A, { pat: { relation: 'patient' } }); put(at + '/profile/main', { calls: [{ label: 'Nurse', email: 'nurse@example.com' }] }); };
  home();
  const keys = [], bodies = [], id = 'a'.repeat(32), before = globalThis.fetch;
  let answer = 200;
  globalThis.fetch = async (url, init) => {
    if (!String(url).includes('api.resend.com')) return before(url, init);
    const head = new Headers(init.headers), text = init.body instanceof Blob ? await init.body.text() : String(init.body);
    keys.push(head.get('Idempotency-Key')); bodies.push(text);
    return new Response(answer === 200 ? '{"id":"email-1"}' : '{"name":"invalid_idempotent_request"}', { status: answer });
  };
  const pdf = Buffer.from('%PDF-1.4\n' + 'x'.repeat(400) + '\n%%EOF').toString('base64');
  const send = (more) => call('/send-report', { tok: as('pat'), body: { kind: 'notes', to: 'nurse@example.com', toName: 'Nurse', subject: 'Report', text: 'Hello', filename: 'r', pdf, ...more } });
  const one = await send({ once: id }), two = await send({ once: id });
  ok('a report sent again carries the same mark', one.status === 200 && two.status === 200 && keys[0] === 'report-pat-' + id && keys[1] === keys[0], [one.json, keys]);
  ok('and the same words', bodies[0] === bodies[1]);
  home(); await send({}); await send({ once: 'not a mark' });
  ok('no mark, or a bad one, sends as before', keys.length === 4 && keys[2] === null && keys[3] === null, keys);
  home(); answer = 409; const three = await send({ once: id });
  ok('already sent is said plainly', three.status === 409 && /already been sent/.test(three.json.message), three.json);
  globalThis.fetch = before;
}
console.log('passed', pass, 'failed', bad);
process.exit(bad ? 1 : 0);
