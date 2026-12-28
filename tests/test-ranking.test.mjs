import { test } from "node:test";
import assert from "node:assert/strict";
import { rankTest } from "../lib/test-ranking.ts";
import { validateTest } from "../lib/test-config.ts";
const members = Array.from({ length: 7 }, (_, i) => ({
  uid: "u" + i,
  name: "Aluno " + i,
  photoURL: null,
  email: "privado",
}));
const row = (reps, date, category = "ch", gender = "masc") => ({
  reps,
  date,
  category,
  gender,
});
const rule = {
  enabled: true,
  divideCategory: true,
  divideGender: true,
  criteria: [{ metric: "reps", direction: "max" }],
  completion: null,
};
test("melhor tentativa por aluno, desempate por data, limite e privacidade", () => {
  const data = {};
  for (let i = 0; i < 7; i++)
    data["u" + i] = {
      "power-test": {
        17: {
          a: row("12", `0${i + 1}/01/2026`),
          b: row("15", `0${i + 1}/01/2026`),
          outro: row("99", "01/01/2026", "pw"),
          invalid: row("999", "32/01/2026"),
        },
      },
    };
  data.u0["power-test"]["17"].semSexo = {
    reps: "100",
    date: "01/01/2026",
    category: "ch",
  };
  const rows = rankTest(data, members, "power-test", "17", rule, "ch", "masc");
  assert.deepEqual(
    rows.map((x) => x.values.reps),
    [15, 15, 15, 15, 15],
  );
  assert.deepEqual(
    rows.map((x) => x.name),
    members.slice(0, 5).map((x) => x.name),
  );
  assert.equal("uid" in rows[0], false);
  assert.equal("email" in rows[0], false);
  assert.deepEqual(
    rankTest(data, members, "power-test", "17", rule, "ch", "fem"),
    [],
  );
  delete data.u0;
  assert.equal(
    rankTest(data, members, "power-test", "17", rule, "ch", "masc")[0].name,
    "Aluno 1",
  );
});
test("conclusão por reps, tempo de quem concluiu e reps de quem não concluiu", () => {
  const config = {
    ...rule,
    divideCategory: false,
    divideGender: false,
    criteria: [
      { metric: "time", direction: "min" },
      { metric: "weight", direction: "max" },
    ],
    completion: {
      metric: "reps",
      operator: "gte",
      threshold: 100,
      includeIncomplete: true,
      incompleteCriteria: [{ metric: "reps", direction: "max" }],
    },
  };
  const data = {
    u0: {
      test: {
        1: {
          a: { reps: "100", time: "04:30", weight: "30", date: "01/01/2026" },
        },
      },
    },
    u1: {
      test: {
        1: {
          a: { reps: "100", time: "04:30", weight: "35", date: "02/01/2026" },
        },
      },
    },
    u2: {
      test: {
        1: {
          a: { reps: "99", time: "01:00", weight: "90", date: "01/01/2026" },
        },
      },
    },
  };
  const rows = rankTest(data, members, "test", "1", config);
  assert.deepEqual(
    rows.map((r) => r.name),
    ["Aluno 1", "Aluno 0", "Aluno 2"],
  );
  assert.deepEqual(
    rows.map((r) => r.complete),
    [true, true, false],
  );
  const only = {
    ...config,
    completion: { ...config.completion, includeIncomplete: false },
  };
  assert.equal(rankTest(data, members, "test", "1", only).length, 2);
});
test("validação rejeita critérios sem campo, categorias inválidas e conclusão incompleta", () => {
  const v = {
    description: "Teste",
    hasTime: true,
    hasReps: true,
    hasWeight: false,
    maxTime: null,
    maxReps: null,
    categories: [],
    ranking: {
      ...rule,
      divideCategory: false,
      divideGender: false,
      criteria: [{ metric: "time", direction: "min" }],
    },
  };
  assert.equal(validateTest(v).description, "Teste");
  assert.throws(() =>
    validateTest({
      ...v,
      ranking: {
        ...v.ranking,
        criteria: [{ metric: "weight", direction: "max" }],
      },
    }),
  );
  assert.throws(() =>
    validateTest({ ...v, ranking: { ...v.ranking, divideCategory: true } }),
  );
  assert.throws(() =>
    validateTest({
      ...v,
      ranking: {
        ...v.ranking,
        completion: {
          metric: "reps",
          operator: "gte",
          threshold: 100,
          includeIncomplete: true,
          incompleteCriteria: [],
        },
      },
    }),
  );
});
