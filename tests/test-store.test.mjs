import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { mutateTestInDatabase } from "../lib/test-store.ts";
const enabled = {
  enabled: true,
  divideCategory: true,
  divideGender: true,
  criteria: [{ metric: "reps", direction: "max" }],
  completion: null,
};
const input = {
  description: "Treino",
  hasTime: false,
  hasReps: true,
  hasWeight: true,
  maxTime: null,
  maxReps: null,
  categories: [
    {
      key: "Challenge 1",
      name: "Challenge 1.0",
      value: "ch1",
      man: 40,
      woman: 30,
    },
  ],
  ranking: enabled,
};
test(
  "CRUD, preservação do histórico e prevenção de edições simultâneas",
  { skip: process.env.FIREBASE_DATABASE_EMULATOR_HOST !== "127.0.0.1:9004" },
  async (t) => {
    const app = initializeApp(
      {
        projectId: "demo-p4-fit",
        databaseURL: "https://demo-p4-fit.firebaseio.com",
      },
      "test-store",
    );
    t.after(() => deleteApp(app));
    const db = getDatabase(app);
    await mutateTestInDatabase(db, "test", "91", input, null);
    let snap = await db.ref("exercises/test/91").get();
    assert.equal(snap.val().categories["Challenge 1"].value, "ch1");
    assert.equal(snap.val()._dashVersion, 1);
    await assert.rejects(mutateTestInDatabase(db, "test", "91", input, null));
    await db.ref("exercises/test/91/customLegacyField").set("preservar");
    await db
      .ref("exercises/test/91/categories/Challenge 1/extra")
      .set("preservar");
    await mutateTestInDatabase(
      db,
      "test",
      "91",
      { ...input, description: "Alterado" },
      1,
    );
    snap = await db.ref("exercises/test/91").get();
    assert.equal(snap.val().customLegacyField, "preservar");
    assert.equal(snap.val().categories["Challenge 1"].extra, "preservar");
    assert.equal(snap.val()._dashVersion, 2);
    await assert.rejects(mutateTestInDatabase(db, "test", "91", input, 1));
    const concurrent = await Promise.allSettled([
      mutateTestInDatabase(db, "test", "91", { ...input, description: "A" }, 2),
      mutateTestInDatabase(db, "test", "91", { ...input, description: "B" }, 2),
    ]);
    assert.equal(
      concurrent.filter((item) => item.status === "fulfilled").length,
      1,
    );
    await db
      .ref("p4-fit/conditioning/aluno/test/91/a")
      .set({ date: "01/01/2026", exercise: "91", reps: "4" });
    await mutateTestInDatabase(db, "test", "91", null, 3);
    assert.equal((await db.ref("exercises/test/91").get()).exists(), false);
    assert.equal(
      (await db.ref("p4-fit/conditioning/aluno/test/91/a").get()).exists(),
      true,
    );
    await assert.rejects(
      mutateTestInDatabase(db, "test", "91", input, null),
      /possui histórico/,
    );
  },
);
