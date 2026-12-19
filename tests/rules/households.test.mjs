/* Break-in tests for firestore.rules: every household's data stays with its own members.
   Runs under `npm test` in this folder (the Firestore emulator, started by firebase-tools). */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';

const A = 'houseA', B = 'houseB';
const MARK = 'uid-mark', SHELLEY = 'uid-shelley', HAYLEY = 'uid-hayley', VIV = 'uid-viv', JANE = 'uid-jane', SAM = 'uid-sam', OLLIE = 'uid-ollie', PIP = 'uid-pip';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'daybook-rules-test',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
  });
});
after(async () => { await env.cleanup(); });

/* Two households and a stranger, seeded with the rules switched off (what the bridge and the workflows do) */
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const put = (path, data) => setDoc(doc(db, path), data);
    await put(`households/${A}`, { name: 'Mark and Shelley', owner: MARK });
    await put(`households/${A}/members/${MARK}`, { name: 'Mark', role: 'family', relation: 'patient' });
    await put(`households/${A}/members/${SHELLEY}`, { name: 'Shelley', role: 'family', relation: 'carer' });
    await put(`households/${A}/members/${HAYLEY}`, { name: 'Hayley', role: 'readonly', relation: '' });
    await put(`households/${A}/members/${VIV}`, { name: 'Viv', role: 'viewer', relation: '' });
    /* (v494) a read-only member with chosen groups: medicines, treatment, pain and symptoms; no wellbeing, food, notes or letters */
    await put(`households/${A}/members/${OLLIE}`, { name: 'Ollie', role: 'readonly', relation: '', see: ['medicines', 'treatment', 'pain'], seeTypes: ['med', 'pain', 'symptom', 'bowel', 'track', 'checkinpart'], seeCols: ['medicines', 'days'] });
    /* (v498) one who may see Wellbeing only: the day's mood mark is theirs to read, the treatment is not */
    await put(`households/${A}/members/${PIP}`, { name: 'Pip', role: 'readonly', relation: '', see: ['wellbeing'], seeTypes: ['mood'], seeCols: ['daymood'] });
    await put(`households/${B}`, { name: 'Jane', owner: JANE });
    await put(`households/${B}/members/${JANE}`, { name: 'Jane', role: 'family', relation: 'patient' });
    for (const [uid, hid] of [[MARK, A], [SHELLEY, A], [HAYLEY, A], [VIV, A], [OLLIE, A], [PIP, A], [JANE, B]]) await put(`users/${uid}`, { household: hid });
    await put(`users/${SAM}`, { household: 'nowhere' });
    await put(`households/${A}/entries/e-med`, { type: 'med', day: '2026-09-29', medName: 'Creon', addedBy: 'Mark' });
    await put(`households/${A}/entries/e-food`, { type: 'food', day: '2026-09-29', note: 'Toast', addedBy: 'Mark' });
    await put(`households/${A}/entries/e-note`, { type: 'note', day: '2026-09-29', note: 'Tired', addedBy: 'Mark' });
    await put(`households/${A}/entries/2026-09-29_morning`, { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 3, mood: 4, uid: MARK });
    await put(`households/${A}/entries/2026-09-29_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-09-29', pain: 3, uid: MARK });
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
    await put(`households/${A}/pushSubs/p1`, { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', private: true, uid: MARK });
    await put(`households/${A}/pushSubs/p-old`, { endpoint: 'https://fcm.googleapis.com/fcm/send/old', private: true });
    await put(`households/${A}/bridge/explainLog`, { day: '2026-09-29', calls: 3 });
    await put(`households/${A}/private/health`, { key: 'secret-key-A' });
    await put(`households/${A}/invites/code1`, { role: 'family', used: false });
    await put(`households/${B}/entries/e-jane`, { type: 'med', day: '2026-09-29', medName: 'Dalteparin', addedBy: 'Jane' });
    await put(`households/${B}/medicines/mj`, { name: 'Dalteparin', kind: 'scheduled', active: true });
    await put(`healthKeys/abc123`, { household: A });
    await put(`inviteCodes/code1`, { household: A });
    await put(`betaCodes/BETA1`, { label: 'A ward', active: true, uses: 0 });
    await put(`feedback/f1`, { household: A, text: 'The button did nothing' });
    await put(`bridge/global`, { day: '2026-09-29', households: 1 });
    /* the pre-v75 shared layout: closed to everyone since v291 */
    await put(`entries/old1`, { type: 'note', day: '2026-09-01', note: 'Old' });
  });
});

const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const read = (uid, path) => getDoc(doc(as(uid), path));
const write = (uid, path, data) => setDoc(doc(as(uid), path), data);
const list = (uid, path) => getDocs(collection(as(uid), path));

/* ---- a family member in their own household ---- */
test('family reads and writes everything in their own household', async () => {
  await assertSucceeds(read(MARK, `households/${A}/entries/e-food`));
  await assertSucceeds(read(MARK, `households/${A}/documents/d1/pages/1`));
  await assertSucceeds(read(MARK, `households/${A}/profile/main`));
  await assertSucceeds(list(MARK, `households/${A}/entries`));
  await assertSucceeds(write(MARK, `households/${A}/entries/new1`, { type: 'note', day: '2026-09-29', note: 'Fine' }));
  await assertSucceeds(write(SHELLEY, `households/${A}/medicines/m2`, { name: 'Paracetamol', kind: 'prn', active: true }));
  await assertSucceeds(updateDoc(doc(as(MARK), `households/${A}/profile/main`), { proteinTarget: 100 }));
  await assertSucceeds(deleteDoc(doc(as(MARK), `households/${A}/meals/meal1`)));
  await assertSucceeds(write(MARK, `households/${A}/pushSubs/p2`, { endpoint: 'https://web.push.apple.com/abc', uid: MARK }));
  await assertSucceeds(write(MARK, `households/${A}/documents/d1/pages/2`, { data: 'x'.repeat(1000), width: 1, height: 1 }));
  await assertSucceeds(read(MARK, `households/${A}`));
  await assertSucceeds(read(MARK, `households/${A}/members/${SHELLEY}`));
  await assertSucceeds(read(MARK, `users/${MARK}`));
});

/* ---- another household ---- */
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
  await assertFails(read(JANE, `households/${A}/members/${MARK}`));
  await assertFails(list(JANE, `households/${A}/entries`));
  await assertFails(getDocs(query(collection(as(JANE), `households/${A}/entries`), where('type', '==', 'med'))));
  await assertFails(write(JANE, `households/${A}/entries/intruder`, { type: 'note', note: 'Hi' }));
  await assertFails(write(JANE, `households/${A}/medicines/m1`, { name: 'Changed' }));
  await assertFails(deleteDoc(doc(as(JANE), `households/${A}/entries/e-med`)));
  await assertFails(read(MARK, `households/${B}/entries/e-jane`));
  await assertFails(read(MARK, `households/${B}/medicines/mj`));
  await assertFails(write(MARK, `households/${B}/entries/x`, { type: 'note' }));
  await assertSucceeds(read(JANE, `households/${B}/entries/e-jane`));
});

/* ---- strangers ---- */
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
    await assertFails(read(who, `users/${MARK}`));
    await assertFails(read(who, `healthKeys/abc123`));
  }
  await assertFails(read(null, `users/${SAM}`));
  await assertSucceeds(read(SAM, `users/${SAM}`));
});

/* ---- read only ---- */
test('a read-only member sees everything and writes nothing', async () => {
  await assertSucceeds(read(HAYLEY, `households/${A}/entries/e-food`));
  await assertSucceeds(read(HAYLEY, `households/${A}/entries/e-note`));
  await assertSucceeds(read(HAYLEY, `households/${A}/documents/d1/pages/1`));
  await assertSucceeds(read(HAYLEY, `households/${A}/profile/main`));
  await assertSucceeds(read(HAYLEY, `households/${A}/exercise/2026-09-29`));
  await assertSucceeds(read(HAYLEY, `households/${A}/recordings/r1/parts/0`));
  await assertSucceeds(list(HAYLEY, `households/${A}/entries`));
  await assertFails(write(HAYLEY, `households/${A}/entries/h1`, { type: 'note', note: 'Hi' }));
  await assertFails(updateDoc(doc(as(HAYLEY), `households/${A}/medicines/m1`), { dose: '3 capsules' }));
  await assertFails(deleteDoc(doc(as(HAYLEY), `households/${A}/entries/e-med`)));
  await assertFails(write(HAYLEY, `households/${A}/profile/main`, { calls: [] }));
  await assertFails(write(HAYLEY, `households/${A}/documents/d1/pages/3`, { data: 'abc', width: 1, height: 1 }));
  await assertFails(read(HAYLEY, `households/${A}/pushSubs/p1`));
  await assertFails(write(HAYLEY, `households/${A}/pushSubs/p9`, { endpoint: 'x' }));
  await assertFails(read(HAYLEY, `households/${A}/members/${MARK}`));
  await assertSucceeds(read(HAYLEY, `households/${A}/members/${HAYLEY}`));
});

/* ---- viewer ---- */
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

/* ---- (v494) a read-only member who sees only what was ticked ---- */
test('a read-only member with chosen groups sees only those, and the check-in without how they feel', async () => {
  await assertSucceeds(read(OLLIE, `households/${A}/entries/e-med`));
  await assertSucceeds(read(OLLIE, `households/${A}/entries/2026-09-29_morning_part`));
  await assertFails(read(OLLIE, `households/${A}/entries/2026-09-29_morning`));
  await assertFails(read(OLLIE, `households/${A}/entries/e-food`));
  await assertFails(read(OLLIE, `households/${A}/entries/e-note`));
  await assertFails(list(OLLIE, `households/${A}/entries`));
  await assertSucceeds(getDocs(query(collection(as(OLLIE), `households/${A}/entries`), where('type', 'in', ['med', 'pain', 'symptom', 'bowel', 'track', 'checkinpart']), where('day', '>=', '2026-09-01'))));
  await assertFails(getDocs(query(collection(as(OLLIE), `households/${A}/entries`), where('type', 'in', ['med', 'food']))));
  await assertSucceeds(read(OLLIE, `households/${A}/medicines/m1`));
  await assertSucceeds(read(OLLIE, `households/${A}/days/2026-09-29`));
  await assertSucceeds(read(OLLIE, `households/${A}/profile/main`));
  await assertFails(read(OLLIE, `households/${A}/documents/d1`));
  await assertFails(read(OLLIE, `households/${A}/documents/d1/pages/1`));
  await assertFails(read(OLLIE, `households/${A}/meals/meal1`));
  await assertFails(read(OLLIE, `households/${A}/nutrition/2026-09-29`));
  await assertFails(read(OLLIE, `households/${A}/exercise/2026-09-29`));
  await assertFails(read(OLLIE, `households/${A}/recordings/r1`));
  await assertFails(write(OLLIE, `households/${A}/entries/o1`, { type: 'med' }));
  /* everyone else is unchanged: Hayley, read only with no choices made, still sees everything */
  await assertSucceeds(read(HAYLEY, `households/${A}/entries/2026-09-29_morning`));
  await assertSucceeds(read(HAYLEY, `households/${A}/meals/meal1`));
});

test("the day's mood mark follows Wellbeing, never Treatment (v498)", async () => {
  await assertFails(read(OLLIE, `households/${A}/daymood/2026-09-29`));
  await assertFails(list(OLLIE, `households/${A}/daymood`));
  await assertFails(read(VIV, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(read(PIP, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(list(PIP, `households/${A}/daymood`));
  await assertFails(read(PIP, `households/${A}/days/2026-09-29`));
  await assertSucceeds(read(HAYLEY, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(read(SHELLEY, `households/${A}/daymood/2026-09-29`));
  await assertSucceeds(write(MARK, `households/${A}/daymood/2026-09-30`, { mood: 3 }));
  await assertFails(write(MARK, `households/${A}/daymood/2026-10-01`, { mood: 6 }));
  await assertFails(write(MARK, `households/${A}/daymood/2026-10-01`, { mood: 3, note: 'low' }));
  await assertFails(write(HAYLEY, `households/${A}/daymood/2026-10-01`, { mood: 3 }));
  await assertFails(write(PIP, `households/${A}/daymood/2026-10-01`, { mood: 3 }));
  await assertFails(read(JANE, `households/${A}/daymood/2026-09-29`));
});

test("a check-in's copy without how they feel belongs to whoever filled it in (v494)", async () => {
  await assertSucceeds(write(MARK, `households/${A}/entries/2026-09-30_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-09-30', pain: 2, uid: MARK }));
  await assertFails(write(SHELLEY, `households/${A}/entries/2026-10-01_morning_part`, { type: 'checkinpart', slot: 'morning', day: '2026-10-01', pain: 2, uid: MARK }));
  await assertFails(updateDoc(doc(as(SHELLEY), `households/${A}/entries/2026-09-29_morning_part`), { pain: 9 }));
  await assertFails(deleteDoc(doc(as(SHELLEY), `households/${A}/entries/2026-09-29_morning_part`)));
  await assertFails(updateDoc(doc(as(MARK), `households/${A}/entries/2026-09-29_morning_part`), { type: 'note' }));
  await assertSucceeds(updateDoc(doc(as(MARK), `households/${A}/entries/2026-09-29_morning_part`), { pain: 4 }));
});

/* ---- the records that decide access ---- */
test('nobody can write a household, a members record, a users record, an inbox key or the bridge logs', async () => {
  await assertFails(write(MARK, `households/${A}/members/${SAM}`, { name: 'Sam', role: 'family' }));
  await assertFails(updateDoc(doc(as(MARK), `households/${A}/members/${HAYLEY}`), { role: 'family' }));
  await assertFails(deleteDoc(doc(as(MARK), `households/${A}/members/${VIV}`)));
  await assertFails(write(HAYLEY, `households/${A}/members/${HAYLEY}`, { role: 'family' }));
  await assertFails(write(MARK, `households/${A}`, { name: 'Renamed' }));
  await assertFails(write(MARK, `households/${A}`, { name: 'Renamed', owner: MARK }));
  await assertFails(write(MARK, `households/newone`, { name: 'Second', owner: MARK }));
  await assertFails(write(MARK, `users/${MARK}`, { household: B }));
  await assertFails(write(SAM, `users/${SAM}`, { household: A }));
  await assertFails(read(MARK, `users/${SHELLEY}`));
  await assertFails(read(MARK, `healthKeys/abc123`));
  await assertFails(write(MARK, `healthKeys/zzz`, { household: A }));
  await assertSucceeds(read(MARK, `households/${A}/private/health`));
  await assertFails(write(MARK, `households/${A}/private/health`, { key: 'mine' }));
  await assertFails(read(HAYLEY, `households/${A}/private/health`));
  await assertFails(read(VIV, `households/${A}/private/health`));
  await assertFails(read(JANE, `households/${A}/private/health`));
  await assertFails(read(SAM, `households/${A}/private/health`));
  await assertFails(read(MARK, `households/${A}/bridge/explainLog`));
  await assertFails(write(MARK, `households/${A}/bridge/explainLog`, { calls: 0 }));
  await assertFails(read(MARK, `households/${A}/invites/code1`));
  await assertFails(write(MARK, `households/${A}/invites/code2`, { role: 'family' }));
  await assertFails(list(MARK, `households`));
  await assertFails(read(MARK, `inviteCodes/code1`));
  await assertFails(read(SAM, `inviteCodes/code1`));
  await assertFails(write(SAM, `inviteCodes/mine`, { household: A }));
  await assertFails(read(MARK, `betaCodes/BETA1`));
  await assertFails(read(SAM, `betaCodes/BETA1`));
  await assertFails(write(MARK, `betaCodes/MINE`, { label: 'x', active: true }));
  await assertFails(read(MARK, `feedback/f1`));
  await assertFails(list(MARK, `feedback`));
  await assertFails(write(SAM, `feedback/mine`, { text: 'hello' }));
  await assertFails(read(MARK, `bridge/global`));
  await assertFails(write(MARK, `bridge/global`, { households: 0 }));
});

/* ---- size guard ---- */
test('an oversized page or recording part is refused even for family', async () => {
  await assertFails(write(MARK, `households/${A}/documents/d1/pages/9`, { data: 'x'.repeat(960000), width: 1, height: 1 }));
  await assertFails(write(MARK, `households/${A}/recordings/r1/parts/9`, { n: 9, data: 'x'.repeat(960000) }));
  await assertFails(write(MARK, `households/${A}/documents/d1/pages/8`, { data: 12345, width: 1, height: 1 }));
  await assertSucceeds(write(MARK, `households/${A}/recordings/r1/parts/1`, { n: 1, data: 'x'.repeat(700000) }));
});

/* ---- the old shared layout, closed since v291 ---- */
test('the old shared layout answers to nobody, even an old role record', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), `users/${MARK}`), { household: A, role: 'family', name: 'Mark' });
  });
  await assertFails(read(MARK, `entries/old1`));
  await assertFails(write(MARK, `entries/old2`, { type: 'note' }));
  await assertFails(read(JANE, `entries/old1`));
  await assertFails(read(null, `entries/old1`));
});

test('a check-in belongs to whoever filled it in (v331)', async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, p('2026-09-29_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 3, addedBy: 'Mark', uid: MARK });
    await setDoc(doc(db, p('2026-09-29_carermorning')), { type: 'checkin', slot: 'carermorning', day: '2026-09-29', mood: 6, addedBy: 'Shelley', uid: SHELLEY });
    await setDoc(doc(db, p('2026-09-28_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-28', pain: 2, addedBy: 'Mark' });
    await setDoc(doc(db, p('e-food-stamped')), { type: 'food', day: '2026-09-29', note: 'Toast', addedBy: 'Mark', uid: MARK });
  });
  // the author changes and deletes their own
  await assertSucceeds(updateDoc(doc(as(MARK), p('2026-09-29_morning')), { pain: 4 }));
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p('2026-09-29_carermorning')), { mood: 5 }));
  // anyone else in the family cannot change, overwrite or delete it
  await assertFails(updateDoc(doc(as(SHELLEY), p('2026-09-29_morning')), { pain: 9 }));
  await assertFails(setDoc(doc(as(SHELLEY), p('2026-09-29_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-29', pain: 9, uid: SHELLEY }));
  await assertFails(deleteDoc(doc(as(SHELLEY), p('2026-09-29_morning'))));
  await assertFails(updateDoc(doc(as(MARK), p('2026-09-29_carermorning')), { mood: 1 }));
  await assertFails(deleteDoc(doc(as(MARK), p('2026-09-29_carermorning'))));
  // the author cannot hand it to someone else's name either
  await assertFails(updateDoc(doc(as(MARK), p('2026-09-29_morning')), { uid: SHELLEY }));
  // nobody may stamp a new entry with someone else's id; their own, or none, is fine
  await assertFails(setDoc(doc(as(SHELLEY), p('2026-09-30_morning')), { type: 'checkin', slot: 'morning', day: '2026-09-30', uid: MARK }));
  await assertSucceeds(setDoc(doc(as(SHELLEY), p('2026-09-30_carermorning')), { type: 'checkin', slot: 'carermorning', day: '2026-09-30', uid: SHELLEY }));
  await assertSucceeds(setDoc(doc(as(SHELLEY), p('e-new-nostamp')), { type: 'note', day: '2026-09-30', note: 'Hi' }));
  // other entries stay shared: Shelley may fix Mark's stamped food entry, the stamp kept as Mark's
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p('e-food-stamped')), { note: 'Toast and jam' }));
  // but nobody turns an entry into a check-in (in someone else's name or their own), or a check-in into anything else
  await assertFails(updateDoc(doc(as(SHELLEY), p('e-food-stamped')), { type: 'checkin', slot: 'morning' }));
  await assertFails(updateDoc(doc(as(MARK), p('2026-09-29_morning')), { type: 'note' }));
  await assertSucceeds(deleteDoc(doc(as(SHELLEY), p('e-food-stamped'))));
  // a check-in saved before v331 (no stamp) is the patient's to change, no one else's (v433)
  await assertSucceeds(updateDoc(doc(as(MARK), p('2026-09-28_morning')), { pain: 3 }));
  await assertFails(updateDoc(doc(as(SHELLEY), p('2026-09-28_morning')), { pain: 3 }));
  await assertFails(deleteDoc(doc(as(SHELLEY), p('2026-09-28_morning'))));
  // read only and other circles still cannot write at all
  await assertFails(updateDoc(doc(as(HAYLEY), p('2026-09-29_morning')), { pain: 1 }));
  await assertFails(updateDoc(doc(as(JANE), p('2026-09-29_morning')), { pain: 1 }));
});

test('a phone belongs to whoever switched its reminders on, and only a push service is a phone (v432)', async () => {
  const p = (id) => `households/${A}/pushSubs/${id}`;
  await assertFails(write(SHELLEY, p('p-shelley'), { endpoint: 'https://fcm.googleapis.com/fcm/send/s', uid: MARK })); // not in someone else's name
  await assertFails(write(SHELLEY, p('p-shelley'), { endpoint: 'https://fcm.googleapis.com/fcm/send/s' })); // nor with no name
  await assertFails(write(SHELLEY, p('p-shelley'), { endpoint: 'https://evil.example/collect', uid: SHELLEY })); // nor to any address
  await assertSucceeds(write(SHELLEY, p('p-shelley'), { endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/x', uid: SHELLEY }));
  await assertSucceeds(write(SHELLEY, p('p-fcm'), { kind: 'fcm', token: 'a'.repeat(150), uid: SHELLEY }));
  await assertFails(write(SHELLEY, p('p-fcm2'), { kind: 'fcm', token: 'a'.repeat(500), uid: SHELLEY }));
  await assertFails(updateDoc(doc(as(SHELLEY), p('p1')), { private: false })); // Mark's phone is Mark's
  await assertFails(deleteDoc(doc(as(SHELLEY), p('p1'))));
  await assertSucceeds(updateDoc(doc(as(MARK), p('p1')), { private: false }));
  await assertFails(updateDoc(doc(as(MARK), p('p1')), { uid: SHELLEY })); // and stays his
  await assertSucceeds(deleteDoc(doc(as(SHELLEY), p('p-old')))); // one from before the stamp may be tidied
});

test('medicines and one-off reminders stay a sensible size (v432)', async () => {
  await assertFails(write(MARK, `households/${A}/medicines/big`, { name: 'x'.repeat(5000), kind: 'scheduled', active: true }));
  await assertFails(write(MARK, `households/${A}/medicines/many`, { name: 'Paracetamol', times: Array.from({ length: 40 }, (_, i) => '0' + (i % 10) + ':00'), kind: 'scheduled', active: true }));
  await assertSucceeds(write(MARK, `households/${A}/medicines/ok`, { name: 'Paracetamol', dose: '2 tablets', times: ['08:00', '20:00'], kind: 'scheduled', active: true }));
  await assertSucceeds(updateDoc(doc(as(MARK), `households/${A}/medicines/m1`), { active: false }));
  await assertFails(write(MARK, `households/${A}/reminders/r1`, { medName: 'x'.repeat(2000), dose: '', sent: false }));
  await assertSucceeds(write(MARK, `households/${A}/reminders/r2`, { medName: 'Paracetamol', dose: '2 tablets', sent: false }));
});

test("the patient's own check-ins are the patient's alone; a carer fills in the carer slots (v433)", async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  const day = '2026-09-30';
  await assertFails(write(SHELLEY, p(day + '_morning'), { type: 'checkin', slot: 'morning', day, pain: 5, addedBy: 'Shelley', uid: SHELLEY }));
  await assertFails(write(SHELLEY, p(day + '_evening'), { type: 'checkin', slot: 'evening', day, pain: 5, addedBy: 'Shelley' })); // nor unstamped
  await assertFails(write(SHELLEY, p(day + '_week'), { type: 'checkin', slot: 'week', day, addedBy: 'Shelley', uid: SHELLEY }));
  await assertSucceeds(write(SHELLEY, p(day + '_carermorning_' + SHELLEY), { type: 'checkin', slot: 'carermorning', day, mood: 6, addedBy: 'Shelley', uid: SHELLEY }));
  await assertSucceeds(write(MARK, p(day + '_morning'), { type: 'checkin', slot: 'morning', day, pain: 3, addedBy: 'Mark', uid: MARK }));
  await assertFails(write(MARK, p(day + '_evening'), { type: 'checkin', slot: 'evening', day, pain: 3, addedBy: 'Mark' })); // the patient's own, but it must carry the stamp
  await assertSucceeds(write(MARK, p('e-note-2'), { type: 'note', day, note: 'Fine', addedBy: 'Mark' })); // other entries are as before
});

test("a carer fills in for the patient in their own slot, which never becomes the patient's (v553)", async () => {
  const p = (id) => `households/${A}/entries/${id}`;
  const day = '2026-10-01';
  const forId = day + '_forevening_' + SHELLEY;
  await assertSucceeds(write(SHELLEY, p(forId), { type: 'checkin', slot: 'forevening', day, pain: 6, mood: 3, addedBy: 'Shelley', uid: SHELLEY }));
  await assertSucceeds(write(SHELLEY, p(forId + '_part'), { type: 'checkinpart', slot: 'forevening', day, pain: 6, addedBy: 'Shelley', uid: SHELLEY }));
  await assertFails(write(SHELLEY, p(day + '_formorning_x'), { type: 'checkin', slot: 'formorning', day, pain: 6, addedBy: 'Shelley' })); // unstamped
  await assertFails(write(MARK, p(day + '_formorning_' + MARK), { type: 'checkin', slot: 'formorning', day, pain: 2, addedBy: 'Mark', uid: MARK })); // the patient has their own
  await assertFails(write(HAYLEY, p(day + '_forevening_' + HAYLEY), { type: 'checkin', slot: 'forevening', day, pain: 2, addedBy: 'Hayley', uid: HAYLEY })); // a Supporter changes nothing
  await assertFails(updateDoc(doc(as(SHELLEY), p(forId)), { slot: 'evening' })); // it never turns into the patient's own
  await assertFails(updateDoc(doc(as(MARK), p(forId)), { pain: 1 })); // nor does anyone else change it
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p(forId)), { pain: 5 }));
  await assertSucceeds(read(MARK, p(forId)));
});

test("a circle waiting for its patient's agreement takes no new or changed records; reading and deleting still work (v452)", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `households/${A}/entries/e-old`), { type: 'note', day: '2026-11-01', note: 'Before', addedBy: 'Mark' });
    await setDoc(doc(db, `households/${A}`), { consent: { status: 'waiting' } }, { merge: true });
  });
  const p = (rest) => `households/${A}/${rest}`;
  await assertFails(write(MARK, p('entries/e-new'), { type: 'note', day: '2026-11-11', note: 'Held', addedBy: 'Mark' }));
  await assertFails(updateDoc(doc(as(MARK), p('entries/e-old')), { note: 'Changed' }));
  await assertFails(write(MARK, p('medicines/m-new'), { name: 'Paracetamol', kind: 'scheduled', active: true }));
  for (const path of ['documents/d1', 'documents/d1/pages/1', 'days/2026-11-11', 'exercise/2026-11-11', 'meals/x', 'nutrition/2026-11-11', 'recordings/r1', 'recordings/r1/parts/0'])
    await assertFails(write(MARK, p(path), { data: 'x' }));
  await assertSucceeds(read(MARK, p('entries/e-old')));
  await assertSucceeds(deleteDoc(doc(as(MARK), p('entries/e-old'))));
  await assertSucceeds(write(MARK, p('profile/main'), { packs: { cancer: true } })); // settings still save
  // d16 (v570): only the set-up's own settings; nothing about their health, and no reminders naming a medicine
  await assertSucceeds(updateDoc(doc(as(MARK), p('profile/main')), { reportName: 'Mark Brown', calls: [{ label: 'GP' }] }));
  await assertFails(updateDoc(doc(as(MARK), p('profile/main')), { checkinDrafts: { 'morning:2026-11-11': { answers: '{}' } } }));
  await assertFails(updateDoc(doc(as(MARK), p('profile/main')), { flarePlan: { steps: 'x' } }));
  await assertFails(write(MARK, p('reminders/r1'), { medName: 'Paracetamol', at: '09:00' }));
  // agreed: records again; a circle from before consent was recorded is not held here
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { consent: { status: 'given' } }, { merge: true }); });
  await assertSucceeds(write(MARK, p('entries/e-new'), { type: 'note', day: '2026-11-11', note: 'Now fine', addedBy: 'Mark' }));
  await assertSucceeds(write(MARK, `households/${A}/days/2026-11-11`, { done: true }));
});

test('only the patient, or whoever set the circle up, switches the mood words to the team (d3)', async () => {
  const p = `households/${A}/profile/main`;
  await assertFails(updateDoc(doc(as(SHELLEY), p), { moodWordsToTeam: true })); // a carer who did not set it up
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p), { proteinTarget: 90 })); // other settings as before
  await assertSucceeds(updateDoc(doc(as(MARK), p), { moodWordsToTeam: true }));
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p), { reportName: 'Mark Brown' })); // the switch left as it is
  await assertFails(updateDoc(doc(as(SHELLEY), p), { moodWordsToTeam: false }));
  await assertFails(updateDoc(doc(as(HAYLEY), p), { reportName: 'x' })); // a Supporter changes nothing
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { owner: SHELLEY }, { merge: true }); });
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p), { moodWordsToTeam: false })); // she set it up
});

test('only the patient, or whoever set the circle up, changes the circle\'s limits (d10)', async () => {
  const p = `households/${A}/profile/main`;
  const ox = { limits: { oxygen: { amber: 87, red: 84, who: 'Respiratory nurse', fromTeam: true } } };
  await assertFails(updateDoc(doc(as(SHELLEY), p), ox)); // a carer who did not set it up
  await assertSucceeds(updateDoc(doc(as(MARK), p), ox)); // the patient
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p), { proteinTarget: 80 })); // her other settings still save, the limits untouched
  await assertFails(updateDoc(doc(as(SHELLEY), p), { limits: {} }));
  await assertFails(updateDoc(doc(as(HAYLEY), p), ox)); // a Supporter changes nothing
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), `households/${A}`), { owner: SHELLEY }, { merge: true }); });
  await assertSucceeds(updateDoc(doc(as(SHELLEY), p), { limits: {} })); // she set it up
});
