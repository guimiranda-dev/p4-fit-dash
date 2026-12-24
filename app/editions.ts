"use server";
import { currentAdmin, editionsCollection } from "@/lib/admin";
import { settings, type Settings, type Summary } from "@/lib/performance-week";

export type { Summary };
export async function listEditions(): Promise<Summary[]> {
  if (!(await currentAdmin())) throw Error("Unauthorized");
  const snapshot = await editionsCollection()
    .select(
      "name",
      "start",
      "end",
      "zone",
      "created",
      "started",
      "ended",
      "version",
    )
    .get();
  return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Summary);
}
export async function saveEdition(
  input: Settings | null,
  id?: string,
  version?: number,
) {
  const by = await currentAdmin();
  if (!by) return { error: "Sessão expirada. Entre novamente." };
  if (
    (id !== undefined && (typeof id !== "string" || !/^\w{20}$/.test(id))) ||
    (!id && input === null)
  )
    return { error: "Edição inválida." };
  let data: Settings | null = null;
  try {
    if (input !== null) data = settings(input);
  } catch {
    return { error: "Confira o nome, o período e o fuso horário." };
  }
  const collection = editionsCollection();
  const action = { by, at: Date.now() };
  if (!id) {
    await collection.add({ ...data, created: action, version: 1 });
    return { error: "" };
  }
  const ref = collection.doc(id);
  return collection.firestore.runTransaction(async (tx) => {
    const current = await tx.get(ref);
    if (!current.exists || current.get("version") !== version)
      return {
        error: "A edição mudou. Atualize a lista antes de tentar novamente.",
      };
    if (current.get("started") || current.get("ended"))
      return { error: "Só é possível alterar rascunhos." };
    if (data)
      tx.update(ref, {
        ...data,
        updated: action,
        version: current.get("version") + 1,
      });
    else tx.delete(ref);
    return { error: "" };
  });
}

import { registeredMembers } from "@/lib/admin";
import { transition, readScores } from "@/lib/edition-store";

export async function transitionEdition(
  id: string,
  version: number,
  mode: "start" | "finish",
) {
  const by = await currentAdmin();
  if (!by) return { error: "Sessão expirada. Entre novamente." };
  if (
    typeof id !== "string" ||
    !/^\w{20}$/.test(id) ||
    !Number.isInteger(version) ||
    (mode !== "start" && mode !== "finish")
  )
    return { error: "Ação inválida." };
  return transition(
    editionsCollection(),
    id,
    version,
    mode,
    by,
    await registeredMembers(),
  );
}

export async function results(id: string) {
  if (!(await currentAdmin()) || typeof id !== "string" || !/^\w{20}$/.test(id))
    throw Error("Unauthorized");
  return readScores(editionsCollection(), id, registeredMembers);
}

export async function studentWeeks(uid: string) {
  if (typeof uid !== "string" || !/^[-\w]{1,128}$/.test(uid))
    throw Error("Invalid uid");
  const editions = (await listEditions()).filter((e) => e.started);
  const records = await Promise.all(
    editions.map(async (e) => {
      const row = e.ended
        ? ((
            await editionsCollection()
              .doc(e.id)
              .collection("results")
              .doc(uid)
              .get()
          ).data() as import("@/lib/performance-week").Score | undefined)
        : (
            await readScores(editionsCollection(), e.id, registeredMembers)
          ).find((r) => r.uid === uid);
      return row ? { edition: e, row } : null;
    }),
  );
  return records
    .filter((r) => r !== null)
    .sort((a, b) => b.edition.start.localeCompare(a.edition.start));
}
