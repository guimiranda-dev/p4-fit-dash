type Score = { name: string; points: number; position: number };
type Member = { uid: string; name: string };
const goals = ["frequency", "water", "fries", "soda", "chocolate"];
function publicName(name: string) {
  const clean = name?.trim();
  return clean && !clean.includes("@") ? clean.slice(0, 60) : "Aluno";
}

export function legacyScores(
  users: Member[],
  records: Record<string, unknown>,
): Score[] {
  const rows = users
    .flatMap(({ uid, name }) => {
      const record = records[uid];
      if (
        !record ||
        typeof record !== "object" ||
        !("progress" in record) ||
        !record.progress ||
        typeof record.progress !== "object"
      )
        return [];
      const days = new Map<number, number>();
      for (const day of Object.values(record.progress)) {
        if (Number.isInteger(day?.id) && day.id >= 3 && day.id <= 17)
          days.set(day.id, goals.filter((g) => day[g] === true).length);
      }
      if (!days.size) return [];
      return [{ name, points: [...days.values()].reduce((a, b) => a + b, 0) }];
    })
    .sort((a, b) => b.points - a.points);
  let position = 0;
  return rows.map((row, i) => {
    if (!i || rows[i - 1].points !== row.points) position = i + 1;
    return { ...row, position };
  });
}

export async function rankingResponse(
  request: Request,
  verify: (token: string) => Promise<boolean>,
  load: (id: string | null) => Promise<Score[] | null>,
) {
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (status: number) => new Response(null, { status, headers });
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return fail(401);
  try {
    if (!(await verify(token))) return fail(403);
  } catch (error) {
    const code =
      error instanceof Object && "code" in error ? error.code : undefined;
    if (
      typeof code === "string" &&
      [
        "auth/argument-error",
        "auth/id-token-expired",
        "auth/id-token-revoked",
        "auth/invalid-id-token",
        "auth/user-disabled",
        "auth/user-not-found",
      ].includes(code)
    )
      return fail(401);
    console.error(
      "Ranking: Firebase Auth verification failed",
      typeof code === "string" && /^(app|auth)\/[a-z-]+$/.test(code)
        ? code
        : "unavailable",
    );
    return fail(503);
  }
  const id = new URL(request.url).searchParams.get("editionId");
  if (id !== null && !/^[a-zA-Z0-9]{20}$/.test(id)) return fail(400);
  try {
    const rows = await load(id);
    if (!rows) return fail(404);
    return Response.json(
      rows.map(({ name, points, position }) => ({
        name: publicName(name),
        points,
        position,
      })),
      { headers },
    );
  } catch {
    return fail(503);
  }
}
