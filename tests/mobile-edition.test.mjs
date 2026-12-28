import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { activeEdition, saveMark, validChange } from "../lib/mobile-edition.ts";
import { localDay } from "../lib/performance-week.ts";

test("valida formato e aceita somente metas conhecidas", () => {
  const good = {
    editionId: "a".repeat(20),
    day: "2026-02-28",
    goal: "water2L",
    done: true,
  };
  assert.equal(validChange(good), true);
  for (const value of [
    { ...good, day: "2026-02-30" },
    { ...good, goal: "other" },
    { ...good, done: "true" },
    { ...good, uid: "outro" },
  ])
    assert.equal(validChange(value), false);
});
test(
  "edição ativa, marcações isoladas, concorrência e encerramento",
  { skip: process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8787" },
  async (t) => {
    const app = initializeApp({ projectId: "demo-p4-fit" }, "mobile-test");
    t.after(() => deleteApp(app));
    const db = getFirestore(app),
      col = db.collection("mobileTestEditions"),
      id = "a".repeat(20),
      ref = col.doc(id),
      now = Date.now(),
      zone = "America/Sao_Paulo",
      today = localDay(zone, now);
    await db.doc("performanceWeekControl/current").set({ activeId: id });
    await ref.set({
      name: "Semana",
      start: today,
      end: "2099-12-31",
      zone,
      started: { at: now - 1000 },
    });
    const change = { editionId: id, day: today, goal: "water2L", done: true };
    assert.equal((await activeEdition(col, "aluno", now)).id, id);
    assert.deepEqual(
      await Promise.all([
        saveMark(col, "aluno", change, now),
        saveMark(col, "aluno", { ...change, goal: "exercise" }, now),
      ]),
      [true, true],
    );
    assert.deepEqual((await activeEdition(col, "aluno", now)).days[today], {
      water2L: true,
      exercise: true,
    });
    assert.deepEqual((await activeEdition(col, "outro", now)).days, {});
    assert.equal(
      await saveMark(col, "aluno", { ...change, day: "2099-01-01" }, now),
      false,
    );
    assert.equal(
      await saveMark(
        col,
        "aluno",
        { ...change, editionId: "b".repeat(20) },
        now,
      ),
      false,
    );
    await ref.update({ ended: { at: now, by: "admin" } });
    assert.equal(await saveMark(col, "aluno", change, now), false);
    assert.equal(await activeEdition(col, "aluno", now), null);
  },
);
