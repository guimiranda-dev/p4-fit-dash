// All timestamps are supplied by the server. Calendar days are local ISO dates.
export const goals = [
  "exercise",
  "noFries",
  "noSoda",
  "noSweets",
  "water2L",
] as const;
type Goal = (typeof goals)[number];
type Day = Partial<Record<Goal, boolean>>;
type Participant = { days: Record<string, Day> };
type Action = { by: string; at: number };
export type Settings = {
  name: string;
  start: string;
  end: string;
  zone: string;
};
export type Edition = Settings & {
  id: string;
  created: Action;
  started?: Action;
  ended?: Action;
  participants: Record<string, Participant>;
};
export type CompetitionState = {
  activeId: string | null;
  editions: Record<string, Edition>;
};

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
function isDay(day: string) {
  const date = new Date(day + "T00:00:00Z");
  return (
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === day
  );
}
export function localDay(zone: string, at: number) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}
export function settings({ name, start, end, zone }: Settings) {
  check(
    typeof name === "string" && name.trim() && name.length <= 100,
    "Informe o nome da edição.",
  );
  check(
    typeof start === "string" &&
      typeof end === "string" &&
      isDay(start) &&
      isDay(end) &&
      start < end,
    "Período inválido.",
  );
  check(
    typeof zone === "string" && zone && zone.trim() === zone,
    "Informe o fuso horário.",
  );
  localDay(zone, 0);
  return { name: name.trim(), start, end, zone };
}
function get(state: CompetitionState, id: string) {
  check(Object.hasOwn(state.editions, id), "Edição inexistente.");
  return state.editions[id];
}
export function createDraft(
  state: CompetitionState,
  id: string,
  input: Settings,
  created: Action,
) {
  check(
    id && !Object.hasOwn(state.editions, id),
    "Identificador inválido ou já utilizado.",
  );
  state.editions[id] = { id, ...settings(input), created, participants: {} };
}
export function changeDraft(
  state: CompetitionState,
  id: string,
  input: Settings | null,
) {
  const edition = get(state, id);
  check(!edition.started, "Apenas rascunhos podem ser alterados.");
  if (input) Object.assign(edition, settings(input));
  else delete state.editions[id];
}
export function status(edition: Edition) {
  return edition.ended
    ? "Encerrada"
    : edition.started
      ? "Em andamento"
      : "Rascunho";
}
export function start(
  state: CompetitionState,
  id: string,
  action: Action,
  studentIds: string[],
) {
  const e = get(state, id);
  const today = localDay(e.zone, action.at);
  check(
    !state.activeId && !e.started,
    "Já existe edição ativa ou esta edição já foi iniciada.",
  );
  check(today >= e.start && today <= e.end, "Fora do período previsto.");
  e.participants = Object.fromEntries(
    studentIds.map((uid) => [uid, { days: {} }]),
  );
  e.started = action;
  state.activeId = id;
}
function active(state: CompetitionState, id: string, at: number) {
  const e = get(state, id);
  const today = localDay(e.zone, at);
  check(
    state.activeId === id &&
      e.started &&
      !e.ended &&
      at >= e.started.at &&
      today <= e.end,
    "Marcações fechadas.",
  );
  return { e, today, first: localDay(e.zone, e.started.at) };
}
export function enroll(state: CompetitionState, uid: string, at: number) {
  if (!state.activeId) return;
  const e = get(state, state.activeId);
  if (localDay(e.zone, at) > e.end) return;
  active(state, e.id, at);
  if (!Object.hasOwn(e.participants, uid)) e.participants[uid] = { days: {} };
}
export function mark(
  state: CompetitionState,
  id: string,
  uid: string,
  day: string,
  goal: Goal,
  done: boolean,
  at: number,
) {
  const { e, today, first } = active(state, id, at);
  check(Object.hasOwn(e.participants, uid), "Aluno fora da edição.");
  check(isDay(day) && day >= first && day <= today, "Dia indisponível.");
  check(
    goals.includes(goal) && typeof done === "boolean",
    "Marcação inválida.",
  );
  const days = e.participants[uid].days;
  const row = (days[day] ??= {});
  row[goal] = done;
}
export function finish(state: CompetitionState, id: string, action: Action) {
  const e = get(state, id);
  check(
    state.activeId === id && e.started && !e.ended && action.at >= e.started.at,
    "Edição não está ativa.",
  );
  e.ended = action;
  state.activeId = null;
}
export function ranking(e: Edition) {
  const rows = Object.entries(e.participants)
    .map(([uid, p]) => {
      const days = Object.values(p.days);
      const totals = Object.fromEntries(
        goals.map((goal) => [
          goal,
          days.filter((d) => d[goal] === true).length,
        ]),
      );
      const points = Object.values(totals).reduce((sum, n) => sum + n, 0);
      return {
        uid,
        points,
        totals,
        complete: days.filter((d) => goals.every((goal) => d[goal] === true))
          .length,
      };
    })
    .sort((a, b) => b.points - a.points || a.uid.localeCompare(b.uid));
  let position = 0;
  return rows.map((row, i) => {
    if (i === 0 || row.points !== rows[i - 1].points) position = i + 1;
    return { ...row, position };
  });
}

export type Member = {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  created: number;
};
export type Summary = Omit<Edition, "participants"> & { version: number };
export type Score = ReturnType<typeof ranking>[number] &
  Participant &
  Pick<Member, "name" | "email" | "photoURL">;
export function period(e: Summary, now: number) {
  const first = e.started ? localDay(e.zone, e.started.at) : e.start;
  const last = [e.end, localDay(e.zone, e.ended?.at ?? now)].sort()[0];
  return {
    first,
    last,
    count: Math.max(0, 1 + (Date.parse(last) - Date.parse(first)) / 86400000),
  };
}
export function scores(
  e: Summary,
  now: number,
  initial: string[],
  members: Member[],
  progress: Map<string, Participant>,
): Score[] {
  const { first, last } = period(e, now);
  const people = new Map(members.map((m) => [m.uid, m]));
  const ids = new Set([
    ...initial,
    ...members
      .filter((m) => localDay(e.zone, m.created) <= last)
      .map((m) => m.uid),
    ...progress.keys(),
  ]);
  const participants: Edition["participants"] = Object.create(null);
  for (const uid of ids) {
    const days: Participant["days"] = {};
    for (const [day, flags] of Object.entries(progress.get(uid)?.days ?? {})) {
      if (!isDay(day) || day < first || day > last || !flags) continue;
      days[day] = Object.fromEntries(
        goals.filter((g) => flags[g] === true).map((g) => [g, true]),
      );
    }
    participants[uid] = { days };
  }
  return ranking({ ...e, participants }).map((row) => {
    const m = people.get(row.uid);
    return {
      ...row,
      days: participants[row.uid].days,
      name: m?.name || "",
      email: m?.email || "",
      photoURL: m?.photoURL ?? null,
    };
  });
}
