import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'daybook-demo-rules-test',
    firestore: { rules: readFileSync(new URL('../../firestore.demo.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
  });
});
after(async () => { await env.cleanup(); });
const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const write = (uid, path, data) => setDoc(doc(as(uid), path), data);

test('a demo guest uses the demo circle and nothing else', async () => {
  for (const [path, data] of [['entries/e1', { type: 'note', note: 'Hi' }], ['medicines/m1', { name: 'Paracetamol' }], ['documents/d1', { title: 'Letter' }], ['documents/d1/pages/1', { data: 'abc' }], ['recordings/r1/parts/0', { data: 'abc' }], ['profile/main', { calls: [] }], ['days/2026-12-01', { chemo: true }], ['drafts/morning:2026-12-01', { answers: '{}' }]]) await assertSucceeds(write('g', 'households/demo/' + path, data));
  await assertSucceeds(getDocs(collection(as('g'), 'households/demo/entries')));
  await assertSucceeds(deleteDoc(doc(as('g'), 'households/demo/entries/e1')));
  for (const [path, data] of [['households/demo', { owner: 'g' }], ['households/other', { name: 'x' }], ['households/demo/members/g', { role: 'family' }], ['households/demo/bridge/x', { a: 1 }], ['households/demo/junk/x', { a: 1 }], ['households/demo/pushSubs/x', { token: 'a' }], ['users/g', { household: 'demo' }], ['junk/x', { a: 1 }], ['households/demo/documents/d1/pages/zz', { data: 'a' }], ['households/demo/documents/d1/pages/2', { data: 7 }], ['households/demo/entries/wide', Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, 1]))]]) await assertFails(write('g', path, data));
  await assertFails(getDoc(doc(as(null), 'households/demo/entries/e1')));
  await assertFails(write(null, 'households/demo/entries/e2', { type: 'note' }));
});
