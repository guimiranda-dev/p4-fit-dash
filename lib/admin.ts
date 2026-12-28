import "server-only";
import { rankTest } from "./test-ranking";
import { mutateTestInDatabase } from "./test-store";
import { validKey, type RankingConfig } from "./test-config";
import {
  getApps,
  initializeApp,
  applicationDefault,
  cert,
} from "firebase-admin/app";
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
  const existing = getApps()[0];
  if (existing) return existing;
  const json = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT;
  const credential = json
    ? serviceCredential(json, projectId)
    : applicationDefault();
  return initializeApp({ credential, projectId, databaseURL });
}

function serviceCredential(json: string, projectId: string) {
  try {
    const account = JSON.parse(json);
    if (account.project_id === projectId && account.type === "service_account")
      return cert(account);
  } catch {
    // Never propagate JSON parse errors containing credential fragments.
  }
  throw new Error("Invalid Firebase Admin configuration");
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
export async function readTest(group: string, id: string) {
  if (!validKey(group, id)) return null;
  const snap = await getDatabase(admin()).ref(`exercises/${group}/${id}`).get();
  return snap.exists() ? snap.val() : null;
}
export async function mutateTest(
  ...args: Parameters<typeof mutateTestInDatabase> extends [
    unknown,
    ...infer Rest,
  ]
    ? Rest
    : never
) {
  return mutateTestInDatabase(getDatabase(admin()), ...args);
}
export async function conditioningRanking(
  group: string,
  id: string,
  rule: RankingConfig,
  category?: string,
  gender?: string,
) {
  const [snapshot, members] = await Promise.all([
    getDatabase(admin()).ref("p4-fit/conditioning").get(),
    listStudents(),
  ]);
  return rankTest(snapshot.val(), members, group, id, rule, category, gender);
}

export async function catalog() {
  const snapshot = await getDatabase(admin()).ref("exercises").get();
  return ["test", "fast-test", "power-test"].flatMap((group) =>
    Object.keys(snapshot.child(group).val() ?? {})
      .filter((id) => snapshot.child(group + "/" + id).exists())
      .sort((a, b) => Number(a) - Number(b))
      .map((id) => {
        const raw = snapshot.child(group + "/" + id + "/categories").val();
        const available =
          raw && typeof raw === "object"
            ? Object.values(raw).flatMap((entry) => {
                const value = (entry as { value?: unknown })?.value;
                return typeof value === "string" &&
                  ["ch", "ch1", "pw", "pw1", "fit"].includes(value)
                  ? [value]
                  : [];
              })
            : [];
        return { group, id, categories: [...new Set(available)] };
      }),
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
  async function read(kind: string) {
    return (
      await getDatabase(admin())
        .ref("p4-fit/" + kind)
        .child(uid)
        .get()
    ).val();
  }
  const [h, c] = await Promise.all([read("hypertrophy"), read("conditioning")]);
  return history(h, c);
}

export function editionsCollection() {
  return getFirestore(admin()).collection("performanceWeekEditions");
}

export async function registeredMembers() {
  const auth = getAuth(admin());
  const members = [];
  let token: string | undefined;
  do {
    const batch = await auth.listUsers(1000, token);
    for (const u of batch.users)
      if (u.metadata.lastSignInTime)
        members.push({
          uid: u.uid,
          name: u.displayName?.trim() || "",
          email: u.email || "",
          photoURL: u.photoURL || null,
          created: Date.parse(u.metadata.creationTime),
        });
    token = batch.pageToken;
  } while (token);
  return members;
}

export async function verifyMobileToken(token: string) {
  return !!(await mobileIdentity(token));
}

export async function mobileIdentity(token: string) {
  const claims = await getAuth(admin()).verifyIdToken(token, true);
  return ["google.com", "apple.com"].includes(claims.firebase.sign_in_provider)
    ? claims.uid
    : null;
}

export async function legacyProgress(): Promise<Record<string, unknown>> {
  const snapshot = await getDatabase(admin())
    .ref("p4-fit/performance-week")
    .get();
  return snapshot.val() ?? {};
}
