
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sa = JSON.parse(process.env.DEMO_SERVICE_ACCOUNT || '{}');
if (!sa.client_email || !sa.private_key || !sa.project_id) {
  console.error('DEMO_SERVICE_ACCOUNT secret is missing or incomplete');
  process.exit(1);
}
if (process.env.REAL_PROJECT_ID && sa.project_id === process.env.REAL_PROJECT_ID) {
  console.error('Refusing to wipe: this service account belongs to the real project');
  process.exit(1);
}

const b64url = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const now = Math.floor(Date.now() / 1000);
const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
const signer = createSign('RSA-SHA256');
signer.update(header + '.' + claims);
const jwt = header + '.' + claims + '.' + signer.sign(sa.private_key, 'base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokenRes = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt
});
if (!tokenRes.ok) { console.error('Could not get a token: ' + tokenRes.status + ' ' + await tokenRes.text()); process.exit(1); }
const { access_token: token } = await tokenRes.json();

const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`;
const headers = { authorization: 'Bearer ' + token, 'content-type': 'application/json' };

async function listNames(path) {
  const names = [];
  let pageToken = '';
  do {
    const url = `${base}/${path}?pageSize=300&mask.fieldPaths=__name__${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
    const res = await fetch(url, { headers });
    if (res.status === 404) return names;
    if (!res.ok) throw new Error(`List ${path} failed: ${res.status} ${await res.text()}`);
    const body = await res.json();
    (body.documents || []).forEach((d) => names.push(d.name));
    pageToken = body.nextPageToken || '';
  } while (pageToken);
  return names;
}
async function deleteAll(names) {
  for (let i = 0; i < names.length; i += 400) {
    const res = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: names.slice(i, i + 400).map((name) => ({ delete: name })) }) });
    if (!res.ok) throw new Error(`Delete failed: ${res.status} ${await res.text()}`);
  }
}

let total = 0;
const COLLECTIONS = ['entries', 'medicines', 'documents', 'recordings', 'profile', 'days', 'daymood', 'cheers', 'exercise', 'meals', 'nutrition', 'bridge', 'pushSubs', 'reminders', 'private', 'drafts', 'profileParts'];
for (const prefix of ['households/demo/', '']) {
  for (const [parent, sub] of [['documents', 'pages'], ['recordings', 'parts']]) {
    for (const name of await listNames(prefix + parent)) {
      const id = name.split('/').pop();
      const children = await listNames(`${prefix}${parent}/${id}/${sub}`);
      await deleteAll(children);
      total += children.length;
    }
  }
  for (const col of COLLECTIONS) {
    const names = await listNames(prefix + col);
    await deleteAll(names);
    total += names.length;
    if (names.length) console.log(`${prefix}${col}: ${names.length} deleted`);
  }
}
console.log(`Demo wiped: ${total} documents removed from ${sa.project_id}. The app reseeds the example data on the next visit.`);

const shown = { window: {} };
vm.runInNewContext(readFileSync(new URL('../config.js', import.meta.url), 'utf8'), shown);
const demo = shown.window.DAYBOOK_DEMO || {};
const accounts = `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts`;
const ask = (what, body) => fetch(accounts + what, { method: 'POST', headers, body: JSON.stringify(body) });
if (demo.email && demo.password && demo.firebase && demo.firebase.projectId === sa.project_id) {
  const found = await ask(':lookup', { email: [demo.email] });
  const user = found.ok ? ((await found.json()).users || [])[0] : null;
  const set = user ? await ask(':update', { localId: user.localId, password: demo.password, disableUser: false }) : null;
  console.log(set && set.ok ? 'Demo sign-in put back' : 'Demo sign-in could not be put back: ' + (set || found).status);
}
