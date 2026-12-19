/* Household admin from the Actions tab (.github/workflows/household-admin.yml), with the bridge's
   service account, so no secret leaves GitHub and nobody fights the Firebase console:

   ACTION=create      a new household: HOUSEHOLD_NAME, OWNER_UID (from Authentication > Users),
                      OWNER_NAME, OWNER_RELATION (patient, carer or none). Prints the new id.
   ACTION=add-member  HOUSEHOLD_ID, USER_UID, NAME, ROLE (family, readonly, viewer), RELATION.
                      Re-running updates the record in place. A sign-in already in another
                      household is refused unless MOVE=yes.
   ACTION=remove-member  HOUSEHOLD_ID, USER_UID: the person keeps their sign-in but sees nothing.
   ACTION=new-key     HOUSEHOLD_ID: makes a fresh Apple Health inbox key for the household, links
                      its hash and stores the key under private/health, where the app shows it
                      (More > Settings > Apple Health). The key itself is never printed here.
   ACTION=list        every household with its members, and the Beta code and "who told you" it came in on.
   ACTION=beta-code   CODE (letters and digits, say WARD1), LABEL (where it goes: "Ward 1 patients"),
                      OFF=yes to switch an existing code off (a leaked one), otherwise made or switched on.
   ACTION=beta-codes  every Beta code with its state and uses (masked).
  ACTION=beta-rotate (v292) CODE "NEW1,NEW2" and LABEL "Label one,Label two": every other code is
                     switched off and these are made or switched on. Prints counts only; delete the
                     run's log afterwards, since the inputs show in it.
   ACTION=dose-use-check / dose-use  (v267) DOSE_USE "Medicine A | 21:00-01:00 | Sleep | Pain": what each logged dose was for, by its time.
   ACTION=unseed-check / unseed  (v248) until v248 every new circle was given the app's starter medicines list,
                      the app's old starter list. These list (unseed-check) or delete (unseed) those
                      copies in every circle that came in on a Beta code (Mark's own circle has none), keeping any
                      the circle has renamed or changed the dose of, or logged a dose of.
                      ALL=yes (v253) checks every circle, Beta code or not, naming its members, and leaves alone
                      only HOUSEHOLD_ID (Mark's own, whose medicines are real); unseed with ALL=yes refuses to run
                      without HOUSEHOLD_ID.

   PUBLIC LOGS (v291, the security review of 23 October 2026): this repository is public, so anyone can read
   every Actions run's log. Nothing printed here may name a person, a medicine, a Beta code, a label or a time
   anything was taken or eaten: ids, counts and states only. A circle is found by HOUSEHOLD_ID (from list), never
   by a person's name. */
import fsNode from 'node:fs';
import { loadServiceAccount, connect, str, ts, fieldString, newId, newKey, sha256Hex } from './lib/firestore_rest.mjs';

const action = (process.env.ACTION || '').trim();
/* (v435) the words typed into the workflow's boxes (a name, a code, a label, a medicine) come from the run's event file, never from
   env, so the public log's env block cannot show them; and they are masked in case anything prints them */
const TYPED = { NAME: 'name', OWNER_NAME: 'name', HOUSEHOLD_NAME: 'household_name', CODE: 'code', LABEL: 'label', DOSE_USE: 'dose_use' };
let typedIn = {};
try { typedIn = JSON.parse(fsNode.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs || {}; } catch (e) { typedIn = {}; }
for (const v of Object.values(typedIn)) if (typeof v === 'string' && v.trim().length > 1) console.log('::add-mask::' + v.trim());
const env = (k) => String(process.env[k] || (TYPED[k] && typedIn[TYPED[k]]) || '').trim();
const uidOk = (u) => /^[A-Za-z0-9]{20,40}$/.test(u);
const relation = (r) => (['patient', 'carer'].includes(r) ? r : '');
const hidden = (s) => (s ? String(s).slice(0, 2) + '***' : '');
const sa = loadServiceAccount('FIREBASE_SERVICE_ACCOUNT');
const fs = await connect(sa);

async function household(hid) {
  const h = await fs.get('households/' + hid);
  if (!h) { console.error('No household ' + hid); process.exit(1); }
  return h;
}
async function addMember(hid, uid, name, role, rel, move) {
  if (!uidOk(uid)) { console.error('UID must be the 28-character id from Authentication > Users'); process.exit(1); }
  if (!name) { console.error('NAME is required'); process.exit(1); }
  if (!['family', 'readonly', 'viewer'].includes(role)) { console.error('ROLE must be family, readonly or viewer'); process.exit(1); }
  const pointer = await fs.get('users/' + uid);
  const current = pointer && fieldString(pointer, 'household');
  if (current && current !== hid && !move) { console.error(`This sign-in already belongs to household ${current}. Set MOVE=yes to move it.`); process.exit(1); }
  if (current && current !== hid) { await fs.deleteMany([`${fs.root}/households/${current}/members/${uid}`]); console.log(`Removed from household ${current}`); }
  await fs.set(`households/${hid}/members/${uid}`, { name: str(name), role: str(role), relation: str(rel), addedBy: str('workflow'), addedAt: ts() });
  await fs.merge('users/' + uid, { household: str(hid) });
  console.log(`households/${hid}: member ${hidden(uid)} saved, ${role}${rel ? ', ' + rel : ''}`);
}

if (action === 'create') {
  const name = env('HOUSEHOLD_NAME'), uid = env('OWNER_UID');
  if (!name) { console.error('HOUSEHOLD_NAME is required'); process.exit(1); }
  const hid = newId();
  await fs.set('households/' + hid, { name: str(name), owner: str(uid), createdAt: ts() });
  console.log(`Created household ${hid}`);
  await addMember(hid, uid, env('OWNER_NAME'), 'family', relation(env('OWNER_RELATION')), false);
} else if (action === 'add-member') {
  const hid = env('HOUSEHOLD_ID');
  await household(hid);
  await addMember(hid, env('USER_UID'), env('NAME'), env('ROLE'), relation(env('RELATION')), env('MOVE') === 'yes');
} else if (action === 'remove-member') {
  const hid = env('HOUSEHOLD_ID'), uid = env('USER_UID');
  await household(hid);
  await fs.deleteMany([`${fs.root}/households/${hid}/members/${uid}`, `${fs.root}/users/${uid}`]);
  console.log(`Removed member ${hidden(uid)} from household ${hid}`);
} else if (action === 'new-key') {
  const hid = env('HOUSEHOLD_ID');
  await household(hid);
  const key = newKey();
  const old = await fs.get(`households/${hid}/private/health`);
  if (old && fieldString(old, 'key')) await fs.deleteMany([`${fs.root}/healthKeys/${sha256Hex(fieldString(old, 'key'))}`]);
  await fs.set('healthKeys/' + sha256Hex(key), { household: str(hid), label: str('Made by the workflow'), createdAt: ts() });
  await fs.set(`households/${hid}/private/health`, { key: str(key), createdAt: ts() });
  console.log(`New inbox key for household ${hid} (hash ${sha256Hex(key).slice(0, 8)}...). Read it in the app under More > Settings > Apple Health.`);
} else if (action === 'beta-code') {
  const code = env('CODE').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24), label = env('LABEL'), off = env('OFF') === 'yes';
  if (code.length < 4) { console.error('CODE must be at least four letters or digits'); process.exit(1); }
  const old = await fs.get('betaCodes/' + code);
  if (!old && off) { console.error('No Beta code ' + code); process.exit(1); }
  if (old) await fs.merge('betaCodes/' + code, { active: { booleanValue: !off }, ...(label ? { label: str(label) } : {}) });
  else await fs.set('betaCodes/' + code, { label: str(label || code), active: { booleanValue: true }, uses: { integerValue: '0' }, createdAt: ts() });
  console.log(`Beta code ${hidden(code)}: ${off ? 'switched off' : old ? 'on' : 'made'}. People type it when they create an account, or use the link https://app.mymedicaldaybook.co.uk/?beta= followed by the code.`);
} else if (action === 'beta-rotate') {
  const codes = env('CODE').split(',').map(c => c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24)).filter(Boolean);
  const labels = env('LABEL').split(',').map(l => l.trim());
  if (!codes.length || codes.some(c => c.length < 6)) { console.error('CODE must list one or more new codes of six or more letters or digits, separated by commas'); process.exit(1); }
  let off = 0, made = 0, on = 0;
  for (const c of await fs.list('betaCodes')) {
    if (codes.includes(c.id)) continue;
    if (c.fields.active && c.fields.active.booleanValue === false) continue;
    await fs.merge('betaCodes/' + c.id, { active: { booleanValue: false } });
    off++;
  }
  for (const [i, code] of codes.entries()) {
    const label = labels[i] || 'Beta';
    const old = await fs.get('betaCodes/' + code);
    if (old) { await fs.merge('betaCodes/' + code, { active: { booleanValue: true }, label: str(label) }); on++; }
    else { await fs.set('betaCodes/' + code, { label: str(label), active: { booleanValue: true }, uses: { integerValue: '0' }, createdAt: ts() }); made++; }
  }
  console.log(`Beta codes: ${off} switched off, ${made} made, ${on} switched back on. Delete this run's log now.`);
} else if (action === 'beta-codes') {
  const codes = await fs.list('betaCodes');
  for (const c of codes) console.log(`${hidden(c.id)}  ${c.fields.active && c.fields.active.booleanValue === false ? 'off' : 'on'}  used ${(c.fields.uses && c.fields.uses.integerValue) || 0} times`);
  if (!codes.length) console.log('No Beta codes yet. Make one with beta-code.');
} else if (action === 'unseed-check' || action === 'unseed') {
  const SEED = { dalteparin: 'Dalteparin injection', 'co-amoxiclav': 'Co-amoxiclav 500/125mg', creon: 'Creon 25000', oramorph: 'Oramorph 10mg/5ml', diazepam: 'Diazepam', metoclopramide: 'Metoclopramide', chlorphenamine: 'Chlorphenamine', 'menthol-cream': 'Menthol 2% cream', macrogol: 'Macrogol sachets', senna: 'Senna' };
  const apply = action === 'unseed';
  const all = env('ALL') === 'yes', keep = env('HOUSEHOLD_ID');
  if (all && apply && !keep) { console.error('unseed with ALL=yes needs HOUSEHOLD_ID: the circle to leave alone (Mark\'s own)'); process.exit(1); }
  let total = 0;
  for (const h of await fs.list('households')) {
    const code = fieldString(h.fields, 'betaCode') || (all ? 'no Beta code' : '');
    if (all) {
      const who = (await fs.list(`households/${h.id}/members`)).length;
      console.log(`--- ${h.id}  ${who} member${who === 1 ? '' : 's'}`);
      if (h.id === keep) { console.log(`${h.id}: left alone (HOUSEHOLD_ID)`); continue; }
    }
    if (!code) { console.log(`${h.id}: no Beta code, left alone`); continue; }
    const meds = await fs.list(`households/${h.id}/medicines`);
    const copies = meds.filter((m) => SEED[m.id] && fieldString(m.fields, 'name') === SEED[m.id]);
    if (!copies.length) { console.log(`${h.id}: none`); continue; }
    const dosed = new Set((await fs.list(`households/${h.id}/entries`)).filter((e) => fieldString(e.fields, 'type') === 'med').map((e) => fieldString(e.fields, 'medId')));
    const go = copies.filter((m) => !dosed.has(m.id));
    const kept = copies.filter((m) => dosed.has(m.id)).map((m) => m.id);
    console.log(`${h.id}: ${go.length} starter medicines to ${apply ? 'delete' : 'remove'}${kept.length ? '; ' + kept.length + ' kept, doses logged' : ''}`);
    if (apply && go.length) await fs.deleteMany(go.map((m) => `${fs.root}/households/${h.id}/medicines/${m.id}`));
    total += go.length;
  }
  console.log(apply ? `Deleted ${total}.` : `${total} would be deleted. Run unseed to delete them.`);
} else if (action === 'food-check') {
  /* Read only, with the person's agreement (a Beta tester, 21 October 2026: a lunch missing from the timeline). Since v291 it
     prints counts only (the log is public): entries a day by type over the last three days, and how many saved meals,
     never what was eaten, when, or by whom. HOUSEHOLD_ID names the circle. */
  const hid = env('HOUSEHOLD_ID');
  if (!hid) { console.error('Give HOUSEHOLD_ID (from list)'); process.exit(1); }
  await household(hid);
  const tsv = (f, k) => (f && f[k] && f[k].timestampValue) || '';
  const since = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  const all = await fs.list(`households/${hid}/entries`);
  const es = all.filter((e) => fieldString(e.fields, 'day') >= since || tsv(e.fields, 'createdAt').slice(0, 10) >= since);
  const byDay = {};
  for (const e of es) { const d = fieldString(e.fields, 'day'), t = fieldString(e.fields, 'type'); byDay[d] = byDay[d] || {}; byDay[d][t] = (byDay[d][t] || 0) + 1; }
  console.log(`Circle ${hid}: ${all.length} entries in all; ${all.filter((e) => fieldString(e.fields, 'type') === 'food').length} food entries on any day.`);
  for (const d of Object.keys(byDay).sort()) console.log(`  ${d}: ${Object.entries(byDay[d]).map(([t, n]) => t + ' ' + n).join(', ')}`);
  console.log(`Saved meals: ${(await fs.list(`households/${hid}/meals`)).length}.`);
} else if (action === 'dose-use-check' || action === 'dose-use') {
  /* (v267) Mark, 22 October 2026: one medicine taken in the late evening was always for sleep, the rest for pain. Marks each logged dose of one medicine with what it was for (forUse, v263) by the London time it
     was taken. DOSE_USE is "Medicine | 21:00-01:00 | use inside | use outside". dose-use-check lists and changes
     nothing; dose-use saves it, and gives the medicine the second use only when it has none (never over what the person set). NAME (a member's first name) must find one circle, or give HOUSEHOLD_ID. */
  const apply = action === 'dose-use';
  const parts = env('DOSE_USE').split('|').map((x) => x.trim());
  const m = (parts[1] || '').match(/^(\d{1,2}):?(\d{2})?\s*-\s*(\d{1,2}):?(\d{2})?$/);
  if (parts.length < 4 || !parts[0] || !m || !parts[2] || !parts[3]) { console.error('DOSE_USE must read like: Medicine A | 21:00-01:00 | Sleep | Pain'); process.exit(1); }
  const [medWord, , useIn, useOut] = parts;
  const startMin = Number(m[1]) * 60 + Number(m[2] || 0), endMin = Number(m[3]) * 60 + Number(m[4] || 0);
  const inWindow = (mins) => (startMin <= endMin ? mins >= startMin && mins < endMin : mins >= startMin || mins < endMin);
  const hid = env('HOUSEHOLD_ID');
  if (!hid) { console.error('Give HOUSEHOLD_ID (from list)'); process.exit(1); }
  await household(hid);
  const meds = (await fs.list(`households/${hid}/medicines`)).filter((x) => fieldString(x.fields, 'name').toLowerCase().includes(medWord.toLowerCase()));
  const medIds = new Set(meds.map((x) => x.id));
  console.log(`Circle ${hid}: ${meds.length} matching medicine${meds.length === 1 ? '' : 's'}.`);
  const tsv = (f, k) => (f && f[k] && f[k].timestampValue) || '';
  const doses = (await fs.list(`households/${hid}/entries`)).filter((e) => fieldString(e.fields, 'type') === 'med'
    && (medIds.has(fieldString(e.fields, 'medId')) || fieldString(e.fields, 'medName').toLowerCase().includes(medWord.toLowerCase())));
  const counts = { [useIn]: 0, [useOut]: 0 }, writes = [];
  doses.sort((a, b) => tsv(a.fields, 'at').localeCompare(tsv(b.fields, 'at')));
  for (const e of doses) {
    const at = tsv(e.fields, 'at');
    if (!at) continue;
    const [hh, mm] = new Date(at).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
    const use = inWindow(hh * 60 + mm) ? useIn : useOut;
    counts[use] += 1;
    const was = fieldString(e.fields, 'forUse');
    if (was !== use) writes.push([e.id, use]);
  }
  console.log(`${doses.length} doses: ${counts[useIn]} inside the window, ${counts[useOut]} outside. ${writes.length} to ${apply ? 'save' : 'change'}.`);
  if (apply) {
    for (const [id, use] of writes) await fs.merge(`households/${hid}/entries/${id}`, { forUse: str(use), updatedAt: ts() });
    /* the medicine's two uses are only filled in when it has none yet: never write over what the person set */
    const unset = meds.filter((x) => !fieldString(x.fields, 'alsoFor'));
    for (const x of unset) await fs.merge(`households/${hid}/medicines/${x.id}`, { purpose: str(fieldString(x.fields, 'purpose') || useIn), alsoFor: str(useOut) });
    console.log(`Saved ${writes.length} doses.` + (unset.length ? ` Gave ${unset.length} medicine${unset.length === 1 ? '' : 's'} a second use.` : ' The medicine\'s own uses were left as they are.'));
  } else console.log('Nothing changed. Run dose-use to save it.');
} else if (action === 'authority-checked') {
  /* (v448) Mark 1 Apps has checked a carer's legal authority (the LPA on GOV.UK, or a copy): marked on the circle's consent record */
  const hid = env('HOUSEHOLD_ID');
  const h = await household(hid);
  const c = h && h.consent && h.consent.mapValue ? h.consent.mapValue.fields : null;
  if (!c || fieldString(c, 'status') !== 'authority') { console.error('That circle has no legal authority recorded.'); process.exit(1); }
  await fs.merge('households/' + hid, { consent: { mapValue: { fields: { ...c, authorityChecked: { booleanValue: true }, authorityCheckedAt: ts() } } } });
  console.log(`Authority marked as checked for household ${hid}`);
} else if (action === 'checkin-parts-check' || action === 'checkin-parts') {
  /* (v494) every morning, evening and carer check-in gets its copy without how they feel (type checkinpart, id + '_part'),
     the one a read-only member who may not see Wellbeing reads. Run once after v494; the app writes them from then on.
     Counts only. HOUSEHOLD_ID limits it to one circle. */
  const apply = action === 'checkin-parts';
  const WELL = ['mood', 'moodNote', 'lookingForward', 'wb', 'journal', 'goodThing', 'noticed'];
  const only = env('HOUSEHOLD_ID');
  const hs = only ? [{ id: only }] : await fs.list('households', { namesOnly: true });
  let made = 0, had = 0, skipped = 0;
  for (const hh of hs) {
    const rows = await fs.run(`households/${hh.id}/entries`, { where: { fieldFilter: { field: { fieldPath: 'type' }, op: 'IN', value: { arrayValue: { values: [{ stringValue: 'checkin' }, { stringValue: 'checkinpart' }] } } } } });
    const parts = new Set(rows.filter((r) => fieldString(r.fields, 'type') === 'checkinpart').map((r) => r.id));
    const docs = [];
    for (const r of rows) {
      if (fieldString(r.fields, 'type') !== 'checkin') continue;
      if (!['morning', 'evening', 'carer'].includes(fieldString(r.fields, 'slot'))) { skipped++; continue; }
      if (parts.has(r.id + '_part')) { had++; continue; }
      const fields = {};
      for (const [k, v] of Object.entries(r.fields)) if (!WELL.includes(k) && !/^mood/i.test(k)) fields[k] = v;
      fields.type = str('checkinpart');
      docs.push({ path: `households/${hh.id}/entries/${r.id}_part`, fields });
    }
    if (apply && docs.length) await fs.putMany(docs);
    made += docs.length;
  }
  console.log(`${hs.length} circle${hs.length === 1 ? '' : 's'}: ${made} check-in copies ${apply ? 'made' : 'to make'}, ${had} already there, ${skipped} with nothing but how they feel (Your week, the carer's mood rows)`);
} else if (action === 'filled-check' || action === 'filled-relabel') {
  /* (v553, d24, Mark, 19 December 2026) a patient's own morning or evening check-in that a carer filled in (possible from v377
     until v433 stopped it) is relabelled as filled in by that carer for the patient: a new document {day}_for{slot}_{uid} with
     the same answers and the slot formorning or forevening, its copy without how they feel likewise, and the old pair deleted,
     so past reports keep it out of the patient's own figures. Found by the writer's stamp (uid) where the member is a carer;
     one saved before the stamp (v331) by a carer's name is counted apart and relabelled only with the all_circles box ticked (ALL=yes). Counts only.
     HOUSEHOLD_ID limits it to one circle. */
  const apply = action === 'filled-relabel', byName = env('ALL') === 'yes';
  const only = env('HOUSEHOLD_ID');
  const hs = only ? [{ id: only }] : await fs.list('households', { namesOnly: true });
  let found = 0, named = 0, done = 0, circles = 0;
  for (const hh of hs) {
    const ms = await fs.list(`households/${hh.id}/members`);
    const carerUid = new Set(ms.filter((m) => fieldString(m.fields, 'relation') === 'carer').map((m) => m.id));
    const carerName = new Map(ms.filter((m) => fieldString(m.fields, 'relation') === 'carer' && fieldString(m.fields, 'name')).map((m) => [fieldString(m.fields, 'name'), m.id]));
    if (!carerUid.size) continue;
    const rows = await fs.run(`households/${hh.id}/entries`, { where: { fieldFilter: { field: { fieldPath: 'type' }, op: 'EQUAL', value: { stringValue: 'checkin' } } } });
    const docs = [], gone = [];
    let here = 0;
    for (const r of rows) {
      const slot = fieldString(r.fields, 'slot');
      if (slot !== 'morning' && slot !== 'evening') continue;
      const uid = fieldString(r.fields, 'uid');
      let who = '';
      if (uid && carerUid.has(uid)) { who = uid; found++; }
      else if (!uid && carerName.has(fieldString(r.fields, 'addedBy'))) { named++; if (!byName) continue; who = carerName.get(fieldString(r.fields, 'addedBy')); }
      else continue;
      here++;
      const id = `${fieldString(r.fields, 'day') || r.id.split('_')[0]}_for${slot}_${who}`;
      const fields = { ...r.fields, slot: str('for' + slot), relabelledFrom: str(r.id), relabelledAt: ts() };
      if (!uid) fields.uid = str(who);
      docs.push({ path: `households/${hh.id}/entries/${id}`, fields });
      const part = {};
      for (const [k, v] of Object.entries(fields)) if (!['mood', 'moodNote', 'lookingForward', 'wb', 'journal', 'goodThing', 'noticed', 'roughNote'].includes(k) && !/^mood/i.test(k)) part[k] = v;
      part.type = str('checkinpart');
      docs.push({ path: `households/${hh.id}/entries/${id}_part`, fields: part });
      gone.push(`${fs.root}/households/${hh.id}/entries/${r.id}`, `${fs.root}/households/${hh.id}/entries/${r.id}_part`);
    }
    if (here) circles++;
    if (apply && docs.length) { await fs.putMany(docs); await fs.deleteMany(gone); done += docs.length / 2; }
  }
  console.log(`${hs.length} circle${hs.length === 1 ? '' : 's'} looked at, ${circles} with any: ${found} check-in${found === 1 ? '' : 's'} a carer filled in for the patient (by the stamp), ${named} more by a carer's name from before the stamp${byName ? '' : ' (left; tick all_circles to include)'}. ${apply ? done + ' relabelled.' : 'Nothing changed (filled-check).'}`);
} else if (action === 'daymood-check' || action === 'daymood-move') {
  /* (v498, the website review) the calendar's day mood mark moves from days/{day}.mood, which a member limited to Treatment
     may read, to daymood/{day}, which only those who may see Wellbeing read; and a member already given Wellbeing gets the
     new collection in seeCols. Run once after v498; the app writes daymood from then on. Counts only. HOUSEHOLD_ID limits it. */
  const apply = action === 'daymood-move';
  const only = env('HOUSEHOLD_ID');
  const hs = only ? [{ id: only }] : await fs.list('households', { namesOnly: true });
  let moved = 0, members = 0;
  for (const hh of hs) {
    const days = await fs.list(`households/${hh.id}/days`);
    const docs = [], strip = [];
    for (const d of days) {
      const m = d.fields.mood;
      if (!m) continue;
      const v = Math.round(Number(m.integerValue != null ? m.integerValue : m.doubleValue));
      if (v >= 1 && v <= 5) docs.push({ path: `households/${hh.id}/daymood/${d.id}`, fields: { mood: { integerValue: String(v) }, updatedAt: ts() } });
      strip.push(`households/${hh.id}/days/${d.id}`);
    }
    if (apply && docs.length) await fs.putMany(docs);
    if (apply) for (const path of strip) await fs.unset(path, ['mood']);
    moved += strip.length;
    const ms = await fs.list(`households/${hh.id}/members`);
    for (const m of ms) {
      const arr = (k) => (m.fields[k] && m.fields[k].arrayValue && m.fields[k].arrayValue.values || []).map((x) => x.stringValue);
      if (!m.fields.seeCols || !arr('see').includes('wellbeing') || arr('seeCols').includes('daymood')) continue;
      members++;
      if (apply) await fs.merge(`households/${hh.id}/members/${m.id}`, { seeCols: { arrayValue: { values: [...arr('seeCols'), 'daymood'].map((c) => str(c)) } } });
    }
  }
  console.log(`${hs.length} circle${hs.length === 1 ? '' : 's'}: ${moved} day mood mark${moved === 1 ? '' : 's'} ${apply ? 'moved' : 'to move'}, ${members} member${members === 1 ? '' : 's'} given Wellbeing ${apply ? 'given' : 'to give'} the new collection`);
} else if (action === 'beta-stamp-check' || action === 'beta-stamp') {
  /* (v516, Mark, 8 December 2026) the record of the Beta circles: every care circle made before Daybook is live on both
     stores keeps Daybook free for good if a price ever comes in. The stamp (betaCircle, betaCircleAt) sits on the circle's
     own record, which no app or member can write (firestore.rules), so it can be trusted later. Run it at any time before
     the launch and once more on the launch day; then put that day in BETA_CIRCLES_CLOSE, after which a circle made later is
     never stamped. Counts only. */
  const BETA_CIRCLES_CLOSE = ''; // the launch day, e.g. '2027-02-04T00:00:00Z', once both stores are live
  const apply = action === 'beta-stamp';
  const hs = await fs.list('households');
  let had = 0, add = 0, late = 0;
  for (const h of hs) {
    if (h.fields && h.fields.betaCircle && h.fields.betaCircle.booleanValue) { had++; continue; }
    const made = h.fields && h.fields.createdAt && h.fields.createdAt.timestampValue ? h.fields.createdAt.timestampValue : '';
    if (BETA_CIRCLES_CLOSE && made && made >= BETA_CIRCLES_CLOSE) { late++; continue; }
    add++;
    if (apply) await fs.merge('households/' + h.id, { betaCircle: { booleanValue: true }, betaCircleAt: ts() });
  }
  console.log(`${hs.length} circles: ${had} already stamped as Beta circles, ${add} ${apply ? 'stamped now' : 'would be stamped'}, ${late} made after the launch and left alone`);
} else if (action === 'viewers-check' || action === 'viewers-move') {
  /* (v574, d6, Mark agreed 19 December 2026) the old "viewer" role has no More tab, so a viewer cannot sign out, delete
     their account or read Privacy (Apple 5.1.1(v)). viewers-move makes each one a Supporter who sees medicines, treatment
     and readings, which is what a new limited invite makes (the bridge's seeFieldsOf). Counts and masked ids only. */
  const apply = action === 'viewers-move';
  const arr = (list) => ({ arrayValue: { values: list.map((v) => str(v)) } });
  const fields = { role: str('readonly'), see: arr(['medicines', 'treatment', 'readings']),
    seeTypes: arr(['med', 'temp', 'vitals', 'weight', 'sleep', 'nap', 'exercise']), seeCols: arr(['medicines', 'days', 'exercise']) };
  const hs = await fs.list('households');
  let n = 0, circles = 0;
  for (const h of hs) {
    const vs = (await fs.list(`households/${h.id}/members`)).filter((m) => fieldString(m.fields, 'role') === 'viewer');
    if (!vs.length) continue;
    circles++;
    for (const m of vs) {
      n++;
      console.log(`   circle ${hidden(h.id)}: viewer ${hidden(m.id)} ${apply ? 'is now a Supporter (medicines, treatment, readings)' : 'would become a Supporter'}`);
      if (apply) await fs.merge(`households/${h.id}/members/${m.id}`, fields);
    }
  }
  console.log(`${hs.length} circles checked: ${n} viewer${n === 1 ? '' : 's'} in ${circles} circle${circles === 1 ? '' : 's'}${apply ? ', all moved' : ''}`);
} else if (action === 'health-source-check') {
  /* (v575, d18) is Health Auto Export (the /health inbox, keyed) still used anywhere? The last raw message each circle sent
     says which way it came: the apps add a `source`; Health Auto Export does not. Since v575 the bridge also stamps each
     route's last date on bridge/last (`via`). Masked ids, dates and the route only. */
  const hs = await fs.list('households');
  let hae = 0, app = 0, none = 0;
  for (const h of hs) {
    const d0 = await fs.get(`households/${h.id}/bridge/last`);
    if (!d0) { none++; continue; }
    const d = { fields: d0 };
    const at = d.fields && d.fields.receivedAt && d.fields.receivedAt.timestampValue ? d.fields.receivedAt.timestampValue.slice(0, 10) : 'no date';
    let src = '';
    try { src = (JSON.parse(fieldString(d.fields, 'sample') || '{}').source) || ''; } catch (e) { src = '(cut short)'; }
    const via = d.fields && d.fields.via && d.fields.via.mapValue ? Object.entries(d.fields.via.mapValue.fields || {}).map(([k, v]) => k + ' ' + String(v.timestampValue || '').slice(0, 10)).join(', ') : '';
    const kind = src ? 'the app (' + src + ')' : 'Health Auto Export';
    if (src) app++; else hae++;
    console.log(`   circle ${hidden(h.id)}: last message ${at}, by ${kind}${via ? '; routes: ' + via : ''}`);
  }
  console.log(`${hs.length} circles: last message by Health Auto Export in ${hae}, by the apps in ${app}, nothing ever in ${none}`);
} else if (action === 'members-check') {
  /* (2 December 2026) how each member of one circle got in and when: added by this tool (workflow), the sign-up that made
     the circle, or an invite or a request link (the inviter's masked id). Ids masked, no names. */
  const hid = env('HOUSEHOLD_ID');
  if (!hid) { console.error('HOUSEHOLD_ID is required (from list)'); process.exit(1); }
  await household(hid);
  const ms = await fs.list(`households/${hid}/members`);
  for (const m of ms) {
    const by = fieldString(m.fields, 'addedBy');
    const how = by === 'workflow' ? 'added by the admin tool' : by === 'sign-up' ? 'made the circle at sign-up' : by === 'invite' ? 'joined with an invite' : by === 'migration' ? 'moved across when circles began (v75)' : by ? 'joined with an invite or request from ' + hidden(by) : 'no record of how';
    const at = m.fields.addedAt && m.fields.addedAt.timestampValue ? m.fields.addedAt.timestampValue.slice(0, 10) : 'no date';
    const ptr = await fs.get('users/' + m.id);
    const inUse = ptr && fieldString(ptr, 'household') === hid ? 'this circle is the one in use' : 'another circle is in use on this sign-in';
    console.log(`   ${hidden(m.id)}  ${fieldString(m.fields, 'role')}${fieldString(m.fields, 'relation') ? ', ' + fieldString(m.fields, 'relation') : ''}  ${how}, ${at}; has a name: ${fieldString(m.fields, 'name') ? 'yes' : 'no'}; ${inUse}`);
  }
} else if (action === 'list') {
  const hs = await fs.list('households');
  for (const h of hs) {
    const via = [fieldString(h.fields, 'betaCode'), fieldString(h.fields, 'heardFrom')].filter(Boolean);
    const ms = await fs.list(`households/${h.id}/members`);
    const cs = h.fields && h.fields.consent && h.fields.consent.mapValue ? fieldString(h.fields.consent.mapValue.fields, 'status') : '';
    console.log(`${h.id}  ${ms.length} member${ms.length === 1 ? '' : 's'}${via.length ? '  (Beta code ' + hidden(via[0]) + ')' : ''}  consent: ${cs || 'not yet asked'}`);
    for (const m of ms) console.log(`   ${hidden(m.id)}  ${fieldString(m.fields, 'role')}${fieldString(m.fields, 'relation') ? ', ' + fieldString(m.fields, 'relation') : ''}`);
  }
  if (!hs.length) console.log('No households yet.');
} else {
  console.error('ACTION must be create, add-member, members-check, health-source-check, viewers-check, viewers-move, beta-stamp-check, beta-stamp, checkin-parts-check, checkin-parts, filled-check, filled-relabel, daymood-check, daymood-move, remove-member, new-key, beta-code, beta-codes, beta-rotate, unseed-check, unseed, food-check, dose-use-check, dose-use, authority-checked or list');
  process.exit(1);
}
