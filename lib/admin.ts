import "server-only";
import { getApps, initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getDatabase } from "firebase-admin/database";
import { cookies } from "next/headers";
import { firebaseConfig } from "./firebase-config";
import { adminEmail } from "./access";
export const cookieName = "p4_session";
export const ttl = 8 * 3600;
function admin() {
  const { projectId, databaseURL } = firebaseConfig;
  return (
    getApps()[0] ??
    initializeApp({ credential: applicationDefault(), projectId, databaseURL })
  );
}
export async function authorized(user: Parameters<typeof adminEmail>[0]) {
  const email = adminEmail(user);
  if (!email) return null;
  const doc = await getFirestore(admin())
    .collection("dashboardAdmins")
    .doc(email)
    .get();
  return doc.get("enabled") === true ? email : null;
}
export async function issue(token: string) {
  const auth = getAuth(admin());
  const user = await auth.verifyIdToken(token, true);
  if (Date.now() / 1000 - user.auth_time > 300 || !(await authorized(user)))
    return null;
  return auth.createSessionCookie(token, { expiresIn: ttl * 1000 });
}
export async function currentAdmin() {
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) return null;
  try {
    return await authorized(
      await getAuth(admin()).verifySessionCookie(value, true),
    );
  } catch {
    return null;
  }
}
export async function catalog() {
  const snapshot = await getDatabase(admin()).ref("exercises").get();
  return ["test", "fast-test", "power-test"].flatMap((group) =>
    Object.keys(snapshot.child(group).val() ?? {})
      .filter((id) => snapshot.child(group + "/" + id).exists())
      .sort((a, b) => Number(a) - Number(b))
      .map((id) => ({ group, id })),
  );
}

export async function listStudents() {
  const auth = getAuth(admin());
  const students = [];
  let token: string | undefined;
  do {
    const result = await auth.listUsers(1000, token);
    for (const u of result.users) {
      const { creationTime, lastSignInTime } = u.metadata;
      const email = u.email?.trim();
      if (!lastSignInTime || !email) continue;
      students.push({
        uid: u.uid,
        name: u.displayName?.trim() || "",
        email,
        photoURL: u.photoURL || null,
        created: creationTime,
        last: lastSignInTime,
      });
    }
    token = result.pageToken;
  } while (token);
  return students.sort((a, b) =>
    (a.name || a.email).localeCompare(b.name || b.email, "pt-BR"),
  );
}

import { history } from "./history";
export async function studentHistory(uid: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return null;
  const user = await getAuth(admin()).getUser(uid);
  if (!user.email || !user.metadata.lastSignInTime) return null;
  const legacy = user.email.replaceAll(".", "-");
  async function read(kind: string) {
    const base = getDatabase(admin()).ref("p4-fit/" + kind);
    const snapshot = await base.child(uid).get();
    if (snapshot.exists() || /[#$\[\]\/]/.test(legacy)) return snapshot.val();
    return (await base.child(legacy).get()).val();
  }
  const [h, c] = await Promise.all([read("hypertrophy"), read("conditioning")]);
  return history(h, c);
}
