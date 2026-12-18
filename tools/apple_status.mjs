/* Apple status (v539, Mark: "we also need to check why we haven't heard anything from Apple and the app going live", and
   TestFlight's group step answering 404 for builds 50, 51, 57 and 58). Read only unless RETRY_BUILD is set: prints the App
   Store version and its review state, Apple's review submissions, the newest builds with their TestFlight states, the
   Circle Testers group, and, with RETRY_BUILD, tries that build's group step once more and prints Apple's full reason.
   States, dates and build numbers only; no names, emails or notes (the repository and its Actions logs are public).
   Env: ASC_KEY_PATH, ASC_KEY_ID, ASC_ISSUER_ID, optional RETRY_BUILD, optional GROUP_NAME. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const BUNDLE = 'uk.co.mark1apps.daybook';
const GROUP = process.env.GROUP_NAME || 'Circle Testers';
const API = 'https://api.appstoreconnect.apple.com/v1';
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: process.env.ASC_KEY_ID, typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: process.env.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: fs.readFileSync(process.env.ASC_KEY_PATH, 'utf8'), dsaEncoding: 'ieee-p1363' });
  return head + '.' + body + '.' + b64url(sig);
}
async function asc(method, path, body) {
  const res = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
  const errors = ((json && json.errors) || []).map((e) => [e.status, e.code, e.title, e.detail].filter(Boolean).join(' | '));
  return { ok: res.ok, status: res.status, json, errors };
}
const day = (s) => (s ? String(s).replace('T', ' ').slice(0, 16) + ' UTC' : '-');
const say = (...a) => console.log(...a);

const app = await asc('GET', `/apps?filter[bundleId]=${BUNDLE}&limit=1`);
const appId = app.json && app.json.data && app.json.data[0] && app.json.data[0].id;
if (!appId) { console.error('App not found', app.status, app.errors.join('; ')); process.exit(1); }
say('App Store id: ' + appId + ' (its page: https://apps.apple.com/gb/app/id' + appId + ')');

say('== App Store versions (newest first)');
const vers = await asc('GET', `/apps/${appId}/appStoreVersions?limit=5&include=build`);
if (!vers.ok) say('  could not read:', vers.status, vers.errors.join('; '));
const builds = new Map(((vers.json && vers.json.included) || []).filter((x) => x.type === 'builds').map((b) => [b.id, b.attributes.version]));
for (const v of (vers.json && vers.json.data) || []) {
  const a = v.attributes, b = v.relationships && v.relationships.build && v.relationships.build.data;
  say(`  ${a.platform} ${a.versionString}: ${a.appStoreState}${a.appVersionState ? ' (' + a.appVersionState + ')' : ''}, release ${a.releaseType || '-'}, made ${day(a.createdDate)}, build ${b ? builds.get(b.id) || '?' : 'none'}`);
}

say('== Review submissions (newest first)');
const subs = await asc('GET', `/reviewSubmissions?filter[app]=${appId}&limit=8`);
if (!subs.ok) say('  could not read:', subs.status, subs.errors.join('; '));
const subList = ((subs.json && subs.json.data) || []).slice().sort((x, y) => String(y.attributes.submittedDate || '').localeCompare(String(x.attributes.submittedDate || '')));
for (const s of subList) {
  const a = s.attributes;
  say(`  ${a.platform || '-'}: ${a.state}, submitted ${day(a.submittedDate)}`);
}
if (!subList.length && subs.ok) say('  none');

say('== Review submission items');
for (const sb of subList.slice(0, 3)) {
  const it = await asc('GET', `/reviewSubmissions/${sb.id}/items?limit=20`);
  if (!it.ok) { say('  could not read:', it.status, it.errors.join('; ')); continue; }
  const items = (it.json && it.json.data) || [];
  say(`  ${sb.attributes.state}: ${items.length} item(s): ${items.map((x) => x.attributes.state).join(', ') || 'none'}`);
}

// What App Review sees: set or not set, counts and states only. Never a value (contact, demo sign-in, notes).
const set = (x) => (x === null || x === undefined || x === '' ? 'NOT SET' : 'set');
say('== Ready for review (yes or no only)');
const ap = (app.json.data[0] || {}).attributes || {};
say(`  app: primary locale ${ap.primaryLocale || '-'}, content rights ${ap.contentRightsDeclaration || 'NOT SET'}, made for kids ${ap.isOrEverWasMadeForKids}`);
const infos = await asc('GET', `/apps/${appId}/appInfos?limit=5&include=primaryCategory,secondaryCategory`);
for (const inf of (infos.json && infos.json.data) || []) {
  const a = inf.attributes, rel = inf.relationships || {};
  const cat = (k) => (rel[k] && rel[k].data ? rel[k].data.id : 'none');
  say(`  app info: ${a.appStoreState || a.state || '-'}, age rating ${a.appStoreAgeRating || 'NOT SET'}, category ${cat('primaryCategory')}, second ${cat('secondaryCategory')}`);
  const ar = await asc('GET', `/appInfos/${inf.id}/ageRatingDeclaration`);
  const arA = (ar.json && ar.json.data && ar.json.data.attributes) || {};
  const blank = Object.keys(arA).filter((k) => arA[k] === null);
  say(`  age rating answers: ${ar.ok ? Object.keys(arA).length + ' questions, ' + (blank.length ? blank.length + ' unanswered (' + blank.join(', ') + ')' : 'all answered') : 'could not read ' + ar.status}`);
  const il = await asc('GET', `/appInfos/${inf.id}/appInfoLocalizations?limit=10`);
  for (const l of (il.json && il.json.data) || []) {
    const a2 = l.attributes;
    say(`  app info ${a2.locale}: name ${set(a2.name)}, subtitle ${set(a2.subtitle)}, privacy policy link ${set(a2.privacyPolicyUrl)}`);
  }
}
const cur = ((vers.json && vers.json.data) || []).find((v) => v.attributes.appStoreState !== 'READY_FOR_SALE') || ((vers.json && vers.json.data) || [])[0];
if (cur) {
  const ca = cur.attributes;
  say(`  version ${ca.versionString}: copyright ${set(ca.copyright)}, earliest release ${ca.earliestReleaseDate || 'none'}, downloadable ${ca.downloadable}`);
  const rd = await asc('GET', `/appStoreVersions/${cur.id}/appStoreReviewDetail`);
  const r = (rd.json && rd.json.data && rd.json.data.attributes) || null;
  if (!r) say('  review details: ' + (rd.ok ? 'NONE' : 'could not read ' + rd.status + ' ' + rd.errors.join('; ')));
  else say(`  review details: contact name ${set(r.contactFirstName)}/${set(r.contactLastName)}, phone ${set(r.contactPhone)}, email ${set(r.contactEmail)}, sign-in needed ${r.demoAccountRequired}, sign-in ${set(r.demoAccountName)}, password ${set(r.demoAccountPassword)}, notes ${r.notes ? r.notes.length + ' characters' : 'NONE'}`);
  const vl = await asc('GET', `/appStoreVersions/${cur.id}/appStoreVersionLocalizations?limit=10`);
  for (const l of (vl.json && vl.json.data) || []) {
    const a3 = l.attributes;
    const ss = await asc('GET', `/appStoreVersionLocalizations/${l.id}/appScreenshotSets?limit=20&include=appScreenshots`);
    const sets = ((ss.json && ss.json.data) || []).map((x) => `${x.attributes.screenshotDisplayType} ${(x.relationships && x.relationships.appScreenshots && x.relationships.appScreenshots.data || []).length}`);
    say(`  ${a3.locale}: description ${set(a3.description)}, keywords ${set(a3.keywords)}, support link ${set(a3.supportUrl)}, what's new ${set(a3.whatsNew)}, screenshots ${sets.join(', ') || 'NONE'}`);
  }
  const cb = await asc('GET', `/appStoreVersions/${cur.id}/build`);
  const ba = (cb.json && cb.json.data && cb.json.data.attributes) || null;
  if (ba) say(`  build ${ba.version}: ${ba.processingState}${ba.expired ? ', EXPIRED' : ''}, encryption answer ${ba.usesNonExemptEncryption === null || ba.usesNonExemptEncryption === undefined ? 'NOT SET' : ba.usesNonExemptEncryption}, minimum iOS ${ba.minOsVersion || '-'}`);
}
const av = await asc('GET', `/apps/${appId}/appAvailabilityV2`);
const avId = av.json && av.json.data && av.json.data.id;
if (!avId) say('  territories: could not read ' + av.status + ' ' + av.errors.join('; '));
else {
  const avA = av.json.data.attributes || {};
  const ta = await fetch('https://api.appstoreconnect.apple.com/v2/appAvailabilities/' + avId + '/territoryAvailabilities?limit=200&include=territory', { headers: { Authorization: 'Bearer ' + token() } }).then((r) => r.json()).catch(() => null);
  const rows = (ta && ta.data) || [];
  const on = rows.filter((t) => t.attributes.available).map((t) => (t.relationships && t.relationships.territory && t.relationships.territory.data ? t.relationships.territory.data.id : '?'));
  say(`  territories: on sale in ${on.length} of ${rows.length}: ${on.join(', ') || 'none'}; new countries automatically ${avA.availableInNewTerritories}`);
}

say('== Newest builds');
const bl = await asc('GET', `/builds?filter[app]=${appId}&sort=-uploadedDate&limit=12&include=buildBetaDetail`);
if (!bl.ok) say('  could not read:', bl.status, bl.errors.join('; '));
const details = new Map(((bl.json && bl.json.included) || []).filter((x) => x.type === 'buildBetaDetails').map((d) => [d.id, d.attributes]));
const buildList = (bl.json && bl.json.data) || [];
for (const b of buildList) {
  const a = b.attributes, dref = b.relationships && b.relationships.buildBetaDetail && b.relationships.buildBetaDetail.data;
  const d = dref ? details.get(dref.id) || {} : {};
  const rv = await asc('GET', `/betaAppReviewSubmissions?filter[build]=${b.id}&limit=1`);
  const r = rv.json && rv.json.data && rv.json.data[0];
  say(`  build ${a.version}: ${a.processingState}${a.expired ? ', expired' : ''}, uploaded ${day(a.uploadedDate)}, TestFlight internal ${d.internalBuildState || '-'}, external ${d.externalBuildState || '-'}, beta review ${r ? r.attributes.betaReviewState : 'none'}`);
}

say('== Group ' + GROUP);
const groups = await asc('GET', `/betaGroups?filter[app]=${appId}&limit=50`);
const group = ((groups.json && groups.json.data) || []).find((g) => g.attributes.name === GROUP);
if (!group) say('  not found');
else {
  const g = group.attributes;
  const gb = await asc('GET', `/betaGroups/${group.id}/builds?limit=50`);
  const inGroup = ((gb.json && gb.json.data) || []).map((b) => b.attributes.version).sort((x, y) => Number(y) - Number(x));
  say(`  internal ${g.isInternalGroup}, public link ${g.publicLinkEnabled ? 'on' : 'off'}, builds in it (newest 6): ${inGroup.slice(0, 6).join(', ') || 'none'}`);

  const want = String(process.env.RETRY_BUILD || '').trim();
  if (want) {
    say('== Try adding build ' + want + ' to ' + GROUP);
    const b = buildList.find((x) => x.attributes.version === want);
    if (!b) say('  build ' + want + ' is not among the newest 12');
    else {
      const add = await asc('POST', `/betaGroups/${group.id}/relationships/builds`, { data: [{ type: 'builds', id: b.id }] });
      say('  ' + (add.ok ? 'added' : 'refused: ' + add.errors.join('; ')));
      if (add.ok) {
        const sub = await asc('POST', '/betaAppReviewSubmissions', { data: { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: b.id } } } } });
        say('  beta review: ' + (sub.ok ? 'submitted' : sub.status === 409 ? 'not needed or already sent' : 'not sent: ' + sub.errors.join('; ')));
      }
    }
  }
}
