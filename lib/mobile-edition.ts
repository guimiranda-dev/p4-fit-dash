import type { CollectionReference } from "firebase-admin/firestore";
import { goals, localDay } from "./performance-week.ts";

type Change = { editionId: string; day: string; goal: string; done: boolean };
export function validChange(value: unknown): value is Change {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    Object.keys(v).length === 4 &&
    typeof v.editionId === "string" &&
    /^[a-zA-Z0-9]{20}$/.test(v.editionId) &&
    typeof v.day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
    Number.isFinite(Date.parse(v.day + "T00:00:00Z")) &&
    new Date(v.day + "T00:00:00Z").toISOString().slice(0, 10) === v.day &&
    typeof v.goal === "string" &&
    goals.includes(v.goal as (typeof goals)[number]) &&
    typeof v.done === "boolean"
  );
}
export async function activeEdition(
  collection: CollectionReference,
  uid: string,
  now = Date.now(),
) {
  const control = await collection.firestore
    .doc("performanceWeekControl/current")
    .get();
  const id = control.get("activeId");
  if (typeof id !== "string" || !/^[a-zA-Z0-9]{20}$/.test(id)) return null;
  const ref = collection.doc(id);
  const [doc, progress] = await Promise.all([
    ref.get(),
    ref.collection("progress").doc(uid).get(),
  ]);
  const started = doc.get("started");
  if (!doc.exists || !started || doc.get("ended")) return null;
  const zone = doc.get("zone"),
    today = localDay(zone, now),
    first = localDay(zone, started.at);
  if (today > doc.get("end") || now < started.at) return null;
  const all = progress.get("days") ?? {};
  const days: Record<string, Record<string, boolean>> = {};
  for (const [day, flags] of Object.entries(all)) {
    if (day < first || day > today || !flags || typeof flags !== "object")
      continue;
    days[day] = Object.fromEntries(
      goals
        .filter((g) => (flags as Record<string, unknown>)[g] === true)
        .map((g) => [g, true]),
    );
  }
  return {
    id,
    name: doc.get("name"),
    start: doc.get("start"),
    end: doc.get("end"),
    first,
    today,
    zone,
    days,
  };
}
export async function saveMark(
  collection: CollectionReference,
  uid: string,
  change: Change,
  now?: number,
) {
  const control = collection.firestore.doc("performanceWeekControl/current");
  const ref = collection.doc(change.editionId);
  const mark = ref.collection("progress").doc(uid);
  return collection.firestore.runTransaction(async (tx) => {
    const at = now ?? Date.now();
    const [lock, edition, old] = await tx.getAll(control, ref, mark);
    const started = edition.get("started");
    if (
      lock.get("activeId") !== change.editionId ||
      !edition.exists ||
      !started ||
      edition.get("ended")
    )
      return false;
    const today = localDay(edition.get("zone"), at);
    const first = localDay(edition.get("zone"), started.at);
    if (
      at < started.at ||
      today > edition.get("end") ||
      change.day < first ||
      change.day > today ||
      change.day > edition.get("end")
    )
      return false;
    const days = old.get("days") ?? {};
    const previous = days[change.day] ?? {};
    tx.set(
      mark,
      {
        days: {
          ...days,
          [change.day]: { ...previous, [change.goal]: change.done },
        },
      },
      { merge: true },
    );
    return true;
  });
}
