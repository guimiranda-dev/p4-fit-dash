import test from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { transition, readScores } from "../lib/edition-store.ts";
import { localDay } from "../lib/performance-week.ts";
test(
  "Firestore: abertura concorrente, adesão, fechamento e arquivo",
  { skip: process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8787" },
  async (t) => {
    const app = initializeApp({ projectId: "demo-p4-fit" });
    t.after(() => deleteApp(app));
    const db = getFirestore(app);
    const col = db.collection("editions");
    const zone = "America/Sao_Paulo";
    const today = localDay(zone, Date.now());
    const docs = await Promise.all(
      ["a", "b"].map((name) =>
        col.add({
          name,
          zone,
          version: 1,
          start: "2025-01-01",
          end: "2099-01-01",
        }),
      ),
    );
    const people = ["a", "b", "c"].map((uid) => ({
      uid,
      name: uid,
      email: "",
      photoURL: null,
      created: Date.now(),
    }));
    const attempts = await Promise.all(
      docs.map((d) =>
        transition(col, d.id, 1, "start", "admin", people.slice(0, 2)),
      ),
    );
    assert.equal(attempts.filter((r) => !r.error).length, 1);
    const doc = docs[attempts.findIndex((r) => !r.error)];
    const mark = doc.collection("progress").doc("b");
    await mark.set({
      days: {
        [today]: { exercise: true, noSoda: true, other: true },
        "2098-01-01": { exercise: true },
      },
    });
    const rows = await readScores(col, doc.id, async () => people);
    assert.deepEqual(
      rows.map((r) => [r.position, r.points]),
      [
        [1, 2],
        [2, 0],
        [2, 0],
      ],
    );
    assert.equal(
      (await transition(col, doc.id, 2, "finish", "admin", people)).error,
      "",
    );
    await mark.delete();
    assert.deepEqual(await readScores(col, doc.id, async () => []), rows);
    assert.ok(
      (await transition(col, doc.id, 3, "start", "admin", people)).error,
    );
  },
);
