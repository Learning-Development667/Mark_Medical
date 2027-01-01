import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, collection, getDocs, query, where } from 'firebase/firestore';

const A = 'houseA', B = 'houseB';
const PAT = 'uid-pat', ALEX = 'uid-alex', PRIYA = 'uid-priya', VIV = 'uid-viv', JANE = 'uid-jane', SAM = 'uid-sam', OLLIE = 'uid-ollie', PIP = 'uid-pip';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'daybook-rules-test',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
  });
});
after(async () => { await env.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const put = (path, data) => setDoc(doc(db, path), data);
    await put(`households/${A}`, { name: 'Pat and Alex', owner: PAT });
    await put(`households/${A}/members/${PAT}`, { name: 'Pat', role: 'family', relation: 'patient' });
    await put(`households/${A}/members/${ALEX}`, { name: 'Alex', role: 'family', relation: 'carer' });
    await put(`households/${A}/members/${PRIYA}`, { name: 'Priya', role: 'readonly', relation: '' });
    await put(`households/${A}/members/${VIV}`, { name: 'Viv', role: 'viewer', relation: '' });
    await put(`households/${A}/members/${OLLIE}`, { name: 'Ollie', role: 'readonly', relation: '', see: ['medicines', 'treatment', 'pain'], seeTypes: ['med', 'pain', 'symptom', 'bowel', 'track', 'checkinpart'], seeCols: ['medicines', 'days'] });
    await put(`households/${A}/members/${PIP}`, { name: 'Pip', role: 'readonly', relation: '', see: ['wellbeing'], seeTypes: ['mood'], seeCols: ['daymood'] });
    await put(`households/${B}`, { name: 'Jane', owner: JANE });
    await put(`households/${B}/members/${JANE}`, { name: 'Jane', role: 'family', relation: 'patient' });
    for (const [uid, hid] of [[PAT, A], [ALEX, A], [PRIYA, A], [VIV, A], [OLLIE, A], [PIP, A], [JANE, B]]) await put(`users/${uid}`, { household: hid });
    await put(`users/${SAM}`, { household: 'nowhere' });
    await put(`households/${A}/entries/e-med`, { type: 'med', day: '2026-09-29', medName: 'Creon', addedBy: 'Pat' });
    await put(`households/${A}/entries/e-skip`, { type: 'medskip', day: '2026-09-29', medName: 'Creon', slot: '08:00', why: 'Refused', addedBy: 'Pat' });
    await put(`households/${A}/entries/e-food`, { type: 'food', day: '2026-09-29', note: 'Toast', addedBy: 'Pat' });
    await put(`households/${A}/entries/e-note`, { type: 'note', day: '2026-09-29', note: 'Tired', addedBy: 'Pat' });
    await put(`households/${A}/entries/2026-09-29_morning`, { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 3, mood: 4, uid: PAT });
    await put(`households/${A}/entries/2026-09-29_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-09-29', pain: 3, uid: PAT });
    await put(`households/${A}/medicines/m1`, { name: 'Creon', dose: '2 capsules', kind: 'scheduled', active: true });
    await put(`households/${A}/documents/d1`, { title: 'Clinic letter', docDate: '2026-09-20', kind: 'text', text: 'Hello' });
    await put(`households/${A}/documents/d1/pages/1`, { data: 'abc', width: 1, height: 1 });
    await put(`households/${A}/profile/main`, { calls: [] });
    await put(`households/${A}/days/2026-09-29`, { chemo: true });
    await put(`households/${A}/daymood/2026-09-29`, { mood: 4 });
    await put(`households/${A}/exercise/2026-09-29`, { day: '2026-09-29', steps: 1200 });
    await put(`households/${A}/meals/meal1`, { name: 'Porridge' });
    await put(`households/${A}/nutrition/2026-09-29`, { kcal: 1800 });
    await put(`households/${A}/recordings/r1`, { questionId: 'q1', seconds: 12 });
    await put(`households/${A}/recordings/r1/parts/0`, { n: 0, data: 'abc' });
    await put(`households/${A}/pushSubs/p1`, { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', private: true, uid: PAT });
    await put(`households/${A}/pushSubs/p-old`, { endpoint: 'https://fcm.googleapis.com/fcm/send/old', private: true });
    await put(`households/${A}/bridge/explainLog`, { day: '2026-09-29', calls: 3 });
    await put(`households/${A}/private/health`, { key: 'secret-key-A' });
    await put(`households/${A}/private/consent`, { status: 'given', byName: 'Pat' });
    await put(`households/${A}/invites/code1`, { role: 'family', used: false });
    await put(`households/${B}/entries/e-jane`, { type: 'med', day: '2026-09-29', medName: 'Dalteparin', addedBy: 'Jane' });
    await put(`households/${B}/medicines/mj`, { name: 'Dalteparin', kind: 'scheduled', active: true });
    await put(`healthKeys/abc123`, { household: A });
    await put(`inviteCodes/code1`, { household: A });
    await put(`betaCodes/BETA1`, { label: 'A ward', active: true, uses: 0 });
    await put(`feedback/f1`, { household: A, text: 'The button did nothing' });
    await put(`bridge/global`, { day: '2026-09-29', households: 1 });
    await put(`entries/old1`, { type: 'note', day: '2026-09-01', note: 'Old' });
  });
});

const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const read = (uid, path) => getDoc(doc(as(uid), path));
const write = (uid, path, data) => setDoc(doc(as(uid), path), data);
const list = (uid, path) => getDocs(collection(as(uid), path));

test('the agreement record is read by family only and written by nobody', async () => {
  for (const who of [PAT, ALEX]) await assertSucceeds(read(who, `households/${A}/private/consent`));
  for (const who of [PRIYA, VIV, OLLIE, PIP, JANE, SAM, null]) await assertFails(read(who, `households/${A}/private/consent`));
  await assertFails(write(PAT, `households/${A}/private/consent`, { status: 'given' }));
});

test('family reads and writes everything in their own household', async () => {
  await assertSucceeds(read(PAT, `households/${A}/entries/e-food`));
  await assertSucceeds(read(PAT, `households/${A}/documents/d1/pages/1`));
  await assertSucceeds(read(PAT, `households/${A}/profile/main`));
  await assertSucceeds(list(PAT, `households/${A}/entries`));
  await assertSucceeds(write(PAT, `households/${A}/entries/new1`, { type: 'note', day: '2026-09-29', note: 'Fine', uid: PAT }));
  await assertSucceeds(write(ALEX, `households/${A}/medicines/m2`, { name: 'Paracetamol', kind: 'prn', active: true }));
  await assertSucceeds(updateDoc(doc(as(PAT), `households/${A}/profile/main`), { proteinTarget: 100 }));
  await assertSucceeds(deleteDoc(doc(as(PAT), `households/${A}/meals/meal1`)));
  await assertSucceeds(write(PAT, `households/${A}/pushSubs/p2`, { endpoint: 'https://web.push.apple.com/abc', uid: PAT }));
  await assertSucceeds(write(PAT, `households/${A}/documents/d1/pages/2`, { data: 'x'.repeat(1000), width: 1, height: 1 }));
  await assertSucceeds(read(PAT, `households/${A}`));
  await assertSucceeds(read(PAT, `households/${A}/members/${ALEX}`));
  await assertSucceeds(read(PAT, `users/${PAT}`));
});

test('a member of one household cannot read or write another', async () => {
  await assertFails(read(JANE, `households/${A}/entries/e-med`));
  await assertFails(read(JANE, `households/${A}/medicines/m1`));
  await assertFails(read(JANE, `households/${A}/documents/d1`));
  await assertFails(read(JANE, `households/${A}/documents/d1/pages/1`));
  await assertFails(read(JANE, `households/${A}/profile/main`));
  await assertFails(read(JANE, `households/${A}/days/2026-09-29`));
  await assertFails(read(JANE, `households/${A}/exercise/2026-09-29`));
  await assertFails(read(JANE, `households/${A}/recordings/r1/parts/0`));
  await assertFails(read(JANE, `households/${A}/pushSubs/p1`));
  await assertFails(read(JANE, `households/${A}`));
  await assertFails(read(JANE, `households/${A}/members/${PAT}`));
  await assertFails(list(JANE, `households/${A}/entries`));
  await assertFails(getDocs(query(collection(as(JANE), `households/${A}/entries`), where('type', '==', 'med'))));
  await assertFails(write(JANE, `households/${A}/entries/intruder`, { type: 'note', note: 'Hi' }));
  await assertFails(write(JANE, `households/${A}/medicines/m1`, { name: 'Changed' }));
  await assertFails(deleteDoc(doc(as(JANE), `households/${A}/entries/e-med`)));
  await assertFails(read(PAT, `households/${B}/entries/e-jane`));
  await assertFails(read(PAT, `households/${B}/medicines/mj`));
  await assertFails(write(PAT, `households/${B}/entries/x`, { type: 'note' }));
  await assertSucceeds(read(JANE, `households/${B}/entries/e-jane`));
});

test('a signed-in stranger and an anonymous visitor get nothing', async () => {
  for (const who of [SAM, null]) {
    await assertFails(read(who, `households/${A}/entries/e-med`));
    await assertFails(read(who, `households/${A}/medicines/m1`));
    await assertFails(read(who, `households/${A}`));
    await assertFails(list(who, `households/${A}/entries`));
    await assertFails(list(who, `households`));
    await assertFails(write(who, `households/${A}/entries/x`, { type: 'note' }));
    await assertFails(write(who, `households/newhouse`, { name: 'Mine' }));
    await assertFails(write(who, `households/newhouse/members/${SAM}`, { role: 'family' }));
    await assertFails(read(who, `users/${PAT}`));
    await assertFails(read(who, `healthKeys/abc123`));
  }
  await assertFails(read(null, `users/${SAM}`));
  await assertSucceeds(read(SAM, `users/${SAM}`));
});

test('a read-only member sees everything and writes nothing', async () => {
  await assertSucceeds(read(PRIYA, `households/${A}/entries/e-food`));
  await assertSucceeds(read(PRIYA, `households/${A}/entries/e-note`));
  await assertSucceeds(read(PRIYA, `households/${A}/documents/d1/pages/1`));
  await assertSucceeds(read(PRIYA, `households/${A}/profile/main`));
  await assertSucceeds(read(PRIYA, `households/${A}/exercise/2026-09-29`));
  await assertSucceeds(read(PRIYA, `households/${A}/recordings/r1/parts/0`));
  await assertSucceeds(list(PRIYA, `households/${A}/entries`));
  await assertFails(write(PRIYA, `households/${A}/entries/h1`, { type: 'note', note: 'Hi' }));
  await assertFails(updateDoc(doc(as(PRIYA), `households/${A}/medicines/m1`), { dose: '3 capsules' }));
  await assertFails(deleteDoc(doc(as(PRIYA), `households/${A}/entries/e-med`)));
  await assertFails(write(PRIYA, `households/${A}/profile/main`, { calls: [] }));
  await assertFails(write(PRIYA, `households/${A}/documents/d1/pages/3`, { data: 'abc', width: 1, height: 1 }));
  await assertFails(read(PRIYA, `households/${A}/pushSubs/p1`));
  await assertFails(write(PRIYA, `households/${A}/pushSubs/p9`, { endpoint: 'x' }));
  await assertFails(read(PRIYA, `households/${A}/members/${PAT}`));
  await assertSucceeds(read(PRIYA, `households/${A}/members/${PRIYA}`));
});

test('a viewer sees medicines, the calendar and readings, nothing else', async () => {
  await assertSucceeds(read(VIV, `households/${A}/entries/e-med`));
  await assertSucceeds(read(VIV, `households/${A}/medicines/m1`));
  await assertSucceeds(read(VIV, `households/${A}/days/2026-09-29`));
  await assertSucceeds(getDocs(query(collection(as(VIV), `households/${A}/entries`), where('type', '==', 'med'))));
  await assertFails(read(VIV, `households/${A}/entries/e-food`));
  await assertFails(read(VIV, `households/${A}/entries/e-note`));
  await assertFails(list(VIV, `households/${A}/entries`));
  await assertFails(read(VIV, `households/${A}/documents/d1`));
  await assertFails(read(VIV, `households/${A}/profile/main`));
  await assertFails(read(VIV, `households/${A}/exercise/2026-09-29`));
  await assertFails(read(VIV, `households/${A}/meals/meal1`));
  await assertFails(read(VIV, `households/${A}/nutrition/2026-09-29`));
  await assertFails(read(VIV, `households/${A}/recordings/r1`));
  await assertFails(write(VIV, `households/${A}/entries/v1`, { type: 'med' }));
  await assertFails(write(VIV, `households/${A}/medicines/m1`, { name: 'x' }));
});

test('a read-only member with chosen groups sees only those, and the check-in without how they feel', async () => {
  await assertSucceeds(read(OLLIE, `households/${A}/entries/e-med`));
  await assertSucceeds(read(OLLIE, `households/${A}/entries/e-skip`));
  await assertSucceeds(getDocs(query(collection(as(OLLIE), `households/${A}/entries`), where('type', 'in', ['med', 'medskip', 'pain', 'symptom', 'bowel', 'track', 'checkinpart']), where('day', '>=', '2026-09-01'))));
  await assertFails(write(OLLIE, `households/${A}/entries/o2`, { type: 'medskip' }));
  await assertFails(read(PIP, `households/${A}/entries/e-skip`));
  await assertSucceeds(read(OLLIE, `households/${A}/entries/2026-09-29_morning_part`));
  await assertFails(read(OLLIE, `households/${A}/entries/2026-09-29_morning`));
  await assertFails(read(OLLIE, `households/${A}/entries/e-food`));
  await assertFails(read(OLLIE, `households/${A}/entries/e-note`));
  await assertFails(list(OLLIE, `households/${A}/entries`));
  await assertSucceeds(getDocs(query(collection(as(OLLIE), `households/${A}/entries`), where('type', 'in', ['med', 'pain', 'symptom', 'bowel', 'track', 'checkinpart']), where('day', '>=', '2026-09-01'))));
  await assertFails(getDocs(query(collection(as(OLLIE), `households/${A}/entries`), where('type', 'in', ['med', 'food']))));
  await assertSucceeds(read(OLLIE, `households/${A}/medicines/m1`));
  await assertSucceeds(read(OLLIE, `households/${A}/days/2026-09-29`));
  await assertFails(read(OLLIE, `households/${A}/profile/main`));
  await assertFails(read(OLLIE, `households/${A}/documents/d1`));
  await assertFails(read(OLLIE, `households/${A}/documents/d1/pages/1`));
  await assertFails(read(OLLIE, `households/${A}/meals/meal1`));
  await assertFails(read(OLLIE, `households/${A}/nutrition/2026-09-29`));
  await assertFails(read(OLLIE, `households/${A}/exercise/2026-09-29`));
  await assertFails(read(OLLIE, `households/${A}/recordings/r1`));
  await assertFails(write(OLLIE, `households/${A}/entries/o1`, { type: 'med' }));
  await assertSucceeds(read(PRIYA, `households/${A}/entries/2026-09-29_morning`));
  await assertSucceeds(read(PRIYA, `households/${A}/meals/meal1`));
});

test("a carer cannot delete the patient's own mood", async () => {
  const at = (id) => `households/${A}/entries/${id}`;
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), at('mood_pat')), { type: 'mood', value: 4, day: '2026-09-29', uid: PAT });
    await setDoc(doc(c.firestore(), at('mood_view')), { type: 'mood', view: 'carer', value: 4, day: '2026-09-29', uid: ALEX });
  });
  await assertFails(deleteDoc(doc(as(ALEX), at('mood_pat'))));
  await assertSucceeds(deleteDoc(doc(as(ALEX), at('mood_view'))));
  await assertSucceeds(deleteDoc(doc(as(PAT), at('mood_pat'))));
});
test("the day's mood mark follows Wellbeing, never Treatment (v498)", async () => {
  await assertFails(read(OLLIE, `households/${A}/daymood/2026-09-29`));
  await assertFails(list(OLLIE, `households/${A}/daymood`));
  await assertFails(read(VIV, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(read(PIP, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(list(PIP, `households/${A}/daymood`));
  await assertFails(read(PIP, `households/${A}/days/2026-09-29`));
  await assertSucceeds(read(PRIYA, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(read(ALEX, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(write(PAT, `households/${A}/daymood/2026-09-30`, { mood: 3 }));
  await assertFails(write(ALEX, `households/${A}/daymood/2026-09-30`, { mood: 1 }));
  await assertFails(deleteDoc(doc(as(ALEX), `households/${A}/daymood/2026-09-29`)));
  await assertSucceeds(deleteDoc(doc(as(PAT), `households/${A}/daymood/2026-09-30`)));
  await assertFails(write(PAT, `households/${A}/daymood/2026-10-01`, { mood: 6 }));
  await assertFails(write(PAT, `households/${A}/daymood/2026-10-01`, { mood: 3, note: 'low' }));
  await assertFails(write(PRIYA, `households/${A}/daymood/2026-10-01`, { mood: 3 }));
  await assertFails(write(PIP, `households/${A}/daymood/2026-10-01`, { mood: 3 }));
  await assertFails(read(JANE, `households/${A}/daymood/2026-09-29`));
});

test("a check-in's copy without how they feel belongs to whoever filled it in (v494)", async () => {
  await assertSucceeds(write(PAT, `households/${A}/entries/2026-09-30_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-09-30', pain: 2, uid: PAT }));
  await assertFails(write(ALEX, `households/${A}/entries/2026-10-01_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-10-01', pain: 2, uid: PAT }));
  await assertFails(updateDoc(doc(as(ALEX), `households/${A}/entries/2026-09-29_morning_part`), { pain: 9 }));
  await assertFails(deleteDoc(doc(as(ALEX), `households/${A}/entries/2026-09-29_morning_part`)));
  await assertFails(updateDoc(doc(as(PAT), `households/${A}/entries/2026-09-29_morning_part`), { type: 'note' }));
  await assertSucceeds(updateDoc(doc(as(PAT), `households/${A}/entries/2026-09-29_morning_part`), { pain: 4 }));
});

test('nobody can write a household, a members record, a users record, an inbox key or the bridge logs', async () => {
  await assertFails(write(PAT, `households/${A}/members/${SAM}`, { name: 'Sam', role: 'family' }));
  await assertFails(updateDoc(doc(as(PAT), `households/${A}/members/${PRIYA}`), { role: 'family' }));
  await assertFails(deleteDoc(doc(as(PAT), `households/${A}/members/${VIV}`)));
  await assertFails(write(PRIYA, `households/${A}/members/${PRIYA}`, { role: 'family' }));
  await assertFails(write(PAT, `households/${A}`, { name: 'Renamed' }));
  await assertFails(write(PAT, `households/${A}`, { name: 'Renamed', owner: PAT }));
  await assertFails(write(PAT, `households/newone`, { name: 'Second', owner: PAT }));
  await assertFails(write(PAT, `users/${PAT}`, { household: B }));
  await assertFails(write(SAM, `users/${SAM}`, { household: A }));
  await assertFails(read(PAT, `users/${ALEX}`));
  await assertFails(read(PAT, `healthKeys/abc123`));
  await assertFails(write(PAT, `healthKeys/zzz`, { household: A }));
  await assertSucceeds(read(PAT, `households/${A}/private/health`));
  await assertFails(write(PAT, `households/${A}/private/health`, { key: 'mine' }));
  await assertFails(read(PRIYA, `households/${A}/private/health`));
  await assertFails(read(VIV, `households/${A}/private/health`));
  await assertFails(read(JANE, `households/${A}/private/health`));
  await assertFails(read(SAM, `households/${A}/private/health`));
  await assertFails(read(PAT, `households/${A}/bridge/explainLog`));
  await assertFails(write(PAT, `households/${A}/bridge/explainLog`, { calls: 0 }));
  await assertFails(read(PAT, `households/${A}/invites/code1`));
  await assertFails(write(PAT, `households/${A}/invites/code2`, { role: 'family' }));
  await assertFails(list(PAT, `households`));
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'authorityChecks/4821'), { household: A, by: PAT, state: 'checking' }); });
  for (const uid of [PAT, ALEX, SAM]) { await assertFails(read(uid, 'authorityChecks/4821')); await assertFails(write(uid, 'authorityChecks/4821', { state: 'approved' })); }
  await assertFails(updateDoc(doc(as(PAT), `households/${A}`), { 'consent.status': 'authority' }));
  await assertFails(read(PAT, `inviteCodes/code1`));
  await assertFails(read(SAM, `inviteCodes/code1`));
  await assertFails(write(SAM, `inviteCodes/mine`, { household: A }));
  await assertFails(read(PAT, `betaCodes/BETA1`));
  await assertFails(read(SAM, `betaCodes/BETA1`));
  await assertFails(write(PAT, `betaCodes/MINE`, { label: 'x', active: true }));
  await assertFails(read(PAT, `feedback/f1`));
  await assertFails(list(PAT, `feedback`));
  await assertFails(write(SAM, `feedback/mine`, { text: 'hello' }));
  await assertFails(read(PAT, `bridge/global`));
  await assertFails(write(PAT, `bridge/global`, { households: 0 }));
});

test('an oversized page or recording part is refused even for family', async () => {
  await assertFails(write(PAT, `households/${A}/documents/d1/pages/9`, { data: 'x'.repeat(960000), width: 1, height: 1 }));
  await assertFails(write(PAT, `households/${A}/recordings/r1/parts/9`, { n: 9, data: 'x'.repeat(960000) }));
  await assertFails(write(PAT, `households/${A}/documents/d1/pages/8`, { data: 12345, width: 1, height: 1 }));
  await assertSucceeds(write(PAT, `households/${A}/recordings/r1/parts/1`, { n: 1, data: 'x'.repeat(700000) }));
});

test('the old shared layout answers to nobody, even an old role record', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `users/${PAT}`), { household: A, role: 'family', name: 'Pat' });
  });
  await assertFails(read(PAT, `entries/old1`));
  await assertFails(write(PAT, `entries/old2`, { type: 'note' }));
  await assertFails(read(JANE, `entries/old1`));
  await assertFails(read(null, `entries/old1`));
});

test('a check-in belongs to whoever filled it in (v331)', async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, p('2026-09-29_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 3, addedBy: 'Pat', uid: PAT });
    await setDoc(doc(db, p('2026-09-29_carermorning')), { type: 'checkin', slot: 'carermorning', day: '2026-09-29', mood: 6, addedBy: 'Alex', uid: ALEX });
    await setDoc(doc(db, p('2026-09-28_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-28', pain: 2, addedBy: 'Pat' });
    await setDoc(doc(db, p('e-food-stamped')), { type: 'food', day: '2026-09-29', note: 'Toast', addedBy: 'Pat', uid: PAT });
  });
  await assertSucceeds(updateDoc(doc(as(PAT), p('2026-09-29_morning')), { pain: 4 }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('2026-09-29_carermorning')), { mood: 5 }));
  await assertFails(updateDoc(doc(as(ALEX), p('2026-09-29_morning')), { pain: 9 }));
  await assertFails(setDoc(doc(as(ALEX), p('2026-09-29_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 9, uid: ALEX }));
  await assertFails(deleteDoc(doc(as(ALEX), p('2026-09-29_morning'))));
  await assertFails(updateDoc(doc(as(PAT), p('2026-09-29_carermorning')), { mood: 1 }));
  await assertFails(deleteDoc(doc(as(PAT), p('2026-09-29_carermorning'))));
  await assertFails(updateDoc(doc(as(PAT), p('2026-09-29_morning')), { uid: ALEX }));
  await assertFails(setDoc(doc(as(ALEX), p('2026-09-30_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-30', uid: PAT }));
  await assertSucceeds(setDoc(doc(as(ALEX), p('2026-09-30_carermorning')), { type: 'checkin', slot: 'carermorning', day: '2026-09-30', uid: ALEX }));
  await assertFails(setDoc(doc(as(ALEX), p('e-new-nostamp')), { type: 'note', day: '2026-09-30', note: 'Hi' }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('e-food-stamped')), { note: 'Toast and jam' }));
  await assertFails(updateDoc(doc(as(ALEX), p('e-food-stamped')), { type: 'checkin', slot: 'morning' }));
  await assertFails(updateDoc(doc(as(PAT), p('2026-09-29_morning')), { type: 'note' }));
  await assertSucceeds(deleteDoc(doc(as(ALEX), p('e-food-stamped'))));
  await assertSucceeds(updateDoc(doc(as(PAT), p('2026-09-28_morning')), { pain: 3 }));
  await assertFails(updateDoc(doc(as(ALEX), p('2026-09-28_morning')), { pain: 3 }));
  await assertFails(deleteDoc(doc(as(ALEX), p('2026-09-28_morning'))));
  await assertFails(updateDoc(doc(as(PRIYA), p('2026-09-29_morning')), { pain: 1 }));
  await assertFails(updateDoc(doc(as(JANE), p('2026-09-29_morning')), { pain: 1 }));
});

test('a phone belongs to whoever switched its reminders on, and only a push service is a phone (v432)', async () => {
  const p = (id) => `households/${A}/pushSubs/${id}`;
  await assertFails(write(ALEX, p('p-alex'), { endpoint: 'https://fcm.googleapis.com/fcm/send/s', uid: PAT }));
  await assertFails(write(ALEX, p('p-alex'), { endpoint: 'https://fcm.googleapis.com/fcm/send/s' }));
  await assertFails(write(ALEX, p('p-alex'), { endpoint: 'https://evil.example/collect', uid: ALEX }));
  await assertSucceeds(write(ALEX, p('p-alex'), { endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/x', uid: ALEX }));
  await assertSucceeds(write(ALEX, p('p-fcm'), { kind: 'fcm', token: 'a'.repeat(150), uid: ALEX }));
  await assertFails(write(ALEX, p('p-fcm2'), { kind: 'fcm', token: 'a'.repeat(500), uid: ALEX }));
  await assertFails(updateDoc(doc(as(ALEX), p('p1')), { private: false }));
  await assertFails(deleteDoc(doc(as(ALEX), p('p1'))));
  await assertSucceeds(updateDoc(doc(as(PAT), p('p1')), { private: false }));
  await assertFails(updateDoc(doc(as(PAT), p('p1')), { uid: ALEX }));
  await assertSucceeds(deleteDoc(doc(as(ALEX), p('p-old'))));
});

test('medicines and one-off reminders stay a sensible size (v432)', async () => {
  await assertFails(write(PAT, `households/${A}/medicines/big`, { name: 'x'.repeat(5000), kind: 'scheduled', active: true }));
  await assertFails(write(PAT, `households/${A}/medicines/many`, { name: 'Paracetamol', times: Array.from({ length: 40 }, (_, i) => '0' + (i % 10) + ':00'), kind: 'scheduled', active: true }));
  await assertSucceeds(write(PAT, `households/${A}/medicines/ok`, { name: 'Paracetamol', dose: '2 tablets', times: ['08:00', '20:00'], kind: 'scheduled', active: true }));
  await assertSucceeds(updateDoc(doc(as(PAT), `households/${A}/medicines/m1`), { active: false }));
  await assertFails(write(PAT, `households/${A}/reminders/r1`, { medName: 'x'.repeat(2000), dose: '', sent: false }));
  await assertSucceeds(write(PAT, `households/${A}/reminders/r2`, { medName: 'Paracetamol', dose: '2 tablets', sent: false }));
});

test("the patient's own check-ins are the patient's alone; a carer fills in the carer slots (v433)", async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  const day = '2026-09-30';
  await assertFails(write(ALEX, p(day + '_morning'), { type: 'checkin', slot: 'morning', day, pain: 5, addedBy: 'Alex', uid: ALEX }));
  await assertFails(write(ALEX, p(day + '_evening'), { type: 'checkin', slot: 'evening', day, pain: 5, addedBy: 'Alex' }));
  await assertFails(write(ALEX, p(day + '_week'), { type: 'checkin', slot: 'week', day, addedBy: 'Alex', uid: ALEX }));
  await assertSucceeds(write(ALEX, p(day + '_carermorning_' + ALEX), { type: 'checkin', slot: 'carermorning', day, mood: 6, addedBy: 'Alex', uid: ALEX }));
  await assertSucceeds(write(PAT, p(day + '_morning'), { type: 'checkin', slot: 'morning', day, pain: 3, addedBy: 'Pat', uid: PAT }));
  await assertFails(write(PAT, p(day + '_evening'), { type: 'checkin', slot: 'evening', day, pain: 3, addedBy: 'Pat' }));
  await assertSucceeds(write(PAT, p('e-note-2'), { type: 'note', day, note: 'Fine', addedBy: 'Pat', uid: PAT }));
});

test("a carer fills in for the patient in their own slot, which never becomes the patient's (v553)", async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  const day = '2026-10-01';
  const forId = day + '_forevening_' + ALEX;
  await assertSucceeds(write(ALEX, p(forId), { type: 'checkin', slot: 'forevening', day, pain: 6, mood: 3, addedBy: 'Alex', uid: ALEX }));
  await assertSucceeds(write(ALEX, p(forId + '_part'), { type: 'checkinpart', slot: 'forevening', day, pain: 6, addedBy: 'Alex', uid: ALEX }));
  await assertFails(write(ALEX, p(day + '_formorning_x'), { type: 'checkin', slot: 'formorning', day, pain: 6, addedBy: 'Alex' }));
  await assertFails(write(PAT, p(day + '_formorning_' + PAT), { type: 'checkin', slot: 'formorning', day, pain: 2, addedBy: 'Pat', uid: PAT }));
  await assertFails(write(PRIYA, p(day + '_forevening_' + PRIYA), { type: 'checkin', slot: 'forevening', day, pain: 2, addedBy: 'Priya', uid: PRIYA }));
  await assertFails(updateDoc(doc(as(ALEX), p(forId)), { slot: 'evening' }));
  await assertFails(updateDoc(doc(as(PAT), p(forId)), { pain: 1 }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p(forId)), { pain: 5 }));
  await assertSucceeds(read(PAT, p(forId)));
});

test("a circle waiting for its patient's agreement takes no new or changed records; reading and deleting still work (v452)", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `households/${A}/entries/e-old`), { type: 'note', day: '2026-11-01', note: 'Before', addedBy: 'Pat' });
    await setDoc(doc(db, `households/${A}`), { consent: { status: 'waiting' } }, { merge: true });
  });
  const p = (rest) => `households/${A}/${rest}`;
  await assertFails(write(PAT, p('entries/e-new'), { type: 'note', day: '2026-11-11', note: 'Held', addedBy: 'Pat' }));
  await assertFails(updateDoc(doc(as(PAT), p('entries/e-old')), { note: 'Changed' }));
  await assertFails(write(PAT, p('medicines/m-new'), { name: 'Paracetamol', kind: 'scheduled', active: true }));
  for (const path of ['documents/d1', 'documents/d1/pages/1', 'days/2026-11-11', 'exercise/2026-11-11', 'meals/x', 'nutrition/2026-11-11', 'recordings/r1', 'recordings/r1/parts/0'])
    await assertFails(write(PAT, p(path), { data: 'x' }));
  await assertSucceeds(read(PAT, p('entries/e-old')));
  await assertSucceeds(deleteDoc(doc(as(PAT), p('entries/e-old'))));
  await assertSucceeds(write(PAT, p('profile/main'), { packs: { cancer: true } }));
  await assertSucceeds(updateDoc(doc(as(PAT), p('profile/main')), { reportName: 'Pat Brown', calls: [{ label: 'GP' }] }));
  await assertFails(updateDoc(doc(as(PAT), p('profile/main')), { checkinDrafts: { 'morning:2026-11-11': { answers: '{}' } } }));
  await assertFails(updateDoc(doc(as(PAT), p('profile/main')), { flarePlan: { steps: 'x' } }));
  await assertFails(write(PAT, p('reminders/r1'), { medName: 'Paracetamol', at: '09:00' }));
  await assertSucceeds(write(PAT, p('profileParts/basic'), { country: 'GB', packs: { cancer: true }, reportName: 'Pat Brown' }));
  await assertSucceeds(write(PAT, p('profileParts/medicines'), {}));
  await assertFails(write(PAT, p('profileParts/readings'), { limits: { temp: { amber: 37 } } }));
  await assertFails(write(PAT, p('profileParts/basic'), { country: 'GB', note: 'Held' }));
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { consent: { status: 'given' } }, { merge: true }); });
  await assertSucceeds(write(PAT, p('entries/e-new'), { type: 'note', day: '2026-11-11', note: 'Now fine', addedBy: 'Pat', uid: PAT }));
  await assertSucceeds(write(PAT, `households/${A}/days/2026-11-11`, { done: true }));
});

test('only the patient, or whoever set the circle up, switches the mood words to the team (d3)', async () => {
  const p = `households/${A}/profile/main`;
  await assertFails(updateDoc(doc(as(ALEX), p), { moodWordsToTeam: true }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p), { proteinTarget: 90 }));
  await assertSucceeds(updateDoc(doc(as(PAT), p), { moodWordsToTeam: true }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p), { reportName: 'Pat Brown' }));
  await assertFails(updateDoc(doc(as(ALEX), p), { moodWordsToTeam: false }));
  await assertFails(updateDoc(doc(as(PRIYA), p), { reportName: 'x' }));
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { owner: ALEX }, { merge: true }); });
  await assertSucceeds(updateDoc(doc(as(ALEX), p), { moodWordsToTeam: false }));
});

test('only the patient, or whoever set the circle up, changes the circle\'s limits (d10)', async () => {
  const p = `households/${A}/profile/main`;
  const ox = { limits: { oxygen: { amber: 87, red: 84, who: 'Respiratory nurse', fromTeam: true } } };
  await assertFails(updateDoc(doc(as(ALEX), p), ox));
  await assertSucceeds(updateDoc(doc(as(PAT), p), ox));
  await assertSucceeds(updateDoc(doc(as(ALEX), p), { proteinTarget: 80 }));
  await assertFails(updateDoc(doc(as(ALEX), p), { limits: {} }));
  await assertFails(updateDoc(doc(as(PRIYA), p), ox));
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { owner: ALEX }, { merge: true }); });
  await assertSucceeds(updateDoc(doc(as(ALEX), p), { limits: {} }));
});

test('a check-in left by someone who has gone can be removed by the patient only', async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), p('left1')), { type: 'checkin', slot: 'carermorning', day: '2026-09-29', uid: 'uid-gone' });
    await setDoc(doc(ctx.firestore(), p('here1')), { type: 'checkin', slot: 'carermorning', day: '2026-09-29', uid: ALEX });
  });
  await assertFails(deleteDoc(doc(as(ALEX), p('left1'))));
  await assertFails(deleteDoc(doc(as(PRIYA), p('left1'))));
  await assertFails(deleteDoc(doc(as(JANE), p('left1'))));
  await assertFails(updateDoc(doc(as(PAT), p('left1')), { pain: 9 }));
  await assertFails(deleteDoc(doc(as(PAT), p('here1'))));
  await assertSucceeds(deleteDoc(doc(as(PAT), p('left1'))));
});

test('the profile cannot be deleted and a medicine id has a length', async () => {
  await assertFails(deleteDoc(doc(as(PAT), `households/${A}/profile/main`)));
  await assertFails(deleteDoc(doc(as(ALEX), `households/${A}/profile/main`)));
  await assertFails(setDoc(doc(as(PAT), `households/${A}/medicines/${'m'.repeat(65)}`), { name: 'Creon' }));
  await assertSucceeds(setDoc(doc(as(PAT), `households/${A}/medicines/${'m'.repeat(64)}`), { name: 'Creon' }));
});

test('a mood is changed only by the person who logged it, or the patient', async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, p('mood1')), { type: 'mood', value: 4, day: '2026-09-29', addedBy: 'Sam', uid: PAT });
    await setDoc(doc(db, p('mood2')), { type: 'mood', value: 5, day: '2026-09-29', addedBy: 'Alex', uid: ALEX, view: 'carer' });
    await setDoc(doc(db, p('pain1')), { type: 'pain', value: 5, day: '2026-09-29', addedBy: 'Sam', uid: PAT });
  });
  await assertFails(updateDoc(doc(as(ALEX), p('mood1')), { value: 9 }));
  await assertSucceeds(updateDoc(doc(as(PAT), p('mood1')), { value: 6 }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('mood2')), { value: 7 }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('pain1')), { value: 6, changedBy: 'Alex' }));
});

test('someone who sees only part of the records cannot read the profile, contacts or unfinished check-ins', async () => {
  const h = `households/${A}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `${h}/drafts/morning:2026-09-29`), { answers: '{}', step: 1, at: 1, by: 'Pat' });
    for (const x of ['basic', 'medicines', 'readings', 'food', 'wellbeing']) await setDoc(doc(db, `${h}/profileParts/${x}`), { weekEnd: 0 });
  });
  for (const uid of [OLLIE, PIP]) {
    await assertFails(read(uid, `${h}/profile/main`));
    await assertFails(list(uid, `${h}/profile`));
    await assertFails(read(uid, `${h}/drafts/morning:2026-09-29`));
    await assertFails(list(uid, `${h}/profileParts`));
    await assertSucceeds(read(uid, `${h}/profileParts/basic`));
    await assertFails(read(uid, `${h}/profileParts/food`));
    await assertFails(write(uid, `${h}/profileParts/basic`, { weekEnd: 1 }));
  }
  await assertSucceeds(read(OLLIE, `${h}/profileParts/medicines`));
  await assertFails(read(OLLIE, `${h}/profileParts/wellbeing`));
  await assertSucceeds(read(PIP, `${h}/profileParts/wellbeing`));
  await assertSucceeds(read(PRIYA, `${h}/profile/main`));
  await assertFails(read(PRIYA, `${h}/drafts/morning:2026-09-29`));
  await assertFails(read(VIV, `${h}/profileParts/basic`));
  await assertFails(read(JANE, `${h}/profileParts/basic`));
  await assertFails(read(JANE, `${h}/drafts/morning:2026-09-29`));
  await assertSucceeds(list(ALEX, `${h}/drafts`));
  await assertFails(write(ALEX, `${h}/drafts/evening:2026-09-29`, { answers: '{}', step: 0, at: 1, by: 'Alex' }));
  await assertSucceeds(write(ALEX, `${h}/drafts/carerevening:2026-09-29:alex`, { answers: '{}', step: 0, at: 1, by: 'Alex' }));
  await assertSucceeds(write(PAT, `${h}/drafts/evening:2026-09-29`, { answers: '{}', step: 0, at: 1, by: 'Pat' }));
  await assertFails(write(ALEX, `${h}/drafts/evening:2026-09-29`, { answers: '{}', step: 0, at: 1, by: 'Alex', extra: 1 }));
  await assertSucceeds(deleteDoc(doc(as(PAT), `${h}/drafts/morning:2026-09-29`)));
  await assertSucceeds(write(ALEX, `${h}/profileParts/basic`, { weekEnd: 0 }));
  await assertFails(write(ALEX, `${h}/profileParts/basic`, { condition: 'x' }));
  await assertFails(write(ALEX, `${h}/profileParts/other`, { weekEnd: 0 }));
});

test('unfinished check-ins can be taken out of the profile but not put in', async () => {
  const p = `households/${A}/profile/main`;
  const w = (data) => setDoc(doc(as(ALEX), p), data, { merge: true });
  await assertFails(w({ checkinDrafts: { 'morning:2026-09-29': { answers: '{}' } } }));
  await assertSucceeds(w({ weekEnd: 6 }));
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), p), { calls: [], checkinDrafts: { a: { answers: '1' }, b: { answers: '2' } } }));
  await assertSucceeds(w({ weekEnd: 0 }));
  await assertFails(w({ checkinDrafts: { a: { answers: '3' } } }));
  await assertSucceeds(w({ checkinDrafts: { a: deleteField() } }));
  await assertSucceeds(w({ checkinDrafts: deleteField() }));
});

test('a check-in id belongs to its own slot, so nobody can sit on the patient\'s', async () => {
  const p = (id) => `households/${A}/entries/${id}`, day = '2026-12-01';
  const FRI = 'uid-friend1', OLD = 'uid-oldpat';
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `households/${A}/members/${FRI}`), { name: 'Fay', role: 'family', relation: 'friend' });
    await setDoc(doc(db, `households/${B}/members/${OLD}`), { name: 'Olive', role: 'family', relation: '' });
    await setDoc(doc(db, p(day + '_week')), { type: 'checkin', slot: 'carer', day, uid: ALEX });
    await setDoc(doc(db, p('e-mood-pat')), { type: 'mood', value: 3, day, uid: PAT });
    await setDoc(doc(db, p('e-note-pat')), { type: 'note', note: 'x', day, uid: PAT });
  });
  for (const id of [day + '_morning', day + '_evening', day + '_morning_part'])
    for (const d of [{ type: 'note', note: 'x', day, uid: ALEX }, { type: 'checkin', slot: 'carermorning', day, uid: ALEX }]) await assertFails(write(ALEX, p(id), d));
  await assertFails(write(FRI, p(day + '_evening'), { type: 'checkin', slot: 'evening', day, uid: FRI }));
  await assertFails(write(ALEX, p(day + '_carermorning_' + FRI), { type: 'checkin', slot: 'carermorning', day, uid: ALEX }));
  await assertFails(write(FRI, p(day + '_carermorning_' + ALEX), { type: 'note', note: 'x', day, uid: FRI }));
  await assertSucceeds(write(ALEX, p(day + '_carermorning_' + ALEX), { type: 'checkin', slot: 'carermorning', day, uid: ALEX }));
  await assertSucceeds(write(FRI, p(day + '_formorning_' + FRI), { type: 'checkin', slot: 'formorning', day, uid: FRI }));
  await assertSucceeds(write(ALEX, p(day + '_forevening_' + ALEX + '_part'), { type: 'checkinpart', slot: 'forevening', day, uid: ALEX }));
  await assertSucceeds(write(PAT, p(day + '_morning'), { type: 'checkin', slot: 'morning', day, uid: PAT }));
  await assertSucceeds(write(PAT, p(day + '_morning_part'), { type: 'checkinpart', slot: 'morning', day, uid: PAT }));
  await assertSucceeds(write(PAT, p(day + '_morning_fx_0'), { type: 'symptom', what: 'Sickness', day, addedBy: 'Pat' }));
  await assertSucceeds(write(OLD, `households/${B}/entries/${day}_morning`, { type: 'checkin', slot: 'morning', day, uid: OLD }));
  await assertSucceeds(deleteDoc(doc(as(PAT), p(day + '_week'))));
  await assertFails(updateDoc(doc(as(FRI), p('e-mood-pat')), { value: 1 }));
  await assertFails(deleteDoc(doc(as(FRI), p('e-mood-pat'))));
  await assertFails(updateDoc(doc(as(FRI), `households/${A}/profile/main`), { moodWordsToTeam: true }));
  await assertFails(updateDoc(doc(as(ALEX), p('e-note-pat')), { type: 'mood', value: 1 }));
  await assertFails(write(ALEX, p('e-mood-x'), { type: 'mood', value: 1, day }));
  await assertSucceeds(write(ALEX, p('e-mood-y'), { type: 'mood', value: 1, day, view: 'carer', uid: ALEX }));
  await assertFails(write(ALEX, p('e-mood-z'), { type: 'mood', value: 1, day, addedBy: 'Pat', uid: ALEX }));
  await assertSucceeds(write(PAT, p('e-mood-w'), { type: 'mood', value: 5, day, uid: PAT }));
  await assertFails(write(ALEX, p(day + '_carermorning_' + ALEX + '_part'), { type: 'checkinpart', slot: 'morning', day, uid: ALEX }));
  await assertSucceeds(write(ALEX, p(day + '_carermorning_' + ALEX + '_part'), { type: 'checkinpart', slot: 'carermorning', day, uid: ALEX }));
  await assertFails(write(ALEX, p(day + '_evening_fx_1'), { type: 'mood', value: 1, day, view: 'carer' }));
  const part = `households/${A}/profileParts/readings`, main = `households/${A}/profile/main`, lim = { temp: { amber: 37.5 } };
  await assertFails(write(ALEX, part, { limits: lim }));
  await assertSucceeds(write(ALEX, part, { hideExercise: true }));
  await assertSucceeds(write(PAT, main, { limits: lim }));
  await assertSucceeds(write(ALEX, part, { limits: lim, hideExercise: true }));
  await assertFails(write(ALEX, part, { limits: { temp: { amber: 41 } } }));
  await assertSucceeds(write(PAT, part, { limits: { temp: { amber: 38 } } }));
});

test('figures are figures and notes stay a sensible size', async () => {
  const m = (id, extra) => write(ALEX, `households/${A}/medicines/${id}`, { name: 'Paracetamol', kind: 'prn', active: true, ...extra });
  await assertFails(m('f1', { maxPerDay: '<b>4</b>' }));
  await assertFails(m('f2', { minGapHours: { a: 1 } }));
  await assertSucceeds(m('f3', { maxPerDay: 4, minGapHours: 4.5, perDay: null }));
  await assertSucceeds(m('f4', { maxPerDay: '4' }));
  await assertFails(write(ALEX, `households/${A}/entries/big`, { type: 'note', note: 'x'.repeat(200000), day: '2026-12-01', uid: ALEX }));
  await assertSucceeds(write(ALEX, `households/${A}/entries/long`, { type: 'note', note: 'x'.repeat(60000), day: '2026-12-01', uid: ALEX }));
  await assertFails(updateDoc(doc(as(ALEX), `households/${A}/profile/main`), { calls: 7 }));
});

test('a stamp cannot be taken off, a check-in lives only at its own id, and an old record can still be changed (v621)', async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  const OLD = 'old-friend';
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `households/${A}/members/${OLD}`), { name: 'Old', role: 'family', relation: '' });
    await setDoc(doc(db, `households/${A}/members/half`), { name: 'Half', role: 'readonly', relation: '', see: ['medicines'], seeCols: ['medicines'] });
    await setDoc(doc(db, p('mood-alex')), { type: 'mood', view: 'carer', day: '2026-09-29', mood: 3, uid: ALEX });
    await setDoc(doc(db, p('2026-12-25_morning_fx_0')), { type: 'checkin', slot: 'carermorning', day: '2026-12-25', uid: ALEX });
    await setDoc(doc(db, `households/${A}/medicines/odd`), { name: 'Creon', maxPerDay: '4 to 6', kind: 'scheduled', active: true });
    await setDoc(doc(db, `households/${A}/profile/main`), { calls: 'text' });
  });
  await assertFails(updateDoc(doc(as(ALEX), p('mood-alex')), { uid: deleteField(), addedBy: 'Pat' }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('mood-alex')), { mood: 2 }));
  await assertFails(write(ALEX, p('random1'), { type: 'checkin', slot: 'Morning', day: '2026-09-30', uid: ALEX }));
  await assertFails(write(ALEX, p('2026-09-30_morning_partx'), { type: 'checkinpart', slot: 'morning', day: '2026-09-30', uid: ALEX }));
  await assertFails(deleteDoc(doc(as(OLD), p('2026-09-29_morning'))));
  await assertFails(deleteDoc(doc(as(OLD), p('2026-09-29_morning_part'))));
  await assertSucceeds(deleteDoc(doc(as(PAT), p('2026-12-25_morning_fx_0'))));
  await assertSucceeds(updateDoc(doc(as(PAT), `households/${A}/medicines/odd`), { active: false }));
  await assertFails(updateDoc(doc(as(PAT), `households/${A}/medicines/odd`), { maxPerDay: 'lots' }));
  await assertSucceeds(updateDoc(doc(as(PAT), `households/${A}/profile/main`), { reportName: 'Pat' }));
  await assertFails(read('half', p('e-note')));
  await assertFails(read('half', `households/${A}/profile/main`));
  await assertSucceeds(read('half', `households/${A}/medicines/m1`));
});

test('a record keeps its writer, a sent report cannot be altered, and days and pages live only at real ids (v624)', async () => {
  const p = (rest) => `households/${A}/${rest}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, p('entries/note1')), { type: 'note', day: '2026-09-29', note: 'Mine', addedBy: 'Pat', uid: PAT });
    await setDoc(doc(db, p('entries/sent1')), { type: 'sent', day: '2026-09-29', to: 'nurse@example.com', addedBy: 'Pat', uid: PAT });
    await setDoc(doc(db, p('entries/w1')), { type: 'weight', day: '2026-09-29', value: 70, addedBy: 'Apple Health' });
  });
  await assertFails(updateDoc(doc(as(ALEX), p('entries/note1')), { uid: ALEX }));
  await assertFails(updateDoc(doc(as(ALEX), p('entries/note1')), { uid: deleteField() }));
  await assertFails(updateDoc(doc(as(ALEX), p('entries/note1')), { addedBy: 'Alex' }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('entries/note1')), { note: 'Tidied' }));
  await assertSucceeds(updateDoc(doc(as(ALEX), p('entries/w1')), { value: 71, addedBy: 'Alex', byHand: true }));
  await assertFails(updateDoc(doc(as(PAT), p('entries/sent1')), { to: 'other@example.com' }));
  await assertFails(deleteDoc(doc(as(PAT), p('entries/sent1'))));
  await assertFails(updateDoc(doc(as(PAT), p('entries/note1')), { type: 'sent' }));
  await assertSucceeds(write(PAT, p('entries/sent2'), { type: 'sent', to: 'nurse@example.com', day: '2026-09-29', uid: PAT }));
  await assertFails(write(PAT, p('entries/sent3'), { type: 'sent', to: 'nurse@example.com', day: '2026-09-29', uid: ALEX }));
  await assertSucceeds(write(PAT, p('entries/2026-09-29_morning_fx_3'), { type: 'symptom', what: 'Tired', value: 3, day: '2026-09-29' }));
  await assertSucceeds(write(ALEX, p('entries/2026-09-29_morning_fx_3'), { type: 'symptom', what: 'Tired', value: 4, day: '2026-09-29', uid: ALEX }));
  await assertFails(write(PAT, p('entries/' + 'a'.repeat(200)), { type: 'note', day: '2026-09-29', uid: PAT }));
  await assertFails(write(PAT, p('entries/wide'), { type: 'note', day: '2026-09-29', uid: PAT, ...Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, 1])) }));
  for (const c of ['days', 'exercise', 'nutrition']) {
    await assertSucceeds(write(PAT, p(c + '/2027-01-31'), { day: '2027-01-31' }));
    for (const bad of ['junk', '2027-13-01', '2027-01-32', '1999-01-01x']) await assertFails(write(PAT, p(c + '/' + bad), { day: 'x' }));
  }
  await assertFails(write(PAT, p('daymood/junk'), { mood: 3 }));
  await assertFails(write(PAT, p('documents/d1/pages/abc'), { data: 'x' }));
  await assertFails(write(PAT, p('recordings/r1/parts/abc'), { data: 'x' }));
  await assertFails(write(PAT, p('documents/d2'), { title: 'x'.repeat(5000) }));
  await assertSucceeds(write(PAT, p('documents/d2'), { title: 'Letter', text: 'x'.repeat(60000) }));
  await assertSucceeds(write(PAT, p('recordings/r2'), { questionId: 'q', seconds: 3 }));
  await assertSucceeds(write(PAT, p('recordings/r2/parts/12'), { n: 12, data: 'abc' }));
  await assertSucceeds(write(PAT, p('meals/m2'), { name: 'Soup' }));
  await assertFails(write(PAT, p('meals/m3'), { name: 'x'.repeat(5000) }));
});

test('a circle past its size takes nothing new, and reading, tidying and phones still work (v624)', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `households/${A}/entries/kept`), { type: 'note', day: '2026-11-11', note: 'Kept', uid: PAT });
    await setDoc(doc(ctx.firestore(), `households/${A}`), { consent: { status: 'given' }, full: true }, { merge: true });
  });
  await assertFails(write(PAT, `households/${A}/entries/more`, { type: 'note', day: '2026-11-11', uid: PAT }));
  await assertFails(write(PAT, `households/${A}/documents/more`, { title: 'x' }));
  await assertFails(updateDoc(doc(as(PAT), `households/${A}`), { full: false }));
  await assertSucceeds(read(PAT, `households/${A}/entries/kept`));
  await assertSucceeds(deleteDoc(doc(as(PAT), `households/${A}/entries/kept`)));
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { full: false }, { merge: true }); });
  await assertSucceeds(write(PAT, `households/${A}/entries/more`, { type: 'note', day: '2026-11-11', uid: PAT }));
});
