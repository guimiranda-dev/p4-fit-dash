import { conditioningRanking, currentAdmin, readTest } from "@/lib/admin";
import { validKey, type RankingConfig } from "@/lib/test-config";
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  if (!(await currentAdmin()))
    return new Response(null, { status: 401, headers });
  const q = new URL(request.url).searchParams,
    group = q.get("group") ?? "",
    id = q.get("id") ?? "",
    category = q.get("category") ?? "",
    gender = q.get("gender") ?? "";
  if (!validKey(group, id)) return new Response(null, { status: 400, headers });
  try {
    const test = await readTest(group, id);
    if (!test) return new Response(null, { status: 404, headers });
    const rule = test.rankingConfig as RankingConfig | undefined;
    if (!rule?.enabled) return Response.json({ available: false }, { headers });
    if (
      (rule.divideCategory &&
        !Object.values(test.categories ?? {}).some(
          (x) => (x as { value?: string }).value === category,
        )) ||
      (rule.divideGender && !["masc", "fem"].includes(gender))
    )
      return new Response(null, { status: 400, headers });
    const rows = await conditioningRanking(group, id, rule, category, gender);
    return Response.json({ available: true, rule, rows }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
