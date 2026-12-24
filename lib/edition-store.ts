import type {
  CollectionReference,
  QuerySnapshot,
} from "firebase-admin/firestore";
import {
  scores,
  start,
  finish,
  type CompetitionState,
  type Edition,
  type Member,
  type Score,
  type Summary,
} from "./performance-week.ts";

function progress(snapshot: QuerySnapshot) {
  return new Map(
    snapshot.docs.map((doc) => [doc.id, { days: doc.get("days") ?? {} }]),
  );
}
export async function readScores(
  collection: CollectionReference,
  id: string,
  load: () => Promise<Member[]>,
) {
  const ref = collection.doc(id);
  const doc = await ref.get();
  if (!doc.get("started")) throw Error("Edição indisponível");
  if (doc.get("ended")) {
    const snapshot = await ref.collection("results").get();
    return snapshot.docs
      .map((d) => d.data() as Score)
      .sort((a, b) => a.position - b.position || a.uid.localeCompare(b.uid));
  }
  const [members, marks] = await Promise.all([
    load(),
    ref.collection("progress").get(),
  ]);
  return scores(
    { ...doc.data(), id } as Summary,
    Date.now(),
    doc.get("initialParticipantIds") ?? [],
    members,
    progress(marks),
  );
}

export async function transition(
  collection: CollectionReference,
  id: string,
  version: number,
  mode: "start" | "finish",
  by: string,
  members: Member[],
) {
  const ref = collection.doc(id);
  const control = collection.firestore.doc("performanceWeekControl/current");
  return collection.firestore.runTransaction(async (tx) => {
    const [doc, lock] = await tx.getAll(ref, control);
    if (!doc.exists || doc.get("version") !== version)
      return { error: "A edição mudou. Atualize a lista." };
    const edition = { ...doc.data(), id, participants: {} } as Edition;
    const state: CompetitionState = {
      editions: { [id]: edition },
      activeId: lock.get("activeId") ?? null,
    };
    const action = { by, at: Date.now() };
    const ids = members.map((m) => m.uid);
    try {
      if (mode === "start") start(state, id, action, ids);
      else finish(state, id, action);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Transição inválida." };
    }
    if (mode === "finish") {
      const marks = await tx.get(ref.collection("progress"));
      const final = scores(
        { ...edition, version },
        action.at,
        doc.get("initialParticipantIds") ?? [],
        members,
        progress(marks),
      );
      for (const row of final)
        tx.set(ref.collection("results").doc(row.uid), row);
      tx.update(ref, { ended: action, version: version + 1 });
    } else
      tx.update(ref, {
        started: action,
        initialParticipantIds: ids,
        version: version + 1,
      });
    tx.set(control, { activeId: state.activeId });
    return { error: "" };
  });
}
