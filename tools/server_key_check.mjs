import { createSign } from 'node:crypto';
import { loadServiceAccount } from './lib/firestore_rest.mjs';

const sa = loadServiceAccount('SERVER_KEY');
const PROJECT = 'care-log-3d05a', WEB_APP = '1:270131122577:web:87f4dd30cf5137d3560a30';
if (sa.project_id !== PROJECT) { console.error('This key is for a different Google project.'); process.exit(1); }
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const signed = (claims) => {
  const body = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc(claims), s = createSign('RSA-SHA256');
  s.update(body);
  return body + '.' + s.sign(sa.private_key, 'base64url');
};
const now = Math.floor(Date.now() / 1000);
async function bearer(scope) {
  const assertion = signed({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/' + scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString() });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) { console.error('Google did not accept this key: ' + r.status); process.exit(1); }
  return d.access_token;
}
const data = await bearer('datastore'), push = await bearer('firebase.messaging'), cloud = await bearer('cloud-platform');
async function ask(token, method, url, body) {
  const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
  const d = await r.json().catch(() => ({}));
  return { status: r.status, d, why: String((d.error && (d.error.status || d.error.message)) || '').slice(0, 60) };
}
const DB = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)`, ID = `https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:`;
const NOBODY = 'server-key-check-nobody', PAGE = DB + '/documents/bridge/serverkeycheck';
const fine = (r) => r.status === 200;
const refused = (r) => r.status === 403;
const NEEDED = [
  ['write a record', () => ask(data, 'PATCH', PAGE, { fields: { at: { timestampValue: new Date().toISOString() } } }), fine],
  ['read a record', () => ask(data, 'GET', PAGE), fine],
  ['delete a record', () => ask(data, 'DELETE', PAGE), fine],
  ['send a reminder', () => ask(push, 'POST', `https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { validate_only: true, message: { token: NOBODY, notification: { title: 'Daybook' } } }), (r) => r.status === 200 || (r.status === 400 && r.why === 'INVALID_ARGUMENT') || (r.status === 404 && r.why === 'NOT_FOUND')],
  ['look up a sign-in', () => ask(cloud, 'POST', ID + 'lookup', { localId: [NOBODY] }), fine],
  ['delete a sign-in', () => ask(cloud, 'POST', ID + 'delete', { localId: NOBODY }), (r) => r.status === 200 || (r.status === 400 && /USER_NOT_FOUND/.test(r.d.error && r.d.error.message))],
  ['make a password reset link', () => ask(cloud, 'POST', ID + 'sendOobCode', { requestType: 'PASSWORD_RESET', email: 'support@mymedicaldaybook.co.uk', returnOobLink: true }), (r) => r.status === 200 && !!r.d.oobLink],
  ['make a human check pass', () => ask(cloud, 'POST', `https://firebaseappcheck.googleapis.com/v1/projects/${PROJECT}/apps/${WEB_APP}:exchangeCustomToken`, { customToken: signed({ iss: sa.client_email, sub: sa.client_email, app_id: WEB_APP, aud: 'https://firebaseappcheck.googleapis.com/google.firebase.appcheck.v1.TokenExchangeService', iat: now, exp: now + 300 }) }), (r) => r.status === 200 && !!r.d.token]
];
const BARRED = [
  ['read or change the database rules', () => ask(cloud, 'GET', `https://firebaserules.googleapis.com/v1/projects/${PROJECT}/releases`)],
  ['reach the backups', () => ask(cloud, 'GET', DB + '/backupSchedules')],
  ['change the app check', () => ask(cloud, 'GET', `https://firebaseappcheck.googleapis.com/v1/projects/${PROJECT}/services`)]
];
let bad = 0;
console.log('The key number starts with ' + String(sa.private_key_id || '?').slice(0, 1));
const say = (good, words, r) => { if (!good) bad++; console.log((good ? 'ok    ' : 'NOT OK ') + words + (good ? '' : ': ' + r.status + ' ' + r.why)); };
for (const [name, go, good] of NEEDED) { const r = await go(); say(good(r), 'can ' + name, r); }
for (const [name, go] of BARRED) { const r = await go(); say(refused(r), 'cannot ' + name, r); }
console.log(bad ? bad + ' not right' : 'This key does what the server needs and no more of what was checked.');
if (bad) process.exitCode = 1;
