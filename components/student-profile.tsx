"use client";
import { WeekHistory } from "./week-board";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { StudentAvatar } from "./ui/student-avatar";
import type { listStudents } from "@/lib/admin";
import { history, type Entry } from "@/lib/history";
type Student = Awaited<ReturnType<typeof listStudents>>[number];
const labels = [
  "Visão geral",
  "Hipertrofia",
  "Condicionamento",
  "Performance Week",
  "Bioimpedância",
];
const metrics = ["weight", "reps", "seconds"] as const;
type Metric = (typeof metrics)[number];
const titles = {
  weight: "Carga (kg)",
  reps: "Repetições",
  seconds: "Tempo (min:s)",
};
function duration(s: number) {
  return [Math.floor(s / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function value(key: Metric, n: number) {
  return key === "seconds"
    ? duration(n)
    : n.toLocaleString("pt-BR") + (key === "weight" ? " kg" : " rep.");
}
function previewRows() {
  const data = [1, 2, 3, 4, 5].map((i) => ({
    date: "0" + i + "/12/2026",
    reps: 12 - i,
    weight: 30 + i * 5,
  }));
  return history(
    { Agachamento: data, Supino: data.slice(0, 1) },
    {
      test: {
        1: data.map((r, i) => ({
          ...r,
          time: "01:2" + (8 - i),
          category: i === 0 ? "fit" : "ch",
          gender: "fem",
        })),
      },
    },
  );
}
async function load(uid: string): Promise<Entry[]> {
  const res = await fetch("/api/students/" + encodeURIComponent(uid), {
    cache: "no-store",
  });
  if (res.status === 401) location.reload();
  if (!res.ok) throw Error();
  return res.json();
}
function Records({ rows }: { rows: Entry[] }) {
  return (
    <div className="divide-y divide-gray-600">
      {rows.map((r, i) => (
        <div key={i} className="py-4">
          <div className="row flex-wrap gap-2">
            <b className="wrap-anywhere">{r.exercise}</b>
            <span className="text-gray-300">
              {r.date}
              {r.stamp === null ? " · Data inválida" : ""}
            </span>
          </div>
          <p>
            {[r.group ? "Condicionamento" : "Hipertrofia", r.category, r.gender]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-2 font-semibold">
            {metrics
              .flatMap((k) => (r[k] === null ? [] : [value(k, r[k])]))
              .join("  /  ") || "Sem medidas"}
          </div>
          {r.obs && (
            <p className="whitespace-pre-wrap wrap-anywhere">{r.obs}</p>
          )}
        </div>
      ))}
    </div>
  );
}
function Evolution({
  rows,
  conditioning,
}: {
  rows: Entry[];
  conditioning: boolean;
}) {
  const exercises = [...new Set(rows.map((r) => r.exercise))].sort((a, b) =>
    a.localeCompare(b, "pt-BR", { numeric: true }),
  );
  const [chosen, choose] = useState("");
  const [division, filter] = useState("");
  if (!rows.length) return <article>Sem registros nesta modalidade.</article>;
  const selected = exercises.includes(chosen)
    ? chosen
    : rows[rows.length - 1].exercise;
  const attempts = rows.filter((r) => r.exercise === selected);
  const group = (r: Entry) =>
    [r.category, r.gender].filter(Boolean).join(" · ") || "Sem categoria";
  const groups = [...new Set(attempts.map(group))];
  const active = groups.includes(division)
    ? division
    : group(attempts[attempts.length - 1]);
  const filtered = conditioning
    ? attempts.filter((r) => group(r) === active)
    : attempts;
  const points = filtered.filter((r) => r.stamp !== null);
  const colors = conditioning
    ? ["#F67A3A", "#FAAF8A", "#F89563"]
    : ["#BC71CB", "#E8CEED"];
  const series = metrics.filter((k) => points.some((r) => r[k] !== null));
  const axes = { weight: "left", reps: "right", seconds: "right" };
  return (
    <>
      <article>
        <div className="flex flex-wrap items-end gap-4">
          <label className="grid min-w-0 gap-2 w-full sm:flex-1">
            {" "}
            {conditioning ? "Teste" : "Exercício"}
            <select
              style={{ appearance: "auto" }}
              className="w-full min-w-0 px-3"
              value={selected}
              onChange={(e) => {
                choose(e.target.value);
                filter("");
              }}
            >
              {exercises.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          {conditioning && (
            <label className="grid gap-2 min-w-0 w-full sm:w-auto">
              Categoria e divisão
              <select
                style={{ appearance: "auto" }}
                className="px-3 min-w-0"
                value={active}
                onChange={(e) => filter(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <h2 className="mt-6">Evolução</h2>
        {points.length < 2 || !series.length ? (
          <p>
            {points.length === 1
              ? "O gráfico aparece a partir do segundo registro com data válida."
              : "Sem medidas válidas para o gráfico."}
          </p>
        ) : (
          <>
            {[
              series.filter((k) => k !== "reps" || !series.includes("seconds")),
              series.filter((k) => k === "reps" && series.includes("seconds")),
            ]
              .filter((s) => s.length)
              .map((keys, index) => (
                <div key={index}>
                  <div className="flex flex-wrap gap-5 my-4">
                    {keys.map((k, i) => (
                      <span key={k} style={{ color: colors[i] }}>
                        {titles[k]}
                      </span>
                    ))}
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={points}
                        margin={{ top: 12, right: 10, bottom: 0, left: 4 }}
                      >
                        <CartesianGrid
                          stroke="#3b434d"
                          vertical={false}
                          strokeDasharray="4 5"
                        />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(d) => d.slice(0, 5)}
                          minTickGap={20}
                          tickLine={false}
                          fontSize={12}
                          stroke="#b7bbc0"
                        />
                        {keys.map((k, i) => (
                          <YAxis
                            key={k}
                            yAxisId={k}
                            orientation={
                              keys.length === 1
                                ? "left"
                                : (axes[k] as "left" | "right")
                            }
                            stroke={colors[i]}
                            allowDecimals={k === "weight"}
                            width={k === "seconds" ? 52 : 36}
                            fontSize={12}
                            tickFormatter={
                              k === "seconds" ? duration : undefined
                            }
                          />
                        ))}
                        <Tooltip
                          contentStyle={{
                            background: "#111418",
                            borderColor: "#3b434d",
                            borderRadius: 8,
                          }}
                        />
                        {keys.map((k, i) => (
                          <Area
                            key={k}
                            name={titles[k]}
                            dataKey={k}
                            yAxisId={k}
                            stroke={colors[i]}
                            strokeWidth={2.5}
                            fill={colors[i]}
                            fillOpacity={0.14}
                            dot={{ r: 3, fill: colors[i] }}
                            type="monotone"
                            isAnimationActive={false}
                            formatter={(v) => value(k, Number(v))}
                          />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
          </>
        )}
      </article>
      <article>
        <h2>Histórico · {filtered.length}</h2>
        <Records rows={[...filtered].reverse()} />
      </article>
    </>
  );
}
export default function StudentProfile({
  student,
  preview,
}: {
  student: Student;
  preview: boolean;
}) {
  const [tab, setTab] = useState(0);
  const query = useQuery({
    queryKey: ["history", preview, student.uid],
    queryFn: async () => (preview ? previewRows() : load(student.uid)),
    gcTime: 0,
    retry: false,
  });
  const rows = query.data ?? [];
  const h = rows.filter((r) => !r.group),
    c = rows.filter((r) => r.group);
  return (
    <>
      <a href="#alunos" className="flex items-center gap-2 w-fit text-primary">
        <ArrowLeft size={16} />
        Voltar aos alunos
      </a>
      <article className="flex flex-wrap gap-5 items-center">
        <StudentAvatar {...student} size="lg" />
        <div className="min-w-0 flex-1 wrap-anywhere">
          <h2>{student.name || "Sem nome informado"}</h2>
          <p>{student.email}</p>
        </div>
        <div className="flex flex-wrap gap-5 w-full sm:w-auto">
          {[student.created, student.last].map((date, i) => (
            <div key={i}>
              {i ? "Último login" : "Cadastro"}
              <p>{new Date(date).toLocaleDateString("pt-BR")}</p>
            </div>
          ))}
        </div>
      </article>
      <div className="flex flex-wrap gap-2">
        {labels.map((name, i) => (
          <button
            key={name}
            aria-pressed={i === tab}
            className="rounded-lg py-3 px-4 font-semibold bg-gray-800 aria-pressed:bg-primary aria-pressed:text-gray-900"
            onClick={() => setTab(i)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === 3 ? (
        <WeekHistory uid={student.uid} preview={preview} />
      ) : tab === 4 ? (
        <article>
          <h2>Bioimpedância</h2>
          <p>
            Histórico e comparativos estarão disponíveis após a integração dos
            exames.
          </p>
        </article>
      ) : query.isPending ? (
        <p>Carregando histórico…</p>
      ) : query.isError ? (
        <article>
          Não foi possível carregar o histórico.{" "}
          <button className="text-primary" onClick={() => query.refetch()}>
            Tentar novamente
          </button>
        </article>
      ) : tab === 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <article>
              Registros de hipertrofia
              <strong style={{ color: "#d19edc" }}>{h.length}</strong>
            </article>
            <article>
              Testes de condicionamento
              <strong className="text-primary">{c.length}</strong>
            </article>
          </div>
          <article>
            <h2>Atividades recentes</h2>
            {rows.length ? (
              <Records rows={rows.slice(-5).reverse()} />
            ) : (
              <p>Nenhum registro de treino ou teste.</p>
            )}
          </article>
        </>
      ) : (
        <Evolution
          key={tab}
          rows={tab === 1 ? h : c}
          conditioning={tab === 2}
        />
      )}
    </>
  );
}
