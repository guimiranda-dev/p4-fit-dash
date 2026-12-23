import test from "node:test";
import assert from "node:assert/strict";
import {
  createDraft,
  changeDraft,
  start,
  enroll,
  mark,
  finish,
  ranking,
  status,
  goals,
} from "../lib/performance-week.ts";
const config = {
  name: "Semana",
  start: "2026-12-01",
  end: "2026-12-07",
  zone: "America/Sao_Paulo",
};
const by = "admin";
const at = Date.parse("2026-12-02T03:00:00Z");
function setup() {
  const s = { activeId: null, editions: {} };
  for (const id of ["a", "b"]) createDraft(s, id, config, { by, at: at - 999 });
  return s;
}
test("rascunho, datas reais, início manual e edição única", () => {
  const s = setup();
  assert.throws(() => changeDraft(s, "a", { ...config, start: "2026-02-30" }));
  assert.throws(() => start(s, "a", { by, at: at - 86400001 }, []));
  changeDraft(s, "a", { ...config, name: "Nova" });
  start(s, "a", { by, at }, []);
  assert.equal(status(s.editions.a), "Em andamento");
  assert.throws(() => start(s, "b", { by, at }, []));
  assert.throws(() => changeDraft(s, "a", null));
  changeDraft(s, "b", null);
  assert.equal(s.editions.b, undefined);
});
test("pontuação, repetição, empates e novo aluno", () => {
  const s = setup();
  start(s, "a", { by, at }, ["u", "v"]);
  const score = () => ranking(s.editions.a);
  for (const g of goals) mark(s, "a", "u", "2026-12-02", g, true, at);
  mark(s, "a", "u", "2026-12-02", "exercise", true, at);
  enroll(s, "u", at);
  enroll(s, "w", at);
  assert.deepEqual(
    score().map((r) => [r.position, r.points, r.complete]),
    [
      [1, 5, 1],
      [2, 0, 0],
      [2, 0, 0],
    ],
  );
  mark(s, "a", "u", "2026-12-02", "exercise", false, at);
  assert.equal(score()[0].points, 4);
  assert.equal(score()[0].complete, 0);
  assert.throws(() => mark(s, "a", "z", "2026-12-02", "water2L", true, at));
  assert.throws(() => mark(s, "a", "u", "2026-12-02", "extra", true, at));
});
test("virada local, início efetivo, retroativos e fim inclusivo", () => {
  const s = setup();
  start(s, "a", { by, at }, ["u"]);
  const put = (day, now) => mark(s, "a", "u", day, "water2L", true, now);
  assert.throws(() => put("2026-12-01", at));
  assert.throws(() => put("2026-12-03", at + 86400000 - 1));
  put("2026-12-03", at + 86400000);
  const limit = Date.parse("2026-12-08T03:00:00Z");
  put("2026-12-02", limit - 1);
  put("2026-12-07", limit - 1);
  assert.throws(() => put("2026-12-07", limit));
  assert.equal(ranking(s.editions.a)[0].points, 3);
  finish(s, "a", { by, at: limit });
});
test("encerramento antecipado preserva histórico e nova edição começa zerada", () => {
  const s = setup();
  start(s, "a", { by, at }, ["u"]);
  mark(s, "a", "u", "2026-12-02", "exercise", true, at);
  finish(s, "a", { by, at });
  assert.throws(() => start(s, "a", { by, at }, []));
  start(s, "b", { by, at }, ["u"]);
  assert.throws(() => mark(s, "a", "u", "2026-12-02", "exercise", false, at));
  assert.equal(ranking(s.editions.a)[0].points, 1);
  assert.equal(ranking(s.editions.b)[0].points, 0);
});
