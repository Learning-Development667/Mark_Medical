/* Database indexes (v494). A read-only member who sees only some groups reads entries with where('type', 'in', [...]) beside
   a date range, which Firestore serves only from a composite index on entries (type, day). Run from the Actions tab,
   "Database indexes" workflow: ACTION=check lists the composite indexes on entries; ACTION=apply creates any missing.
   Prints index fields and states only. */
import { createSign } from 'node:crypto';
import { loadServiceAccount } from './lib/firestore_rest.mjs';

const action = (process.env.ACTION || 'check').trim();
const sa = loadServiceAccount(process.env.SA_ENV || 'FIREBASE_SERVICE_ACCOUNT');
const WANT = [
  { collectionGroup: 'entries', fields: [['type', 'ASCENDING'], ['day', 'ASCENDING']] }
];
const b64url = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const signer = createSign('RSA-SHA256'); signer.update(head + '.' + claims);
  const jwt = head + '.' + claims + '.' + signer.sign(sa.private_key, 'base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt });
  if (!r.ok) throw new Error('Could not get a token: ' + r.status);
  return (await r.json()).access_token;
}
const tok = await token();
const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/collectionGroups`;
const call = async (method, url, body) => {
  const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let d = {}; try { d = JSON.parse(t); } catch (e) { d = {}; }
  if (!r.ok) throw new Error(method + ' ' + r.status + ' ' + ((d.error && d.error.message) || t.slice(0, 200)));
  return d;
};
const sig = (fields) => fields.filter((f) => f.fieldPath !== '__name__').map((f) => f.fieldPath + ':' + (f.order || f.arrayConfig)).join(',');
for (const want of WANT) {
  const have = (await call('GET', `${base}/${want.collectionGroup}/indexes`)).indexes || [];
  const wantSig = want.fields.map(([p, o]) => p + ':' + o).join(',');
  const found = have.find((i) => i.queryScope === 'COLLECTION' && sig(i.fields || []) === wantSig);
  console.log(`${want.collectionGroup} (${wantSig}): ${found ? found.state : 'missing'}`);
  if (!found && action === 'apply') {
    await call('POST', `${base}/${want.collectionGroup}/indexes`, { queryScope: 'COLLECTION', fields: want.fields.map(([fieldPath, order]) => ({ fieldPath, order })) });
    console.log('  asked Firestore to build it; it takes a few minutes. Run check to see it become READY.');
  }
}
