import { goals, scores, period, type Summary } from "./performance-week";
import { students } from "./demo";
const zone = "America/Sao_Paulo";
export const action = { by: "Prévia", at: Date.UTC(2026, 11, 10) };
export const samples: Summary[] = [
  {
    id: "1",
    name: "Desafio de dezembro",
    start: "2026-12-14",
    end: "2026-12-28",
    zone,
    created: action,
    version: 1,
    started: { ...action, at: Date.UTC(2026, 11, 14, 12) },
  },
  {
    id: "2",
    name: "Performance Week de janeiro",
    start: "2027-01-04",
    end: "2027-01-10",
    zone,
    created: action,
    version: 1,
  },
  {
    id: "3",
    name: "Desafio de novembro",
    start: "2026-11-01",
    end: "2026-11-15",
    zone,
    created: action,
    version: 1,
    started: { ...action, at: Date.UTC(2026, 10, 1, 12) },
    ended: { ...action, at: Date.UTC(2026, 10, 15, 12) },
  },
];

export function demoScores(e: Summary) {
  const members = students.map((name, i) => ({
    name,
    uid: "demo-" + i,
    email: "aluno" + i + "@example.org",
    created: 0,
    photoURL: null,
  }));
  const now = e.id === "1" ? Date.UTC(2026, 11, 23, 12) : Date.now();
  const { first, count } = period(e, now);
  const data = new Map();
  if (e.id === "1" || e.id === "3")
    members.forEach(({ uid }, i) => {
      const days = Object.fromEntries(
        Array.from({ length: count }, (_, d) => {
          const day = new Date(Date.parse(first) + 86400000 * d)
            .toISOString()
            .slice(0, 10);
          return [
            day,
            Object.fromEntries(
              goals.map((g, j) => [g, i < 7 && (d * 3 + j * 5) % 11 >= i + 1]),
            ),
          ];
        }),
      );
      data.set(uid, { days });
    });
  return scores(e, now, [], members, data);
}
