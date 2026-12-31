import { initializeApp } from './vendor/firebase-10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from './vendor/firebase-10.12.2/firebase-auth.js';
import { startWebAppCheck } from './human.js?v=627';

const $ = (id) => document.getElementById(id);
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}
const app = initializeApp(window.CARE_LOG_CONFIG.firebase);
await startWebAppCheck(app);
const auth = getAuth(app);
const BRIDGE = window.DAYBOOK_BRIDGE.url.replace(/\/$/, '');
const msg = (t) => { $('u-msg').textContent = t || ''; };

async function call(path, payload) {
  const tok = await auth.currentUser.getIdToken(true);
  const r = await fetch(BRIDGE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(payload || {}) });
  let d = null; try { d = await r.json(); } catch (e) { d = null; }
  if (!r.ok || !d) { const e = new Error((d && d.message) || 'Daybook could not do that just now.'); e.data = d; throw e; }
  return d;
}

const [NUMBER, KEY] = (location.hash.slice(1).split('.').concat('')).slice(0, 2);
const ask = (what, extra) => call('/authority-check', { what, n: NUMBER, k: KEY, ...(extra || {}) });
const say = (title, words) => $('u-body').replaceChildren(h('div', { class: 'consent-box' }, h('h2', { class: 'consent-h', text: title }), h('p', { text: words })));
const button = (text, kind, onClick) => { const b = h('button', { class: 'btn btn-' + kind + ' btn-block', type: 'button', text }); b.addEventListener('click', onClick); return b; };
const WHY = {
  lpa: [['code', 'The code has run out'], ['invalid', 'GOV.UK does not know it, or says it is not valid'], ['names', 'The names do not match'], ['scope', 'It does not cover health and welfare']],
  copy: [['copy', 'No copy came, or it cannot be read'], ['invalid', 'It is not valid'], ['names', 'The names do not match'], ['scope', 'It does not cover health and welfare']],
  parent: [['parent', 'I need to ask them something']]
};
function draw(d) {
  const sent = d.sentAt ? new Date(d.sentAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
  const byCopy = d.type !== 'parent' && d.copy;
  const line = (label, value) => (value ? [h('span', { text: label + ': ' }), h('b', { text: String(value) }), h('br')] : []);
  const lines = d.type === 'parent' ? ['I am satisfied with what they have told us', 'The child is under 18']
    : byCopy ? ['The copy came from the email address above', 'It is valid', 'It is for health and welfare', 'The patient\u2019s name matches', 'The carer is named as ' + (d.type === 'deputy' ? 'the deputy' : 'an attorney')]
    : ['It is valid', 'It is for health and welfare', 'The patient\u2019s name matches', 'The carer is named as an attorney'];
  const note = h('p', { class: 'hint', role: 'status', 'aria-live': 'polite' });
  const finish = async (what, extra) => {
    for (const b of $('u-body').querySelectorAll('button')) b.disabled = true;
    try {
      const r = await ask(what, extra);
      const mail = r.told ? ' They have been emailed.' : ' The email to them did not send, so please email ' + d.email + ' yourself.';
      say(what === 'approve' ? 'Approved' : 'Not confirmed', (what === 'approve' ? 'Circle ' + d.number + ' can now record.' : 'Circle ' + d.number + ' stays locked until they send it again.') + mail + (byCopy ? ' Now delete the copy they emailed, and empty the bin.' : ''));
    } catch (e) { note.textContent = e.message; for (const b of $('u-body').querySelectorAll('button')) b.disabled = false; sync(); }
  };
  const ticks = lines.map((text, i) => { const t = h('input', { type: 'checkbox', id: 'tick-' + i }); t.addEventListener('change', () => sync()); return { t, row: h('label', { class: 'check consent-check', for: 'tick-' + i }, t, h('span', { text })) }; });
  const yes = button('Approve', 'primary', () => finish('approve', { confirmed: true }));
  const sync = () => { yes.disabled = !ticks.every((x) => x.t.checked); };
  const why = h('div', { hidden: '' }, h('h3', { class: 'fieldlabel', text: 'Why not? They will be told this.' }), ...WHY[d.type === 'parent' ? 'parent' : byCopy ? 'copy' : 'lpa'].map(([key, text]) => button(text, 'secondary', () => finish('refuse', { reason: key }))));
  const no = button('I can\u2019t confirm this', 'secondary', () => { why.hidden = false; no.hidden = true; });
  sync();
  $('u-body').replaceChildren(h('div', { class: 'consent-box' },
    h('h2', { class: 'consent-h', text: 'Check a carer\u2019s authority' }),
    h('p', {}, h('b', { text: 'Circle ' + d.number }), sent ? ', sent ' + sent : ''),
    h('p', {}, d.typeWords, h('br'), ...line('Patient', d.patientName || d.forName), ...line('Called in Daybook', d.patientName ? d.forName : ''), ...line('Carer', d.carerName), ...line('Carer\u2019s email', d.email), ...line('Year born', d.born), ...line('Code', d.code)),
    d.type === 'lpa' && !d.copy ? h('a', { class: 'btn btn-secondary btn-block', href: 'https://www.gov.uk/view-lasting-power-of-attorney', target: '_blank', rel: 'noopener noreferrer', text: 'Open the GOV.UK checker' }) : null,
    byCopy ? h('p', { text: 'Look in the support mailbox for an email with Circle ' + d.number + ' in the subject.' }) : null,
    h('h3', { class: 'fieldlabel', text: byCopy ? 'Does the copy show all of this?' : d.type === 'parent' ? 'Before you approve' : 'Does GOV.UK show all of this?' }),
    ...ticks.map((x) => x.row)), yes, no, why, note);
}
async function load(user) {
  $('u-signin').hidden = true; $('u-out').hidden = false; $('u-verify').hidden = true;
  $('u-who').textContent = 'Signed in as ' + user.email + '.';
  if (!NUMBER || !KEY) { say('Nothing to check', 'Open this from the link in the email about the carer.'); return; }
  $('u-body').replaceChildren(h('p', { class: 'hint', text: 'Fetching' }));
  try { draw(await ask('see')); }
  catch (e) { say('This cannot be opened', e.message); $('u-verify').hidden = !(e.data && e.data.unverified); }
}
addEventListener('hashchange', () => location.reload());
onAuthStateChanged(auth, (user) => {
  if (user) { load(user); return; }
  $('u-out').hidden = true; $('u-signin').hidden = false;
});
$('u-signin').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const email = $('u-email').value.trim(), pw = $('u-password').value;
  if (!email || !pw) { msg('Put in your email and password.'); return; }
  msg('Signing in');
  try { await signInWithEmailAndPassword(auth, email, pw); msg(''); }
  catch (e) { msg('That email and password did not match a Daybook sign-in.'); }
});
$('u-forgot').addEventListener('click', async () => {
  const email = $('u-email').value.trim();
  if (!email) { msg('Put in your email first.'); return; }
  let sent = false;
  try { const r = await fetch(BRIDGE + '/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); sent = r.ok || r.status === 400; } catch (e) { sent = false; }
  if (!sent) { try { await sendPasswordResetEmail(auth, email); } catch (e) {  } }
  msg('If there is a sign-in for that email, a link to reset the password is on its way.');
});
$('u-verify').addEventListener('click', async () => {
  try { await call('/verify-email', {}); $('u-body').replaceChildren(h('p', { class: 'hint', text: 'A link is on its way to ' + auth.currentUser.email + '. Open it, then come back and reload this page.' })); $('u-verify').hidden = true; }
  catch (e) { $('u-body').replaceChildren(h('p', { class: 'hint', text: e.message })); }
});
$('u-signout').addEventListener('click', () => signOut(auth));
