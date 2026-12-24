import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyScores, rankingResponse } from "../lib/mobile-ranking.ts";
const request = (token = "", query = "") =>
  new Request(
    "https://example.org/api/mobile/performance-week/ranking" + query,
    { headers: token ? { authorization: "Bearer " + token } : {} },
  );
test("Acesso negado antes de consultar históricos", async () => {
  let loads = 0;
  const load = async () => {
    loads++;
    return [];
  };
  const verify = async (token) => {
    if (token === "invalid")
      throw Object.assign(Error(), { code: "auth/argument-error" });
    if (token === "revoked")
      throw Object.assign(Error(), { code: "auth/id-token-revoked" });
    if (token === "broken")
      throw Object.assign(Error(), { code: "app/invalid-credential" });
    return token === "valid";
  };
  for (const [req, status] of [
    [request(), 401],
    [request("invalid"), 401],
    [request("revoked"), 401],
    [request("broken"), 503],
    [request("unsupported"), 403],
    [request("valid", "?editionId=a"), 400],
  ]) {
    assert.equal((await rankingResponse(req, verify, load)).status, status);
  }
  assert.equal(loads, 0);
});
test("Ranking anterior usa apenas UIDs válidos, dias exibidos, metas booleanas e empates", async () => {
  const users = [
    { uid: "A", name: "user@example.org" },
    { uid: "B", name: "Bea" },
    { uid: "C", name: "Leo" },
  ];
  const records = {
    A: {
      progress: [
        { id: 3, frequency: true, extra: true },
        { id: 3, frequency: true },
        { id: 18, water: true },
      ],
    },
    B: { progress: [{ id: 4, soda: true, water: true }] },
    C: { progress: [{ id: 4, fries: true, water: true }] },
    legacy: { progress: [{ id: 3, soda: true }] },
  };
  const res = await rankingResponse(
    request("valid"),
    async () => true,
    async (id) => {
      assert.equal(id, null);
      return legacyScores(users, records);
    },
  );
  assert.deepEqual(await res.json(), [
    { name: "Bea", points: 2, position: 1 },
    { name: "Leo", points: 2, position: 1 },
    { name: "Aluno", points: 1, position: 3 },
  ]);
});
test("Edição não divulga identificadores, email, dias nem dados internos", async () => {
  const id = "0123456789abcdefghij";
  const req = request("valid", "?editionId=" + id);
  const verify = async () => true;
  const res = await rankingResponse(req, verify, async (key) => {
    assert.equal(key, id);
    return [
      {
        uid: "uid",
        name: "Ana",
        points: 4,
        position: 2,
        email: "private",
        days: {},
        totals: {},
      },
    ];
  });
  assert.deepEqual(await res.json(), [{ name: "Ana", points: 4, position: 2 }]);
  assert.match(res.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await rankingResponse(req, verify, async () => null)).status,
    404,
  );
  assert.equal(
    (
      await rankingResponse(req, verify, async () => {
        throw Error();
      })
    ).status,
    503,
  );
});
