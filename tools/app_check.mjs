import { createSign } from 'node:crypto';
import { loadServiceAccount } from './lib/firestore_rest.mjs';

const action = (process.env.ACTION || 'check').trim();
const print256 = (process.env.PLAY_SHA256 || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
const sa = loadServiceAccount('FIREBASE_SERVICE_ACCOUNT');
const PID = sa.project_id, APP = 'uk.co.mark1apps.daybook', TTL = '3600s';
const SERVICES = { firestore: 'firestore.googleapis.com', 'sign-in': 'identitytoolkit.googleapis.com' };

const b64url = (s) => Buffer.from(s).toString('base64url');
async function cloudToken() {
  const now = Math.floor(Date.now() / 1000), aud = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const body = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud, iat: now, exp: now + 3600 }));
  const signer = createSign('RSA-SHA256'); signer.update(body);
  const r = await fetch(aud, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + body + '.' + signer.sign(sa.private_key, 'base64url') });
  if (!r.ok) throw new Error('Could not get a token: ' + r.status);
  return (await r.json()).access_token;
}
const token = await cloudToken();
async function call(method, url, body) {
  const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-goog-user-project': PID }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data = null; try { data = JSON.parse(text); } catch (e) { data = null; }
  if (!r.ok) throw new Error(method + ' ' + new URL(url).pathname.split('/').pop() + ': ' + r.status + ' ' + ((data && data.error && data.error.message) || ''));
  return data || {};
}
const FB = 'https://firebase.googleapis.com/v1beta1/projects/' + PID, AC = 'https://firebaseappcheck.googleapis.com/v1/projects/' + PID;
const one = (list, key) => { const a = (list || []).find((x) => x[key] === APP); if (!a) throw new Error('Daybook is not in this Firebase project'); return a; };
const android = one((await call('GET', FB + '/androidApps')).apps, 'packageName');
const ios = one((await call('GET', FB + '/iosApps')).apps, 'bundleId');

async function show() {
  const get = async (url) => { try { return await call('GET', url); } catch (e) { return { error: e.message }; } };
  const shas = (await get(FB + '/androidApps/' + android.appId + '/sha')).certificates || [];
  const play = await get(AC + '/apps/' + android.appId + '/playIntegrityConfig'), apple = await get(AC + '/apps/' + ios.appId + '/appAttestConfig');
  console.log('Android fingerprints saved: ' + shas.filter((s) => s.certType === 'SHA_256').length);
  console.log('Android check: ' + (play.error || 'set up, ' + play.tokenTtl));
  console.log('iPhone check: ' + (apple.error || 'set up, ' + apple.tokenTtl));
  console.log('Apple team saved: ' + (ios.teamId ? 'yes' : 'NO'));
  for (const [name, id] of Object.entries(SERVICES)) { const s = await get(AC + '/services/' + id); console.log(name + ': ' + (s.error || s.enforcementMode || 'OFF')); }
}
const mode = async (value) => { for (const id of Object.values(SERVICES)) await call('PATCH', AC + '/services/' + id + '?updateMask=enforcementMode', { enforcementMode: value }); };

if (action === 'set-up') {
  if (print256 && print256.length !== 64) throw new Error('The fingerprint should be 64 letters and numbers');
  if (print256) {
    const have = (await call('GET', FB + '/androidApps/' + android.appId + '/sha')).certificates || [];
    if (!have.some((s) => s.shaHash === print256)) await call('POST', FB + '/androidApps/' + android.appId + '/sha', { shaHash: print256, certType: 'SHA_256' });
  }
  const team = (process.env.APPLE_TEAM_ID || '').trim();
  if (!ios.teamId && team) { await call('PATCH', FB + '/iosApps/' + ios.appId + '?updateMask=teamId', { teamId: team }); ios.teamId = team; }
  await call('PATCH', AC + '/apps/' + android.appId + '/playIntegrityConfig?updateMask=tokenTtl', { tokenTtl: TTL });
  await call('PATCH', AC + '/apps/' + ios.appId + '/appAttestConfig?updateMask=tokenTtl', { tokenTtl: TTL });
} else if (action === 'watch') await mode('UNENFORCED');
else if (action !== 'check') throw new Error('ACTION must be check, set-up or watch');
await show();
