// Firebase: sign-in, teacher groups, admin question uploads. Loaded only
// when FIREBASE_CONFIG is set, so the core app never waits on the network.
//
// Data model (rules in firestore.rules):
//   groups/{gid}                {name, teacherUid, teacherName, code, createdAt}
//   groups/{gid}/members/{uid}  {name, email, joinedAt}
//   groups/{gid}/attempts/{id}  {uid, name, qid, track, topic, level, type, correct, timeMs, tries, ts, day}
//   codes/{code}                {groupId, groupName, teacherUid}
//   questions/{id}              a question row, written by admins only
//   admins/{uid}                exists = admin (added by hand in the Firebase console)

import { FIREBASE_CONFIG } from './config.js';
import { load, save } from './store.js';

const V = '10.12.2';
let fb = null;

export const cloudEnabled = () => !!FIREBASE_CONFIG;

async function init() {
  if (fb) return fb;
  if (!FIREBASE_CONFIG) throw new Error('Cloud features are not set up. See docs/SETUP.md.');
  const [app, auth, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const a = app.initializeApp(FIREBASE_CONFIG);
  fb = { auth: auth.getAuth(a), db: fs.getFirestore(a), A: auth, F: fs };
  return fb;
}

export async function currentUser() {
  const { auth, A } = await init();
  await auth.authStateReady?.();
  return auth.currentUser;
}

export function onUser(cb) {
  if (!cloudEnabled()) { cb(null); return; }
  init().then(({ auth, A }) => A.onAuthStateChanged(auth, cb)).catch(() => cb(null));
}

export async function signIn() {
  const { auth, A } = await init();
  const res = await A.signInWithPopup(auth, new A.GoogleAuthProvider());
  return res.user;
}

export async function signOut() {
  const { auth, A } = await init();
  await A.signOut(auth);
}

function newCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => chars[b % chars.length]).join('');
}

export async function createGroup(name) {
  const { db, F } = await init();
  const user = await currentUser();
  if (!user) throw new Error('Sign in first.');
  const code = newCode();
  const ref = await F.addDoc(F.collection(db, 'groups'), {
    name, teacherUid: user.uid, teacherName: user.displayName || user.email, code, createdAt: Date.now(),
  });
  await F.setDoc(F.doc(db, 'codes', code), { groupId: ref.id, groupName: name, teacherUid: user.uid });
  return { id: ref.id, code };
}

export async function teacherGroups() {
  const { db, F } = await init();
  const user = await currentUser();
  if (!user) return [];
  const snap = await F.getDocs(F.query(F.collection(db, 'groups'), F.where('teacherUid', '==', user.uid)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

const JOINED = 'da.groups.v1';
export const joinedGroups = () => load(JOINED, []);

export async function joinGroup(code) {
  const { db, F } = await init();
  const user = await currentUser();
  if (!user) throw new Error('Sign in first.');
  const snap = await F.getDoc(F.doc(db, 'codes', code.trim().toUpperCase()));
  if (!snap.exists()) throw new Error('No group has that code.');
  const { groupId, groupName } = snap.data();
  await F.setDoc(F.doc(db, 'groups', groupId, 'members', user.uid), {
    name: user.displayName || user.email, email: user.email || '', joinedAt: Date.now(),
  });
  const groups = joinedGroups().filter(g => g.id !== groupId);
  groups.push({ id: groupId, name: groupName });
  save(JOINED, groups);
  return { id: groupId, name: groupName };
}

export async function leaveGroup(groupId) {
  const { db, F } = await init();
  const user = await currentUser();
  if (user) await F.deleteDoc(F.doc(db, 'groups', groupId, 'members', user.uid)).catch(() => {});
  save(JOINED, joinedGroups().filter(g => g.id !== groupId));
}

// Attempts made while offline wait in a queue and go up later.
const QUEUE = 'da.queue.v1';

export async function shareAttempt(attempt) {
  if (!cloudEnabled() || !joinedGroups().length) return;
  const q = load(QUEUE, []);
  q.push(attempt);
  save(QUEUE, q);
  await flushAttempts();
}

export async function flushAttempts() {
  if (!cloudEnabled()) return;
  const groups = joinedGroups();
  let q = load(QUEUE, []);
  if (!groups.length || !q.length) return;
  try {
    const { db, F } = await init();
    const user = await currentUser();
    if (!user) return;
    const batch = F.writeBatch(db);
    for (const a of q.slice(0, 400)) {
      for (const g of groups) {
        batch.set(F.doc(F.collection(db, 'groups', g.id, 'attempts')), { ...a, uid: user.uid, name: user.displayName || user.email });
      }
    }
    await batch.commit();
    save(QUEUE, q.slice(400));
  } catch { /* stays queued */ }
}

export async function groupData(groupId) {
  const { db, F } = await init();
  const [members, attempts] = await Promise.all([
    F.getDocs(F.collection(db, 'groups', groupId, 'members')),
    F.getDocs(F.query(F.collection(db, 'groups', groupId, 'attempts'), F.orderBy('ts', 'desc'), F.limit(10000))),
  ]);
  return {
    members: members.docs.map(d => ({ uid: d.id, ...d.data() })),
    attempts: attempts.docs.map(d => d.data()),
  };
}

export async function isAdmin() {
  if (!cloudEnabled()) return false;
  try {
    const { db, F } = await init();
    const user = await currentUser();
    if (!user) return false;
    return (await F.getDoc(F.doc(db, 'admins', user.uid))).exists();
  } catch { return false; }
}

export async function uploadQuestions(rows) {
  const { db, F } = await init();
  for (let i = 0; i < rows.length; i += 400) {
    const batch = F.writeBatch(db);
    for (const r of rows.slice(i, i + 400)) batch.set(F.doc(db, 'questions', String(r.id)), { ...r, updatedAt: Date.now() });
    await batch.commit();
  }
}

export async function fetchCloudQuestions() {
  const { db, F } = await init();
  const snap = await F.getDocs(F.collection(db, 'questions'));
  return snap.docs.map(d => d.data());
}
