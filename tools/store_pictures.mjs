/* The store pictures (v506, Mark: "can you do step 3 automatically"): puts the six iPhone screenshots, the six Android
   screenshots and the feature graphic from docs/store/ into the App Store page and the Google Play listing, replacing what
   is there. Made from the in-memory demo (Sam, made up), so no health data. Apple: the iOS version waiting to be submitted
   (made as 1.0 if there is none), its English (U.K.) page, the 6.9-inch iPhone set. Google: the default-language listing,
   phone screenshots and the feature graphic, kept as a change for the next send for review (nothing goes live by itself).
   WHAT=words (v507 Google, v508 Apple) does the listing words instead: Google's the name, short and full
   descriptions and the contact email and website from docs/store/google-listing.json, Apple's from apple-listing.json (see appleWords). WHAT=all does both.
   Prints counts and states only. Env: STORE (both, apple or google), CHECK=1 to read only; ASC_KEY_PATH, ASC_KEY_ID,
   ASC_ISSUER_ID for Apple; PLAY_SERVICE_ACCOUNT_JSON for Google. */
import crypto, { createSign } from 'node:crypto';
import fs from 'node:fs';

const PKG = 'uk.co.mark1apps.daybook';
const DIR = new URL('../docs/store/', import.meta.url);
const STORE = (process.env.STORE || 'both').toLowerCase();
const CHECK = process.env.CHECK === '1';
const WHAT = (process.env.WHAT || 'pictures').toLowerCase();
const PICS = WHAT === 'pictures' || WHAT === 'all';
const WORDS = WHAT === 'words' || WHAT === 'all';
const AGE = WHAT === 'age';
const pics = (prefix) => [1, 2, 3, 4, 5, 6].map((n) => ({ name: `${prefix}-${n}.png`, bytes: fs.readFileSync(new URL(`${prefix}-${n}.png`, DIR)) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;

/* ---------- Apple ---------- */
async function apple() {
  const API = 'https://api.appstoreconnect.apple.com/v1';
  const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const token = () => {
    const now = Math.floor(Date.now() / 1000);
    const head = b64url(JSON.stringify({ alg: 'ES256', kid: process.env.ASC_KEY_ID, typ: 'JWT' }));
    const body = b64url(JSON.stringify({ iss: process.env.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
    const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: fs.readFileSync(process.env.ASC_KEY_PATH, 'utf8'), dsaEncoding: 'ieee-p1363' });
    return head + '.' + body + '.' + b64url(sig);
  };
  const asc = async (method, path, body) => {
    const res = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text(); let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
    if (!res.ok) throw new Error(`${method} ${path.split('?')[0].replace(/\/[0-9a-f-]{8,}/gi, '/{id}')}: ${res.status} ${((json && json.errors) || []).map((e) => e.code + (e.detail ? ' (' + String(e.detail).slice(0, 160) + ')' : '')).join(', ')}`);
    return json;
  };
  const app = (await asc('GET', `/apps?filter[bundleId]=${PKG}&limit=1`)).data[0];
  if (!app) throw new Error('Apple: app not found');
  let ver = (await asc('GET', `/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20`)).data
    .find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState || v.attributes.appVersionState));
  if (!ver) {
    if (CHECK) { console.log('Apple: no version waiting to be submitted (one would be made as 1.0)'); return; }
    ver = (await asc('POST', '/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: '1.0' }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
    console.log('Apple: made version 1.0');
  }
  console.log(`Apple: version ${ver.attributes.versionString}, ${ver.attributes.appStoreState || ver.attributes.appVersionState}`);
  const locs = (await asc('GET', `/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`)).data;
  const loc = locs.find((l) => /^en-GB$/i.test(l.attributes.locale)) || locs[0];
  if (!loc) throw new Error('Apple: the version has no language page');
  console.log(`Apple: language page ${loc.attributes.locale} (${locs.length} in all)`);
  if (AGE) { await appleAge(asc, app); return; }
  if (WORDS) await appleWords(asc, app, ver, loc);
  if (!PICS) return;
  const sets = (await asc('GET', `/appStoreVersionLocalizations/${loc.id}/appScreenshotSets?limit=50`)).data;
  let set = sets.find((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_67');
  const old = set ? (await asc('GET', `/appScreenshotSets/${set.id}/appScreenshots?limit=50`)).data : [];
  console.log(`Apple: 6.9-inch set ${set ? 'there, ' + old.length + ' pictures' : 'not made yet'}; other sets: ${sets.length - (set ? 1 : 0)}`);
  if (CHECK) return;
  if (!set) set = (await asc('POST', '/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data;
  for (const o of old) await asc('DELETE', `/appScreenshots/${o.id}`);
  const ids = [];
  for (const p of pics('iphone')) {
    const shot = (await asc('POST', '/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName: p.name, fileSize: p.bytes.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } })).data;
    for (const op of shot.attributes.uploadOperations || []) {
      const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
      const r = await fetch(op.url, { method: op.method, headers, body: p.bytes.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(`Apple: upload of ${p.name} refused, ${r.status}`);
    }
    await asc('PATCH', `/appScreenshots/${shot.id}`, { data: { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(p.bytes).digest('hex') } } });
    ids.push(shot.id);
  }
  /* Apple checks each picture; wait for every one to say COMPLETE */
  for (let i = 0; i < 30; i++) {
    const states = [];
    for (const id of ids) states.push((await asc('GET', `/appScreenshots/${id}`)).data.attributes.assetDeliveryState.state);
    const bad = states.filter((s) => s === 'FAILED').length;
    if (bad) throw new Error(`Apple: ${bad} of ${ids.length} pictures were refused by Apple's check`);
    if (states.every((s) => s === 'COMPLETE')) { console.log(`Apple: ${ids.length} iPhone pictures in place (${old.length} old ones removed)`); return; }
    await sleep(5000);
  }
  console.log(`Apple: ${ids.length} pictures uploaded, Apple still checking them; look again in App Store Connect in a few minutes`);
}

/* Apple's age rating (v513, Mark: "you set the age rating", after App Store Connect's form kept saying "An error has
   occurred"). The answers from the store guide: every content question None, Medical or treatment information Frequent,
   every yes-or-no question No except Health or wellness topics Yes. Only attributes Apple's declaration actually has are
   sent; any it has that is not listed here is named in the log and left alone. */
const AGE_LEVEL = { alcoholTobaccoOrDrugUseOrReferences: 'NONE', contests: 'NONE', gamblingSimulated: 'NONE', gunsOrOtherWeapons: 'NONE',
  horrorOrFearThemes: 'NONE', matureOrSuggestiveThemes: 'NONE', medicalOrTreatmentInformation: 'FREQUENT_OR_INTENSE', profanityOrCrudeHumor: 'NONE',
  sexualContentGraphicAndNudity: 'NONE', sexualContentOrNudity: 'NONE', violenceCartoonOrFantasy: 'NONE', violenceRealistic: 'NONE',
  violenceRealisticProlongedGraphicOrSadistic: 'NONE' };
const AGE_YESNO = { advertising: false, ageAssurance: false, gambling: false, healthOrWellnessTopics: true, lootBox: false, messagingAndChat: false,
  parentalControls: false, unrestrictedWebAccess: false, userGeneratedContent: false, socialMedia: false };
/* Added by Apple later in 2026; their type is not documented here, so each is tried on its own, yes-or-no first */
const AGE_EXTRA = { sharedLocation: [false, 'NONE'], socialMediaAgeRestricted: [false, 'NONE'], datingAndRelationships: [false, 'NONE'] };
const AGE_LEAVE = ['gracRatingClassificationNumber', 'gamblingAndContests', 'seventeenPlus', 'kidsAgeBand', 'koreaAgeRatingOverride', 'ageRatingOverride', 'ageRatingOverrideV2', 'ageSuitabilityUri', 'developerAgeRatingInfoUrl'];
async function appleAge(asc, app) {
  const infos = (await asc('GET', `/apps/${app.id}/appInfos?limit=10`)).data;
  const info = infos.find((i) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'WAITING_FOR_REVIEW'].includes(i.attributes.appStoreState || i.attributes.state)) || infos[0];
  const dec = (await asc('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data;
  const have = dec.attributes || {};
  const want = {};
  for (const [k, v] of Object.entries({ ...AGE_LEVEL, ...AGE_YESNO })) if (k in have) want[k] = v;
  const unknown = Object.keys(have).filter((k) => !(k in AGE_LEVEL) && !(k in AGE_YESNO) && !(k in AGE_EXTRA) && !AGE_LEAVE.includes(k));
  const differ = Object.keys(want).filter((k) => have[k] !== want[k]);
  console.log(`Apple age rating: ${Object.keys(want).length} answers to set, ${differ.length} different now${unknown.length ? '; not known here, left alone: ' + unknown.join(', ') : ''}`);
  console.log('Apple age rating now: ' + Object.keys(have).map((k) => k + '=' + have[k]).join(', '));
  if (CHECK) return;
  await asc('PATCH', `/ageRatingDeclarations/${dec.id}`, { data: { type: 'ageRatingDeclarations', id: dec.id, attributes: want } });
  const extra = [];
  for (const [k, tries] of Object.entries(AGE_EXTRA)) {
    if (!(k in have)) continue;
    let ok = false;
    for (const v of tries) {
      try { await asc('PATCH', `/ageRatingDeclarations/${dec.id}`, { data: { type: 'ageRatingDeclarations', id: dec.id, attributes: { [k]: v } } }); ok = true; break; } catch (e) { /* try the next form */ }
    }
    extra.push(k + (ok ? ' set' : ' refused'));
    if (!ok) failed = true;
  }
  if (extra.length) console.log('Apple age rating, newer questions: ' + extra.join(', '));
  const after = (await asc('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes;
  console.log('Apple age rating after: ' + Object.keys(after).map((k) => k + '=' + after[k]).join(', '));
  const still = Object.keys(want).filter((k) => after[k] !== want[k]);
  console.log(still.length ? 'Apple age rating: saved, but these did not take: ' + still.join(', ') : `Apple age rating: all ${Object.keys(want).length} answers saved`);
  if (still.length) failed = true;
}

/* Apple's words (v508, Mark: "Yes do Apple's words too"), from docs/store/apple-listing.json: the name, subtitle and privacy
   link (App Information), the category and content rights, the version page's promotional text, description, keywords,
   support and marketing links, copyright and automatic release, and App Review's sign-in name, contact name and notes.
   The sign-in password, contact phone and email and the age rating stay with Mark. */
async function appleWords(asc, app, ver, loc) {
  const want = JSON.parse(fs.readFileSync(new URL('apple-listing.json', DIR), 'utf8'));
  const diff = (have, keys) => keys.map((k) => k + ' ' + ((have[k] ?? '') === want[k] ? 'same' : 'different')).join(', ');
  const infos = (await asc('GET', `/apps/${app.id}/appInfos?limit=10`)).data;
  const info = infos.find((i) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'WAITING_FOR_REVIEW'].includes(i.attributes.appStoreState || i.attributes.state)) || infos[0];
  const ilocs = (await asc('GET', `/appInfos/${info.id}/appInfoLocalizations?limit=50`)).data;
  const iloc = ilocs.find((l) => /^en-GB$/i.test(l.attributes.locale)) || ilocs[0];
  const cat = await asc('GET', `/appInfos/${info.id}/relationships/primaryCategory`).catch(() => ({ data: null }));
  const rd = await asc('GET', `/appStoreVersions/${ver.id}/appStoreReviewDetail`).catch(() => ({ data: null }));
  const rda = (rd.data && rd.data.attributes) || {};
  console.log('Apple words now: ' + diff(iloc.attributes, ['name', 'subtitle', 'privacyPolicyUrl']) + '; category ' + ((cat.data && cat.data.id) === want.primaryCategory ? 'same' : 'different') + ', content rights ' + (app.attributes.contentRightsDeclaration === want.contentRights ? 'same' : 'different'));
  console.log('Apple words now: ' + diff(loc.attributes, ['promotionalText', 'description', 'keywords', 'supportUrl', 'marketingUrl']) + '; ' + diff(ver.attributes, ['copyright', 'releaseType']));
  console.log('Apple review now: ' + (rd.data ? Object.keys(want.review).map((k) => k + ' ' + ((rda[k] ?? '') === want.review[k] ? 'same' : 'different')).join(', ') : 'not filled in yet'));
  if (CHECK) return;
  const done = [];
  const tryStep = async (label, fn) => { try { await fn(); done.push(label); } catch (e) { failed = true; console.error('Apple ' + label + ': ' + e.message); } };
  await tryStep('name, subtitle and privacy link', () => asc('PATCH', `/appInfoLocalizations/${iloc.id}`, { data: { type: 'appInfoLocalizations', id: iloc.id, attributes: { name: want.name, subtitle: want.subtitle, privacyPolicyUrl: want.privacyPolicyUrl } } }));
  await tryStep('category', () => asc('PATCH', `/appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: { primaryCategory: { data: { type: 'appCategories', id: want.primaryCategory } } } } }));
  await tryStep('content rights', () => asc('PATCH', `/apps/${app.id}`, { data: { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: want.contentRights } } }));
  await tryStep('version page words', () => asc('PATCH', `/appStoreVersionLocalizations/${loc.id}`, { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { promotionalText: want.promotionalText, description: want.description, keywords: want.keywords, supportUrl: want.supportUrl, marketingUrl: want.marketingUrl } } }));
  await tryStep('copyright and release', () => asc('PATCH', `/appStoreVersions/${ver.id}`, { data: { type: 'appStoreVersions', id: ver.id, attributes: { copyright: want.copyright, releaseType: want.releaseType } } }));
  /* Apple will not make the App Review box without a contact phone and email, which stay out of this public repository:
     Mark fills it in once (with the password), and from then on the notes and names are kept up to date here */
  if (rd.data) await tryStep('App Review details', () => asc('PATCH', `/appStoreReviewDetails/${rd.data.id}`, { data: { type: 'appStoreReviewDetails', id: rd.data.id, attributes: want.review } }));
  else console.log('Apple: App Review box left for Mark (Apple needs his phone and email before it will make it)');
  console.log('Apple: saved ' + done.length + ' of ' + (rd.data ? 6 : 5) + ': ' + done.join('; '));
}

/* ---------- Google ---------- */
async function google() {
  const sa = JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON || '{}');
  if (!sa.client_email || !sa.private_key) throw new Error('Google: PLAY_SERVICE_ACCOUNT_JSON is missing');
  const b64 = (s) => Buffer.from(s).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 1800 }));
  const signer = createSign('RSA-SHA256'); signer.update(head + '.' + claims);
  const jwt = head + '.' + claims + '.' + signer.sign(sa.private_key).toString('base64url');
  const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt })).json();
  if (!tok.access_token) throw new Error('Google: no token, ' + (tok.error || 'unknown'));
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
  const up = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PKG}`;
  const call = async (method, url, body, type) => {
    const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + tok.access_token, 'content-type': type || 'application/json' }, body });
    const t = await r.text();
    if (!r.ok) { let msg = t.slice(0, 300); try { msg = JSON.parse(t).error.message.slice(0, 300); } catch (e) { /* not JSON */ } const err = new Error(`${method} ${url.split('?')[0].replace(/^.*\/applications\/[^/]+/, '').replace(/edits\/[^/:]+/, 'edits/{id}')}: ${r.status} ${msg}`); err.status = r.status; err.msg = msg; throw err; }
    return t ? JSON.parse(t) : {};
  };
  const edit = await call('POST', base + '/edits');
  let committed = false;
  try {
    const details = await call('GET', `${base}/edits/${edit.id}/details`);
    const lang = details.defaultLanguage || 'en-GB';
    if (WORDS) {
      const want = JSON.parse(fs.readFileSync(new URL('google-listing.json', DIR), 'utf8'));
      let have = {}; try { have = await call('GET', `${base}/edits/${edit.id}/listings/${lang}`); } catch (e) { if (e.status !== 404) throw e; }
      const same = (k) => (have[k] || '') === want[k] ? 'same' : 'different';
      console.log(`Google words now: name ${same('title')}, short description ${same('shortDescription')}, full description ${same('fullDescription')} (${(have.fullDescription || '').length} to ${want.fullDescription.length} characters); email ${(details.contactEmail || '') === want.contactEmail ? 'same' : 'different'}, website ${(details.contactWebsite || '') === want.contactWebsite ? 'same' : 'different'}`);
      if (!CHECK) {
        await call('PATCH', `${base}/edits/${edit.id}/listings/${lang}`, JSON.stringify({ language: lang, title: want.title, shortDescription: want.shortDescription, fullDescription: want.fullDescription }));
        await call('PATCH', `${base}/edits/${edit.id}/details`, JSON.stringify({ contactEmail: want.contactEmail, contactWebsite: want.contactWebsite }));
      }
    }
    if (PICS) {
      const shots = await call('GET', `${base}/edits/${edit.id}/listings/${lang}/phoneScreenshots`);
      const fg = await call('GET', `${base}/edits/${edit.id}/listings/${lang}/featureGraphic`);
      console.log(`Google: listing ${lang}, ${(shots.images || []).length} phone screenshots and ${(fg.images || []).length} feature graphic there now`);
      if (!CHECK) {
        await call('DELETE', `${base}/edits/${edit.id}/listings/${lang}/phoneScreenshots`);
        for (const p of pics('android')) await call('POST', `${up}/edits/${edit.id}/listings/${lang}/phoneScreenshots?uploadType=media`, p.bytes, 'image/png');
        await call('DELETE', `${base}/edits/${edit.id}/listings/${lang}/featureGraphic`);
        await call('POST', `${up}/edits/${edit.id}/listings/${lang}/featureGraphic?uploadType=media`, fs.readFileSync(new URL('feature-graphic.png', DIR)), 'image/png');
      }
    }
    if (CHECK) return;
    const done = [PICS ? '6 phone screenshots and the feature graphic' : '', WORDS ? 'the listing words' : ''].filter(Boolean).join(' and ');
    /* Kept for the next send for review (part 9 of the store guide); if Play will not hold it back, commit plainly */
    try {
      await call('POST', `${base}/edits/${edit.id}:commit?changesNotSentForReview=true`);
      console.log('Google: ' + done + ' saved; they go to review with the next Send for review');
    } catch (e) {
      if (!/changesNotSentForReview/i.test(e.msg || '')) throw e;
      await call('POST', `${base}/edits/${edit.id}:commit`);
      console.log('Google: ' + done + ' saved and sent for review with the listing');
    }
    committed = true;
  } finally {
    if (!committed) await call('DELETE', `${base}/edits/${edit.id}`).catch(() => {});
  }
}

for (const [name, fn] of [['apple', apple], ['google', google]]) {
  if (STORE !== 'both' && STORE !== name) continue;
  try { await fn(); } catch (e) { failed = true; console.error(String(e.message || e)); }
}
if (CHECK) console.log('Check only: nothing was changed');
process.exit(failed ? 1 : 0);
