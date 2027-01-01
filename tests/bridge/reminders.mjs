const H = await import('./harness.mjs');
const { db, put, get, stats, env, token, reset, circle } = H;
const call = async (p, o) => { const x = await H.call(p, { body: o.body, tok: o.token, ip: o.ip }); return { status: x.status, body: x.json }; };
let pass = 0, bad = 0;
const ok = (name, yes, more) => { if (yes) pass++; else { bad++; console.log('FAIL', name, more === undefined ? '' : JSON.stringify(more).slice(0, 500)); } };
const as = (uid, more) => token({ sub: uid, email: uid + '@example.com', ...more });
const inner = globalThis.fetch;
let sentTo = [], refuse = '';
globalThis.fetch = async (url, init) => { if (String(url).includes('fcm.googleapis.com/v1')) { const m = JSON.parse(init.body).message; sentTo.push([m.token, m.notification.body]); if (m.token === refuse) return new Response('{}', { status: 503 }); return new Response('{}', { status: 200 }); } return inner(url, init); };
const Real = Date;
const clock = (iso) => { const off = new Real(iso) - new Real(); globalThis.Date = class extends Real { constructor(...x) { if (x.length) super(...x); else super(Real.now() + off); } static now() { return Real.now() + off; } }; };
const errs = []; globalThis.console.error = (...x) => errs.push(x.join(' '));
const run = async (iso) => { clock(iso); sentTo = []; const jobs = []; await H.worker.default.scheduled({}, env, { waitUntil: (p) => jobs.push(p) }); await Promise.all(jobs); return sentTo.map((x) => x[0]).sort(); };
const phone = (hid, id, uid) => put('households/' + hid + '/pushSubs/' + id, { kind: 'fcm', token: id, uid, private: false, addedAt: '2026-12-01T00:00:00Z' });
const med = (hid, id, times) => put('households/' + hid + '/medicines/' + id, { name: 'Med ' + id, dose: '1 tablet', times, active: true });
const part = (hid) => { let n = 0; for (const ch of hid) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n % 4; };
const planPath = (n) => 'bridge/reminderPlan' + (n || '');
const inPart = (hid) => [0, 1, 2, 3].filter((n) => { const d = get(planPath(n)); return d && d.households && d.households[hid]; });

reset(); clock('2027-01-05T06:00:00Z');
const ids = []; for (let i = 0; i < 100; i++) ids.push('circle' + String(i).padStart(3, '0') + 'xyz');
for (const h of ids) { circle(h, { ['p' + h]: { relation: 'patient', name: 'Pat' } }); phone(h, 'ph-' + h, 'p' + h); med(h, 'm1', ['08:00']); }
await run('2027-01-05T06:00:00Z'); await run('2027-01-05T06:01:00Z'); await run('2027-01-05T06:02:00Z');
ok('every circle is in its own part only', ids.every((h) => inPart(h).join() === String(part(h))), ids.map(inPart).slice(0, 8));
ok('all four parts are used', [0, 1, 2, 3].every((n) => ids.some((h) => part(h) === n)));
let got = await run('2027-01-05T08:01:00Z');
ok('every phone reminded once', got.length === 100 && new Set(got).size === 100, got.length);
got = await run('2027-01-05T08:02:00Z');
ok('not reminded twice', got.length === 0, got);
const tick = ids[7]; put('households/' + tick + '/entries/e1', { type: 'med', medId: 'm1', day: '2027-01-05', at: '2027-01-05T08:05:00Z', createdAt: '2027-01-05T08:05:00Z' });
got = await run('2027-01-05T08:31:00Z');
ok('second reminder to all but the one who took it', got.length === 99 && !got.includes('ph-' + tick), got.length);
await run('2027-01-06T00:01:00Z'); await run('2027-01-06T00:02:00Z'); await run('2027-01-06T00:03:00Z');
got = await run('2027-01-06T08:01:00Z');
ok('the next day too', got.length === 100 && new Set(got).size === 100, got.length);

const oldPlan = { ...get(planPath(0)), households: Object.assign({}, ...[0, 1, 2, 3].map((n) => get(planPath(n)).households)) };
for (const n of [1, 2, 3]) db.delete(planPath(n));
put(planPath(0), { ...oldPlan, built: '2027-01-06T08:01:00Z' });
for (const h of ids) med(h, 'm1', ['08:00', '10:00']);
for (const h of Object.keys(oldPlan.households)) oldPlan.households[h].times.push({ medId: 'm1', t: 600, name: 'Med m1', dose: '1 tablet' });
put(planPath(0), { ...oldPlan, built: '2027-01-06T08:01:00Z' });
got = await run('2027-01-06T10:01:00Z');
ok('moving from the one list: nobody missed', got.length === 100 && new Set(got).size === 100, got.length);
ok('moving from the one list: split after', ids.every((h) => inPart(h).join() === String(part(h))), ids.map(inPart).slice(0, 8));
got = await run('2027-01-06T10:02:00Z');
ok('moving from the one list: none twice', got.length === 0, got.length);

for (const n of [0, 1, 2, 3]) {
  const h = ids.find((x) => part(x) === n && x !== tick);
  med(h, 'm2', ['12:00']); clock('2027-01-06T11:00:00Z');
  const r = await call('/plan', { token: as('p' + h), body: { what: 'refresh' } });
  got = await run('2027-01-06T12:01:00Z');
  ok('a changed time is kept, part ' + n, r.status === 200 && r.body.times === 3 && got.join() === 'ph-' + h, [r, got]);
  put('households/' + h + '/medicines/m2', { name: 'Med m2', times: ['12:00'], active: false }); clock('2027-01-06T12:02:00Z'); await call('/plan', { token: as('p' + h), body: {} });
  got = await run('2027-01-06T12:31:00Z');
  ok('a stopped medicine is quiet, part ' + n, got.length === 0, got);
}
const gone = ids.find((x) => part(x) === 2); clock('2027-01-06T13:00:00Z');
let r = await call('/circle-delete', { token: as('p' + gone), body: { confirm: 'DELETE' } });
ok('a deleted circle leaves the list', r.status === 200 && inPart(gone).length === 0, [r, inPart(gone)]);

for (const h of ids.slice(20)) for (const k of [...db.keys()]) if (k === 'households/' + h || k.startsWith('households/' + h + '/')) db.delete(k);
await run('2027-01-07T00:01:00Z'); await run('2027-01-07T00:02:00Z');
ok('circles that have gone are dropped from every part', ids.slice(20).every((h) => inPart(h).length === 0) && ids.slice(0, 20).filter((h) => h !== gone).every((h) => inPart(h).length === 1));

const setup = (n) => { reset(); const h = ids.find((x) => part(x) === n); circle(h, { pat: { relation: 'patient', name: 'Pat' }, car: { relation: 'carer', name: 'Cara' } }); phone(h, 'patphone', 'pat'); phone(h, 'carphone', 'car'); med(h, 'm1', ['21:00']); return h; };
for (const n of [0, 3]) {
  const h = setup(n); await run('2027-01-05T06:00:00Z'); clock('2027-01-05T14:00:00Z');
  const base = { medId: 'm1', medName: 'Med m1', dose: '1 tablet', at: '2027-01-05T14:15:00Z', createdAt: '2027-01-05T14:00:00Z', sent: false };
  put('households/' + h + '/reminders/o1', { ...base, phone: 'carphone' });
  await call('/plan', { token: as('car'), body: { what: 'oneoff' } });
  ok('remind me: not early', (await run('2027-01-05T14:10:00Z')).length === 0);
  got = await run('2027-01-05T14:16:00Z');
  ok('remind me: only the phone that asked', got.join() === 'carphone', got);
  ok('remind me: once', (await run('2027-01-05T14:17:00Z')).length === 0);
  clock('2027-01-05T15:00:00Z');
  put('households/' + h + '/reminders/o2', { ...base, at: '2027-01-05T15:15:00Z', createdAt: '2027-01-05T15:00:00Z' });
  await call('/plan', { token: as('car'), body: { what: 'oneoff' } });
  got = await run('2027-01-05T15:16:00Z');
  ok('remind me from an older app: every phone', got.join() === 'carphone,patphone', got);
  clock('2027-01-05T16:00:00Z');
  put('households/' + h + '/reminders/o3', { ...base, phone: 'lostphone', at: '2027-01-05T16:15:00Z', createdAt: '2027-01-05T16:00:00Z' });
  await call('/plan', { token: as('car'), body: { what: 'oneoff' } });
  got = await run('2027-01-05T16:16:00Z');
  ok('remind me: that phone has gone, so the rest hear', got.join() === 'carphone,patphone', got);
}
const nudge = async (fix) => { const h = setup(1); put('households/' + h + '/profile/main', { stretchNudge: true }); if (fix) fix(h); await run('2027-01-05T06:00:00Z'); return run('2027-01-05T10:01:00Z'); };
got = await nudge(); ok('exercise: only the patient', got.join() === 'patphone', got);
got = await nudge((h) => db.delete('households/' + h + '/pushSubs/patphone')); ok('exercise: patient has no phone, nobody', got.length === 0, got);
got = await nudge((h) => put('households/' + h + '/entries/x', { type: 'exercise', day: '2027-01-05', at: '2027-01-05T09:00:00Z' })); ok('exercise: done already, nobody', got.length === 0, got);
got = await nudge((h) => put('households/' + h + '/members/pat', { name: 'Pat', role: 'family', relation: '' })); ok('exercise: nobody marked as patient, all as before', got.join() === 'carphone,patphone', got);

let h = setup(2); clock('2027-01-05T09:00:00Z');
r = await call('/member-see', { token: as('car'), body: { myName: '  Caroline ' } });
ok('carer changes own name', r.status === 200 && get('households/' + h + '/members/car').name === 'Caroline' && get('users/car').name === 'Caroline', r);
ok('nothing else changes', get('households/' + h).name === 'Pat' && get('households/' + h + '/members/pat').name === 'Pat' && get('households/' + h + '/members/car').relation === 'carer' && get('households/' + h + '/members/car').role === 'family' && get('users/car').household === h);
r = await call('/member-see', { token: as('pat'), body: { myName: 'Patricia', uid: 'car' } });
ok('patient changes own name, not another', r.status === 200 && get('households/' + h + '/members/pat').name === 'Patricia' && get('households/' + h).patientName === 'Patricia' && get('households/' + h + '/members/car').name === 'Caroline', r);
r = await call('/member-see', { token: as('car'), body: { myName: 'a@b.com' } }); ok('an email is not a name', r.status === 400, r);
r = await call('/member-see', { token: as('car'), body: { myName: '   ' } }); ok('an empty name is refused', r.status === 400, r);
r = await call('/member-see', { token: as('stranger'), body: { myName: 'Eve' } }); ok('a stranger has nothing to rename', r.status >= 400 && !get('users/stranger'), r);
let last = 0; for (let i = 0; i < 12; i++) last = (await call('/member-see', { token: as('car'), body: { myName: 'Name' + 'abcdefghijkl'[i] } })).status;
ok('ten a day', last === 429, last);

h = setup(2); clock('2027-01-05T09:00:00Z');
put('households/' + h, { ...get('households/' + h), createdAt: '2026-01-05T09:00:00Z' });
put('households/' + h + '/profile/main', { calls: [{ label: 'Nurse', email: 'nurse@example.com' }] });
const pdf = Buffer.from('%PDF-1.4 test').toString('base64') + ''; const good = pdf + 'A'.repeat((4 - pdf.length % 4) % 4);
const send = (uid) => call('/send-report', { token: as(uid), body: { kind: 'notes', to: 'nurse@example.com', toName: 'Nurse', subject: 'Report', text: 'Hello', filename: 'r', pdf: good } });
r = await send('car'); let mail = stats.emails.at(-1);
ok('a carer sends: names whose diary it is', r.status === 200 && /a health diary kept for Pat between/.test(mail.text) && /Cara sent this/.test(mail.text), [r, mail && mail.text]);
r = await send('pat'); mail = stats.emails.at(-1);
ok('the patient sends: their own diary', r.status === 200 && /a health diary they keep between/.test(mail.text), [r, mail && mail.text]);

reset(); clock('2027-01-05T09:00:00Z');
circle('circleOne1', { me: { relation: 'carer', name: 'Me' } }); circle('circleTwo2', { me: { relation: 'carer', name: 'Me' } });
put('users/me', { household: 'circleOne1', circles: ['circleOne1', 'circleTwo2'], name: 'Me' });
put('households/circleOne1/entries/a', { type: 'note' }); put('households/circleTwo2/entries/b', { type: 'note' });
r = await call('/account-delete', { token: as('me'), body: { confirm: 'DELETE' } });
ok('two circles: the account alone still cannot go', r.status === 409 && get('households/circleOne1/entries/a') && get('users/me'), r);
r = await call('/circle-delete', { token: as('me'), body: { confirm: 'DELETE' } });
ok('two circles: this one goes', r.status === 200 && r.body.done && r.body.kept === true && ![...db.keys()].some((k) => k.startsWith('households/circleOne1')), r);
ok('two circles: the other is untouched', get('households/circleTwo2') && get('households/circleTwo2/entries/b') && get('households/circleTwo2/members/me') && get('households/circleTwo2').owner === 'me');
ok('two circles: sign-in stays, on the other', get('users/me') && get('users/me').household === 'circleTwo2' && !get('bridge/gone-me') && !get('bridge/deleting-me') && !stats.idtk.some((x) => /delete/i.test(x.url)), get('users/me'));
r = await call('/circle-delete', { token: as('me'), body: { confirm: 'DELETE' } });
ok('two circles: then the last one closes the account', r.status === 200 && r.body.done && !r.body.kept && !get('users/me') && !get('households/circleTwo2') && get('bridge/gone-me'), r);
reset(); circle('circleOne1', { me: { relation: 'patient', name: 'Me' } }); circle('circleTwo2', { you: { relation: 'patient', name: 'You' }, me: { relation: 'carer', name: 'Me' } });
put('users/me', { household: 'circleOne1', circles: ['circleOne1', 'circleTwo2'], name: 'Me' });
r = await call('/circle-delete', { token: as('me'), body: { confirm: 'DELETE' } });
ok('only helping in the other: account goes, other circle stays', r.body.done && !r.body.kept && !get('users/me') && get('households/circleTwo2/members/you') && !get('households/circleTwo2/members/me'), r);
circle('circleSix6', { boss: { relation: 'patient', name: 'Boss' }, hel: { relation: 'carer', name: 'Hel' } });
r = await call('/circle-delete', { token: as('hel'), body: { confirm: 'DELETE' } });
ok('a helper still cannot delete a circle', r.status === 403 && get('households/circleSix6'), r);
reset(); clock('2027-01-05T06:00:00Z');
for (const [h, at] of [['circleLate1', '09:10'], ['circleEarly2', '09:55']]) { circle(h, { ['p' + h]: { relation: 'patient', name: 'Pat' } }); phone(h, 'ph-' + h, 'p' + h); med(h, 'm1', ['07:00', '10:00']); }
for (const mm of ['00', '01', '02', '03']) await run('2027-01-05T06:' + mm + ':00Z');
for (const [h, at] of [['circleLate1', '09:10'], ['circleEarly2', '09:55']]) put('households/' + h + '/entries/e1', { type: 'med', medId: 'm1', day: '2027-01-05', at: '2027-01-05T' + at + ':00Z', createdAt: '2027-01-05T' + at + ':00Z' });
const close = await run('2027-01-05T10:01:00Z');
ok('07:00 taken at 09:10 still gets its 10:00 reminder', close.includes('ph-circleLate1'), close);
ok('10:00 taken at 09:55 is not reminded', !close.includes('ph-circleEarly2'), close);
reset(); clock('2027-01-05T06:00:00Z');
circle('circleFail1', { pat: { relation: 'patient', name: 'Pat' }, car: { relation: 'carer', name: 'Cara' } }); phone('circleFail1', 'pf', 'pat'); phone('circleFail1', 'cf', 'car'); med('circleFail1', 'm1', ['08:00']);
for (const mm of ['00', '01', '02', '03']) await run('2027-01-05T06:' + mm + ':00Z');
refuse = 'pf'; const f1 = await run('2027-01-05T08:01:00Z'); const f2 = await run('2027-01-05T08:02:00Z'); refuse = ''; const f3 = await run('2027-01-05T08:03:00Z'); const f4 = await run('2027-01-05T08:04:00Z');
ok('only the phone that failed is tried again', f1.join() === 'cf,pf' && f2.join() === 'pf' && f3.join() === 'pf' && !f4.length, [f1, f2, f3, f4]);
for (const first of [true, false]) {
  reset(); clock('2027-01-05T06:00:00Z'); circle('circlePair1', { pat: { relation: 'patient', name: 'Pat' } }); phone('circlePair1', 'pp', 'pat'); med('circlePair1', 'm1', ['08:00']);
  for (const mm of ['00', '01', '02', '03']) await run('2027-01-05T06:' + mm + ':00Z');
  if (!first) put('households/circlePair1/bridge/reminderLog', { day: '2027-01-05', sent: {} });
  clock('2027-01-05T08:01:00Z'); sentTo = []; const jobs = [];
  for (let i = 0; i < 2; i++) H.worker.default.scheduled({}, env, { waitUntil: (p) => jobs.push(p) });
  await Promise.all(jobs);
  ok('two runs at once send one reminder, ' + (first ? 'no log yet' : 'log there'), sentTo.length === 1, sentTo);
  ok('and none after', !(await run('2027-01-05T08:02:00Z')).length);
}
reset(); clock('2027-01-05T06:00:00Z'); circle('circleStop1', { pat: { relation: 'patient', name: 'Pat' } }); phone('circleStop1', 'ps', 'pat'); med('circleStop1', 'm1', ['08:00']);
for (const mm of ['00', '01', '02', '03']) await run('2027-01-05T06:' + mm + ':00Z');
put('households/circleStop1/bridge/reminderLog', { day: '2027-01-05', sent: {}, claim: new Date('2027-01-05T08:00:30Z') });
const s1 = await run('2027-01-05T08:02:00Z'), s2 = await run('2027-01-05T08:05:30Z');
ok('a run that stopped half way is picked up by the next', !s1.length && s2.join() === 'ps', [s1, s2]);
globalThis.Date = Real;
console.log('errors logged', errs.length, errs.slice(0, 5));
console.log('passed', pass, 'failed', bad);
process.exit(bad ? 1 : 0);
