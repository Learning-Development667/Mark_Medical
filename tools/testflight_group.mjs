import crypto from 'node:crypto';
import fs from 'node:fs';

const BUNDLE = 'uk.co.mark1apps.daybook';
const GROUP = process.env.GROUP_NAME || 'Circle Testers';
const BUILD = String(process.env.BUILD_NUMBER || '').trim();
const API = 'https://api.appstoreconnect.apple.com/v1';
if (!BUILD) { console.error('BUILD_NUMBER is missing'); process.exit(1); }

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
  let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) {  }
  return { ok: res.ok, status: res.status, json, codes: ((json && json.errors) || []).map((e) => e.code).join(',') };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const app = await asc('GET', `/apps?filter[bundleId]=${BUNDLE}&limit=1`);
const appId = app.json && app.json.data && app.json.data[0] && app.json.data[0].id;
if (!appId) { console.error('App not found', app.status, app.codes); process.exit(1); }

let build = null;
for (let i = 0; i < 90; i++) {
  const r = await asc('GET', `/builds?filter[app]=${appId}&filter[version]=${BUILD}&limit=1`);
  build = r.json && r.json.data && r.json.data[0];
  const state = build && build.attributes.processingState;
  if (state === 'VALID') break;
  if (state === 'FAILED' || state === 'INVALID') { console.error('Build ' + BUILD + ' processing ' + state); process.exit(1); }
  if (i % 4 === 0) console.log('Build ' + BUILD + ': ' + (state || 'not listed yet') + ', waiting');
  build = null;
  await sleep(30000);
}
if (!build) { console.error('Build ' + BUILD + ' was not ready after 45 minutes. Add it to the group by hand.'); process.exit(1); }
console.log('Build ' + BUILD + ' processed');

const words = fs.readFileSync(process.env.NOTES_FILE || new URL('../native/ios/what-to-test.txt', import.meta.url), 'utf8').trim();
const locs = await asc('GET', `/builds/${build.id}/betaBuildLocalizations`);
const gb = ((locs.json && locs.json.data) || []).find((l) => /^en-GB$/i.test(l.attributes.locale));
const wt = gb
  ? await asc('PATCH', `/betaBuildLocalizations/${gb.id}`, { data: { type: 'betaBuildLocalizations', id: gb.id, attributes: { whatsNew: words } } })
  : await asc('POST', '/betaBuildLocalizations', { data: { type: 'betaBuildLocalizations', attributes: { locale: 'en-GB', whatsNew: words }, relationships: { build: { data: { type: 'builds', id: build.id } } } } });
console.log('What to Test: ' + (wt.ok ? 'set' : 'not set (' + wt.status + ' ' + wt.codes + ')'));

const groups = await asc('GET', `/betaGroups?filter[app]=${appId}&limit=50`);
const group = ((groups.json && groups.json.data) || []).find((g) => g.attributes.name === GROUP);
if (!group) { console.error('Group not found: ' + GROUP); process.exit(1); }
let ext = null;
for (let i = 0; i < 40; i++) {
  const d = await asc('GET', `/builds/${build.id}/buildBetaDetail`);
  ext = d.json && d.json.data && d.json.data.attributes && d.json.data.attributes.externalBuildState;
  if (ext) break;
  if (i % 5 === 0) console.log('Build ' + BUILD + ': TestFlight record not there yet, waiting');
  await sleep(60000);
}
console.log('Build ' + BUILD + ' TestFlight state: ' + (ext || 'still none'));
let add = null;
for (let i = 0; i < 6; i++) {
  add = await asc('POST', `/betaGroups/${group.id}/relationships/builds`, { data: [{ type: 'builds', id: build.id }] });
  if (add.ok || add.status !== 404) break;
  await sleep(120000);
}
console.log('Added to ' + GROUP + ': ' + (add.ok ? 'yes' : 'no (' + add.status + ' ' + add.codes + ')'));
if (!add.ok) { console.error('Run the Apple status workflow later with this build number to add it (Apple had not finished setting it up).'); process.exit(1); }

const sub = await asc('POST', '/betaAppReviewSubmissions', { data: { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: build.id } } } } });
console.log('Beta review: ' + (sub.ok ? 'submitted' : sub.status === 409 ? 'not needed or already sent' : 'not sent (' + sub.status + ' ' + sub.codes + ')'));
