const groups: Record<string, string> = {
  test: "P4 Sport",
  "fast-test": "Fast Test",
  "power-test": "Power Test",
};
const categories: Record<string, string> = {
  ch: "Challenge",
  ch1: "Challenge 1.0",
  pw: "Power",
  pw1: "Power 1.0",
  fit: "Fitness",
};
function entries(value: unknown) {
  return value && typeof value === "object"
    ? Object.entries(value as Record<string, unknown>)
    : [];
}
function text(v: unknown) {
  return typeof v === "string" ? v.trim() : "";
}
function numeric(v: unknown) {
  const raw = typeof v === "number" ? String(v) : text(v).replace(",", ".");
  return /^\d+(\.\d+)?$/.test(raw) && Number.isFinite(+raw) ? +raw : null;
}
function timestamp(date: string, clock: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}:\d{2}(?::\d{2})?))?$/.exec(
    date,
  );
  if (!m) return null;
  const iso = m[3] + "-" + m[2] + "-" + m[1];
  const time = m[4] || (/^\d\d:\d\d(:\d\d)?$/.test(clock) ? clock : "00:00");
  const stamp = Date.parse(iso + "T" + time + "Z");
  return Number.isFinite(stamp) && new Date(stamp).toISOString().startsWith(iso)
    ? stamp
    : null;
}
function parseRow(value: unknown, exercise: string, group: string) {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const date = text(v.date);
  if (!date) return null;
  const time = text(v.time);
  const match = group && /^(\d+):([0-5]\d)$/.exec(time);
  const seconds = match ? Number(match[1]) * 60 + Number(match[2]) : null;
  const category = text(v.category);
  return {
    exercise,
    group,
    date,
    stamp: timestamp(date, group ? "" : time),
    weight: numeric(v.weight),
    reps: numeric(v.reps),
    seconds: seconds || null,
    category: Object.hasOwn(categories, category)
      ? categories[category]
      : category,
    gender:
      v.gender === "masc" ? "Masculino" : v.gender === "fem" ? "Feminino" : "",
    obs: text(v.obs),
  };
}
export type Entry = NonNullable<ReturnType<typeof parseRow>>;
export function history(h: unknown, c: unknown) {
  const rows: Entry[] = [];
  function add(records: unknown, exercise: string, group = "") {
    for (const [id, value] of entries(records)) {
      if (id === "_meta") continue;
      const row = parseRow(value, exercise, group);
      if (row) rows.push(row);
    }
  }
  for (const [name, records] of entries(h)) add(records, name);
  for (const [group, tests] of entries(c)) {
    if (!Object.hasOwn(groups, group)) continue;
    for (const [id, records] of entries(tests))
      add(records, groups[group] + " " + id + ".0", group);
  }
  return rows.sort((a, b) => (a.stamp ?? -1) - (b.stamp ?? -1));
}
