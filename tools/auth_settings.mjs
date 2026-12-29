import { createSign, randomBytes, publicEncrypt, constants as cryptoConstants } from 'node:crypto';
import fs from 'node:fs';
import { loadServiceAccount, connect, fieldString } from './lib/firestore_rest.mjs';

const action = (process.env.ACTION || 'check').trim();
const sa = loadServiceAccount('FIREBASE_SERVICE_ACCOUNT');
const PID = sa.project_id;
const COMPANY = ['support@mymedicaldaybook.co.uk', 'info@mark1apps.co.uk', 'reporting@mymedicaldaybook.co.uk'];
const hidden = (s) => (s ? String(s).slice(0, 2) + '***' : '');
const when = (ms) => (ms ? new Date(Number(ms)).toISOString().slice(0, 10) : 'never');

const b64url = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function cloudToken() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const signer = createSign('RSA-SHA256'); signer.update(head + '.' + claims);
  const jwt = head + '.' + claims + '.' + signer.sign(sa.private_key, 'base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt });
  if (!r.ok) throw new Error('Could not get a token: ' + r.status);
  return (await r.json()).access_token;
}
const token = await cloudToken();
async function call(method, url, body) {
  const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-goog-user-project': PID }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data = null; try { data = JSON.parse(text); } catch (e) { data = null; }
  if (!r.ok) throw new Error(method + ' ' + url.split('?')[0].replace(/^https:\/\/[^/]+/, '') + ': ' + r.status + ' ' + ((data && data.error && data.error.message) || text.slice(0, 200)));
  return data || {};
}
const CONFIG = 'https://identitytoolkit.googleapis.com/admin/v2/projects/' + PID + '/config';

async function showConfig() {
  const c = await call('GET', CONFIG);
  const privacy = !!(c.emailPrivacyConfig && c.emailPrivacyConfig.enableImprovedEmailPrivacy);
  console.log('Email enumeration protection: ' + (privacy ? 'on' : 'OFF'));
  const t = c.notification && c.notification.sendEmail && c.notification.sendEmail.resetPasswordTemplate;
  console.log('Google reset email: sender "' + ((t && t.senderDisplayName) || '(default)') + '", subject "' + ((t && t.subject) || '(default, names the project)') + '", customised: ' + !!(t && t.customized));
  const rule = c.passwordPolicyConfig || {}, set = ((rule.passwordPolicyVersions || [])[0] || {}).customStrengthOptions || {};
  console.log('Password rule on the server: ' + (rule.passwordPolicyEnforcementState === 'ENFORCE' ? 'on, at least ' + (set.minPasswordLength || 6) + ' characters' : 'OFF'));
  const signIn = c.signIn || {};
  console.log('Email and password sign-in: ' + (signIn.email && signIn.email.enabled ? 'on' : 'off'));
  return c;
}
async function lookup(email) {
  const d = await call('POST', 'https://identitytoolkit.googleapis.com/v1/projects/' + PID + '/accounts:lookup', { email: [email] });
  return (d.users && d.users[0]) || null;
}
async function showAddresses() {
  const fs = await connect(sa);
  for (const email of COMPANY) {
    const u = await lookup(email);
    if (!u) { console.log(email + ': no sign-in'); continue; }
    const ptr = await fs.get('users/' + u.localId);
    const hid = ptr ? fieldString(ptr, 'household') : '';
    let circle = 'no care circle';
    if (hid) {
      const m = await fs.get('households/' + hid + '/members/' + u.localId);
      const entries = await fs.list('households/' + hid + '/entries', { namesOnly: true, pageSize: 300 });
      const members = await fs.list('households/' + hid + '/members', { namesOnly: true });
      circle = 'care circle ' + hidden(hid) + ' (' + (m ? 'member, ' + fieldString(m, 'role') : 'pointer only, not a member') + '; ' + members.length + ' members, ' + entries.length + ' entries)';
    }
    const providers = (u.providerUserInfo || []).map((p) => p.providerId).join(', ') || 'none';
    console.log(email + ': sign-in ' + hidden(u.localId) + ', made ' + when(u.createdAt) + ', last signed in ' + when(u.lastLoginAt) + ', email confirmed ' + !!u.emailVerified + ', switched off ' + !!u.disabled + ', by ' + providers + ', ' + circle);
  }
}
async function setDisabled(email, disabled) {
  const u = await lookup(email);
  if (!u) { console.log(email + ': no sign-in, nothing to do'); return; }
  await call('POST', 'https://identitytoolkit.googleapis.com/v1/projects/' + PID + '/accounts:update', { localId: u.localId, disableUser: disabled });
  console.log(email + ': sign-in ' + hidden(u.localId) + ' is now ' + (disabled ? 'switched off (kept; run enable-support to switch it on)' : 'switched on'));
}

const RESET_BODY = '<p>Hello,</p><p>Someone asked to reset the Daybook password for %EMAIL%. To choose a new one, open this link:</p>' +
  '<p><a href="%LINK%">Choose a new password</a></p><p>If it was not you, ignore this email: your password stays as it is.</p>' +
  '<p>Daybook<br>support@mymedicaldaybook.co.uk</p>';

if (action === 'check') {
  await showConfig(); await showAddresses();
} else if (action === 'tidy') {
  await call('PATCH', CONFIG + '?updateMask=emailPrivacyConfig.enableImprovedEmailPrivacy', { emailPrivacyConfig: { enableImprovedEmailPrivacy: true } });
  console.log('Turned email enumeration protection on');
  try {
    await call('PATCH', CONFIG + '?updateMask=notification.sendEmail.resetPasswordTemplate', { notification: { sendEmail: { resetPasswordTemplate: {
      senderDisplayName: 'Daybook', subject: 'Reset your Daybook password', body: RESET_BODY, bodyFormat: 'HTML', replyTo: 'support@mymedicaldaybook.co.uk' } } } });
    console.log('Google reset email now says Daybook');
  } catch (e) { console.log('Could not change Google reset email: ' + e.message); }
  await showConfig();
} else if (action === 'password-rule') {
  await call('PATCH', CONFIG + '?updateMask=passwordPolicyConfig', { passwordPolicyConfig: { passwordPolicyEnforcementState: 'ENFORCE', forceUpgradeOnSignin: false, passwordPolicyVersions: [{ customStrengthOptions: { minPasswordLength: 10 } }] } });
  await showConfig();
} else if (action === 'disable-support' || action === 'enable-support') {
  await setDisabled('support@mymedicaldaybook.co.uk', action === 'disable-support');
  await showAddresses();
} else if (action === 'set-support-password' || action === 'new-support-password') {
  const fresh = action === 'new-support-password';
  const pub = fresh ? Buffer.from(process.env.PUBLIC_KEY || '', 'base64').toString('utf8') : '';
  if (fresh && !/BEGIN PUBLIC KEY/.test(pub)) { console.error('PUBLIC_KEY is missing. Nothing changed.'); process.exit(1); }
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const pw = fresh ? [...randomBytes(16)].map((b) => ABC[b % ABC.length]).join('').replace(/(.{4})(?!$)/g, '$1-') : (process.env.STORE_TEST_PASSWORD || '');
  if (pw.length < 8) { console.error('The STORE_TEST_PASSWORD secret is missing or shorter than 8 characters. Nothing changed.'); process.exit(1); }
  const email = 'support@mymedicaldaybook.co.uk';
  const u = await lookup(email);
  if (!u) { console.error(email + ': no sign-in found. Nothing changed.'); process.exit(1); }
  await call('POST', 'https://identitytoolkit.googleapis.com/v1/projects/' + PID + '/accounts:update', { localId: u.localId, password: pw });
  console.log(email + ': password ' + (fresh ? 'made new' : 'set from the STORE_TEST_PASSWORD secret') + (u.disabled ? ' (the sign-in is switched off: run enable-support)' : ''));
  const key = (fs.readFileSync(new URL('../config.js', import.meta.url), 'utf8').match(/apiKey:\s*"([^"]+)"/) || [])[1];
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + key, { method: 'POST', headers: { 'content-type': 'application/json', referer: 'https://app.mymedicaldaybook.co.uk/' }, body: JSON.stringify({ email, password: pw, returnSecureToken: false }) });
  console.log('Signing in with it: ' + (r.ok ? 'worked' : 'did not work (' + r.status + ')'));
  if (fresh) console.log('Locked password: ' + publicEncrypt({ key: pub, padding: cryptoConstants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, Buffer.from(pw)).toString('base64'));
  if (!r.ok) process.exitCode = 1;
} else if (action === 'active') {
  const users = []; let next = '';
  do {
    const d = await call('GET', 'https://identitytoolkit.googleapis.com/v1/projects/' + PID + '/accounts:batchGet?maxResults=500' + (next ? '&nextPageToken=' + encodeURIComponent(next) : ''));
    users.push(...(d.users || [])); next = d.nextPageToken || '';
  } while (next);
  const people = users.filter((u) => !COMPANY.includes(String(u.email || '').toLowerCase()) && !u.disabled);
  const now = Date.now(), DAY = 86400000;
  const opened = (u) => Math.max(Date.parse(u.lastRefreshAt || '') || 0, Number(u.lastLoginAt) || 0);
  const within = (days, get) => people.filter((u) => now - get(u) < days * DAY).length;
  console.log('Sign-ins (company addresses left out): ' + people.length);
  console.log('Opened Daybook in the last day: ' + within(1, opened) + ', 7 days: ' + within(7, opened) + ', 30 days: ' + within(30, opened));
  console.log('Signed in with a password in the last 7 days: ' + within(7, (u) => Number(u.lastLoginAt) || 0));
  console.log('Made in the last 7 days: ' + within(7, (u) => Number(u.createdAt) || 0));
  console.log('Never opened again after the day they signed up: ' + people.filter((u) => opened(u) - (Number(u.createdAt) || 0) < DAY).length);
} else {
  console.error('ACTION must be check, tidy, password-rule, disable-support, enable-support or active'); process.exit(1);
}
