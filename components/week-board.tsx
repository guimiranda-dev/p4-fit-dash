"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  Check,
  RefreshCw,
  Flag,
  Dumbbell,
  Popcorn,
  CupSoda,
  Candy,
  Droplet,
} from "lucide-react";
import { listEditions, results, studentWeeks } from "@/app/editions";
import {
  goals,
  period,
  type Score,
  type Summary,
} from "@/lib/performance-week";
import { demoScores, samples } from "@/lib/week-demo";
import { StudentAvatar } from "./ui/student-avatar";
const symbols = [Dumbbell, Popcorn, CupSoda, Candy, Droplet];
const titles = [
  "Exercício",
  "Sem frituras",
  "Sem refrigerante",
  "Sem doces",
  "Água · 2 L",
];
const date = (s: string) => s.split("-").reverse().join("/");
const label = (r: Score) => r.name || r.email || "Aluno " + r.uid.slice(0, 6);
function useResults(e: Summary, preview: boolean) {
  return useQuery({
    queryKey: ["week", preview, e.id, e.version],
    queryFn: async () => (preview ? demoScores(e) : results(e.id)),
    retry: false,
    refetchInterval: e.ended || preview ? false : 30000,
    gcTime: 0,
  });
}
function GoalIcon({ index }: { index: number }) {
  const Icon = symbols[index];
  return (
    <Icon
      className="sm:hidden text-primary"
      size={14}
      aria-label={titles[index]}
    />
  );
}
function Calendar({ row, edition }: { row: Score; edition: Summary }) {
  const [page, setPage] = useState(0);
  const { first, count } = period(
    edition,
    edition.id === "1" ? Date.UTC(2026, 11, 23, 12) : Date.now(),
  );
  const start = page * 15;
  return (
    <div className="rounded-lg bg-gray-900 p-3 mb-4">
      <div className="flex flex-wrap gap-2 mb-4">
        {goals.map((g, i) => (
          <div className="flex-1 min-w-28" key={g}>
            <p className="flex gap-1 items-center">
              {<GoalIcon index={i} />}
              {titles[i]}
            </p>
            <b>
              {row.totals[g]} / {count}
            </b>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="habits">
          <thead>
            <tr>
              <th>Data</th>
              {titles.map((t, i) => (
                <th key={t}>
                  <GoalIcon index={i} />
                  <span className="hidden sm:inline">{t}</span>
                </th>
              ))}
              <th>Pontos</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.min(15, count - start) }, (_, i) => {
              const day = new Date(Date.parse(first) + (start + i) * 86400000)
                .toISOString()
                .slice(0, 10);
              const marks = row.days[day];
              return (
                <tr key={day}>
                  <td>
                    {date(day).slice(0, 5)}
                    <span className="hidden sm:inline">
                      {date(day).slice(5)}
                    </span>
                  </td>
                  {goals.map((g) => (
                    <td key={g}>
                      {marks?.[g] ? (
                        <Check
                          aria-label="Cumprida"
                          className="text-green-300"
                          size={18}
                        />
                      ) : (
                        <span aria-label="Sem marcação">—</span>
                      )}
                    </td>
                  ))}
                  <td>{goals.filter((g) => marks?.[g]).length}/5</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {count > 15 && (
        <div className="row text-primary pt-3">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Anterior
          </button>
          <button
            disabled={start + 15 >= count}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
function Person({ row }: { row: Score }) {
  return (
    <span className="flex gap-3 items-center min-w-0">
      <b className="text-primary">{row.position}º</b>
      <StudentAvatar {...row} size="sm" />
      <span className="truncate">{label(row)}</span>
    </span>
  );
}
function Podium({ edition, preview }: { edition: Summary; preview: boolean }) {
  const q = useResults(edition, preview);
  return (
    <>
      <p className="mb-4">{edition.name} · Em andamento</p>
      {q.isError ? (
        <p>Falha ao consultar ranking.</p>
      ) : q.isPending ? (
        <p>Carregando…</p>
      ) : q.data.some((r) => r.points) ? (
        q.data
          .filter((r) => r.points)
          .slice(0, 3)
          .map((r) => (
            <div className="row gap-2 py-2" key={r.uid}>
              <Person row={r} />
              <b className="shrink-0">{r.points} pts</b>
            </div>
          ))
      ) : (
        <p>Aguardando as primeiras marcações.</p>
      )}
      <a
        className="block text-primary my-3"
        href={"#performance-week/" + edition.id}
      >
        Ver ranking
      </a>
    </>
  );
}
export function WeekSummary({ preview }: { preview: boolean }) {
  const q = useQuery({
    queryKey: ["editions"],
    queryFn: () => listEditions(),
    enabled: !preview,
    refetchInterval: 30000,
    retry: false,
    gcTime: 0,
  });
  const active = (preview ? samples : q.data)?.find(
    (e) => e.started && !e.ended,
  );
  return (
    <article>
      <div className="row">
        <h2>Performance Week</h2>
        <Flag className="text-primary" size={20} />
      </div>
      {active ? (
        <Podium edition={active} preview={preview} />
      ) : (
        <p className="my-6">
          {q.isPending
            ? "Carregando…"
            : q.isError
              ? "Falha ao consultar competições."
              : "Nenhuma competição em andamento."}
        </p>
      )}
      <a href="#performance-week" className="text-primary font-semibold">
        Ver competições
      </a>
    </article>
  );
}
export function Board({
  edition,
  preview,
  manage,
}: {
  edition: Summary;
  preview: boolean;
  manage: () => void;
}) {
  const q = useResults(edition, preview);
  const [term, search] = useState("");
  const [selected, show] = useState("");
  const rows = q.data ?? [];
  const { first, last, count } = period(
    edition,
    edition.id === "1" ? Date.UTC(2026, 11, 23, 12) : Date.now(),
  );
  const active = rows.filter((r) => r.points > 0).length;
  const points = rows.reduce((n, r) => n + r.points, 0);
  const matches = rows.filter((r) =>
    (label(r) + " " + r.email)
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <div className="row flex-wrap gap-4">
        <div className="min-w-0 wrap-anywhere">
          <h2>{edition.name}</h2>
          <p>
            {edition.ended ? "Encerrada" : "Em andamento"} · {date(first)} a{" "}
            {date(edition.ended ? last : edition.end)} · {edition.zone}
          </p>
        </div>
        <button className="rounded-lg bg-gray-700 px-4 py-3" onClick={manage}>
          Detalhes da edição
        </button>
      </div>
      {q.isError ? (
        <article>
          Falha ao carregar a classificação.{" "}
          <button onClick={() => q.refetch()}>Tentar novamente</button>
        </article>
      ) : q.isPending ? (
        <p>Carregando classificação…</p>
      ) : (
        <>
          <div className="metrics">
            {[
              ["Participantes", rows.length],
              ["Com marcações", active],
              ["Pontos somados", points],
              [
                "Metas cumpridas",
                Math.round(
                  (100 * points) / Math.max(1, 5 * count * rows.length),
                ) + "%",
              ],
            ].map(([title, n]) => (
              <article key={title}>
                {title}
                <strong>{n}</strong>
              </article>
            ))}
          </div>
          <article>
            <div className="row flex-wrap gap-3">
              <h2>{edition.ended ? "Classificação final" : "Ranking"}</h2>
              <input
                className="max-w-full bg-gray-900 rounded-lg p-3"
                type="search"
                placeholder="Buscar participante"
                aria-label="Buscar participante"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <div className="row gap-3 my-4">
              <p>
                {count} dias contabilizados · até {count * 5} pontos por aluno
                {!edition.ended && !preview ? " · Atualização a cada 30 s" : ""}
              </p>
              {!edition.ended && (
                <button
                  aria-label="Atualizar ranking"
                  className="text-primary"
                  disabled={q.isFetching}
                  onClick={() => q.refetch()}
                >
                  <RefreshCw
                    size={17}
                    className={q.isFetching ? "animate-spin" : ""}
                  />
                </button>
              )}
            </div>
            {!matches.length && <p>Nenhum participante encontrado.</p>}
            {matches.map((r) => (
              <div key={r.uid} className="border-t border-gray-600">
                <button
                  className="row w-full gap-3 py-4 text-left hover:text-primary"
                  aria-expanded={selected === r.uid}
                  onClick={() => show(selected === r.uid ? "" : r.uid)}
                >
                  <Person row={r} />
                  <span className="flex gap-3 items-center shrink-0">
                    <span className="hidden sm:block text-gray-300">
                      {r.complete} dias completos
                    </span>
                    <b>{r.points} pts</b>
                    <ChevronDown size={16} />
                  </span>
                </button>
                {selected === r.uid && (
                  <>
                    <p className="mb-3 sm:hidden">
                      {r.complete} dias completos
                    </p>
                    <Calendar row={r} edition={edition} />
                  </>
                )}
              </div>
            ))}
          </article>
        </>
      )}
    </>
  );
}
export function WeekHistory({
  uid,
  preview,
}: {
  uid: string;
  preview: boolean;
}) {
  const q = useQuery({
    queryKey: ["participations", uid, preview],
    queryFn: async () =>
      preview
        ? samples
            .filter((e) => e.started)
            .map((edition) => ({
              edition,
              row: demoScores(edition).find((r) => r.uid === uid)!,
            }))
        : studentWeeks(uid),
    retry: false,
    gcTime: 0,
  });
  return (
    <article>
      <h2>Participações</h2>
      {q.isPending ? (
        <p>Carregando…</p>
      ) : q.isError ? (
        <p>Não foi possível consultar as participações.</p>
      ) : !q.data.length ? (
        <p>Sem participações nas novas edições.</p>
      ) : (
        q.data.map(({ row, edition }) => (
          <details className="my-4" key={edition.id}>
            <summary className="cursor-pointer py-4">
              <b>{edition.name}</b> ·{" "}
              {edition.ended ? "Encerrada" : "Em andamento"} · {row.position}º ·{" "}
              {row.points} pts
            </summary>
            <Calendar row={row} edition={edition} />
            <a
              className="text-primary"
              href={"#performance-week/" + edition.id}
            >
              Ver classificação
            </a>
          </details>
        ))
      )}
    </article>
  );
}
