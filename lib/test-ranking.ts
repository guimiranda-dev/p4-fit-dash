import type { Criterion, Metric, RankingConfig } from "./test-config.ts";
function result(value: unknown, metric: Metric): number | null {
  if (metric === "time") {
    if (typeof value !== "string") return null;
    const m = /^(\d{1,3}):([0-5]\d)$/.exec(value.trim());
    if (!m) return null;
    const n = Number(m[1]) * 60 + Number(m[2]);
    return n > 0 ? n : null;
  }
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && !/^\d+(?:[.,]\d+)?$/.test(value.trim()))
    return null;
  const n =
    typeof value === "number" ? value : Number(value.trim().replace(",", "."));
  return Number.isFinite(n) &&
    n >= 0 &&
    (metric !== "reps" || Number.isInteger(n))
    ? n
    : null;
}
function timestamp(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!m) return null;
  const n = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return new Date(n).toISOString().slice(0, 10) === `${m[3]}-${m[2]}-${m[1]}`
    ? n
    : null;
}
type Member = { uid: string; name: string; photoURL: string | null };
type Attempt = {
  values: Partial<Record<Metric, number>>;
  date: number;
  complete: boolean;
};
function compare(a: Attempt, b: Attempt, rule: RankingConfig) {
  if (a.complete !== b.complete) return a.complete ? -1 : 1;
  const criteria =
    rule.completion && !a.complete
      ? rule.completion.incompleteCriteria
      : rule.criteria;
  for (const c of criteria) {
    const d =
      (a.values[c.metric]! - b.values[c.metric]!) *
      (c.direction === "min" ? 1 : -1);
    if (d) return d;
  }
  return a.date - b.date;
}
export function rankTest(
  data: unknown,
  members: Member[],
  group: string,
  id: string,
  rule: RankingConfig,
  category?: string,
  gender?: string,
) {
  const root =
    data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const rows: {
    uid: string;
    name: string;
    photoURL: string | null;
    attempt: Attempt;
  }[] = [];
  for (const member of members) {
    const records = (
      root[member.uid] as
        Record<string, Record<string, Record<string, unknown>>> | undefined
    )?.[group]?.[id];
    if (!records || typeof records !== "object") continue;
    let best: Attempt | null = null;
    for (const raw of Object.values(records)) {
      if (!raw || typeof raw !== "object") continue;
      const row = raw as Record<string, unknown>;
      if (
        (rule.divideCategory && row.category !== category) ||
        (rule.divideGender && row.gender !== gender)
      )
        continue;
      const date = timestamp(row.date);
      if (date === null) continue;
      const values: Partial<Record<Metric, number>> = {};
      for (const m of ["time", "reps", "weight"] as Metric[]) {
        const n = result(row[m], m);
        if (n !== null) values[m] = n;
      }
      let complete = true;
      if (rule.completion) {
        const c = rule.completion,
          v = values[c.metric];
        if (v === undefined) continue;
        complete = c.operator === "gte" ? v >= c.threshold : v <= c.threshold;
        if (!complete && !c.includeIncomplete) continue;
      }
      const criteria: Criterion[] =
        rule.completion && !complete
          ? rule.completion.incompleteCriteria
          : rule.criteria;
      if (criteria.some((c) => values[c.metric] === undefined)) continue;
      const a = { values, date, complete };
      if (!best || compare(a, best, rule) < 0) best = a;
    }
    if (best)
      rows.push({
        uid: member.uid,
        name: member.name || "Aluno",
        photoURL: member.photoURL,
        attempt: best,
      });
  }
  rows.sort(
    (a, b) => compare(a.attempt, b.attempt, rule) || a.uid.localeCompare(b.uid),
  );
  return rows.slice(0, 5).map(({ uid, attempt, ...person }, index) => ({
    ...person,
    position: index + 1,
    values: attempt.values,
    complete: attempt.complete,
    date: attempt.date,
  }));
}
