"use client";
import { StudentAvatar } from "./ui/student-avatar";
import DirectoryView from "./directory";
import { useState, useEffect } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  Users,
  Flag,
  Trophy,
  Menu,
  ArrowRight,
  CalendarDays,
  Dumbbell,
  Activity as Pulse,
  Medal,
  ChevronDown,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Activity from "@/components/activity";
import { students, records, results, points, reps } from "@/lib/demo";

const pages = [
  "Visão geral",
  "Alunos",
  "Performance Week",
  "Ranking de testes",
];
const links = ["inicio", "alunos", "performance-week", "ranking"];
const icons = [LayoutDashboard, Users, Flag, Trophy];
function Name({ index }: { index: number }) {
  const name = students[index];
  return (
    <span className="flex items-center gap-3 font-semibold">
      <StudentAvatar name={name} size="sm" />
      {name}
    </span>
  );
}
function Competition({ full = false }: { full?: boolean }) {
  return (
    <article>
      <div className="row">
        <h2>Performance Week</h2>
        <Flag size={20} className="text-primary" />
      </div>
      <p className="flex items-center gap-2">
        <i />
        Em andamento · 14 a 28 dez
      </p>
      <div className="my-4 flex gap-1" aria-label="Dia 10 de 15">
        {Array.from({ length: 15 }, (_, i) => (
          <span
            key={i}
            className={
              "h-1.5 flex-1 -skew-x-12 " +
              (i < 10 ? "bg-primary" : "bg-gray-600")
            }
          />
        ))}
      </div>
      {students.slice(0, full ? 8 : 3).map((s, i) => (
        <div key={s} className="row py-2">
          <span className="flex gap-3 items-center">
            <b className="text-primary">{i + 1}º</b>
            <Name index={i} />
          </span>
          <b>{points[i]} pts</b>
        </div>
      ))}
      {!full && (
        <Button asChild className="mt-4">
          <a href="#performance-week">
            Ver classificação <ArrowRight size={16} />
          </a>
        </Button>
      )}
    </article>
  );
}
function Recent({ directory = false }: { directory?: boolean }) {
  return (
    <article>
      <div className="row mb-4">
        <h2>{directory ? "Alunos cadastrados" : "Últimos registros"}</h2>
        {!directory && (
          <Button asChild>
            <a href="#alunos">
              Ver alunos <ArrowRight size={16} />
            </a>
          </Button>
        )}
      </div>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {[
                "Aluno",
                "Modalidade",
                "Exercício ou teste",
                "Resultado",
                "Horário",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.slice(0, directory ? 8 : 5).map((s, i) => (
              <tr key={s}>
                <td>
                  <Name index={i} />
                </td>
                <td>
                  {records[i].includes("Test")
                    ? "Condicionamento"
                    : "Hipertrofia"}
                </td>
                <td>{records[i]}</td>
                <td>{results[i]}</td>
                <td>{15 - i}:25</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
function Overview() {
  const [days, setDays] = useState(7);
  const total = reps.slice(-days).reduce((a, b) => a + b);
  const metrics = [
    { label: "Alunos ativos", value: days === 7 ? 128 : 156, Icon: Users },
    {
      label: "Treinos registrados",
      value: total.toLocaleString("pt-BR"),
      Icon: Dumbbell,
    },
    { label: "Testes realizados", value: days === 7 ? 86 : 312, Icon: Pulse },
    { label: "Recordes pessoais", value: days === 7 ? 24 : 83, Icon: Medal },
  ];
  return (
    <>
      <div className="row flex-wrap gap-4">
        <h1>Visão geral</h1>
        <label className="relative flex items-center">
          <CalendarDays
            size={16}
            className="absolute left-3 pointer-events-none"
          />
          <select
            aria-label="Período de atividade"
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 pointer-events-none"
          />
        </label>
      </div>
      <div className="metrics">
        {metrics.map(({ Icon, label, value }) => (
          <article key={label}>
            <div className="row">
              <span>{label}</span>
              <Icon size={21} className="text-primary" />
            </div>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <div className="panels">
        <Activity days={days} />
        <Competition />
      </div>
      <Recent />
    </>
  );
}
import Ranking, { type Test } from "./ranking";
export default function Dashboard({
  email,
  tests,
}: {
  email?: string;
  tests: Test[] | null;
}) {
  const [uid, setUid] = useState("");
  const [failed, setFailed] = useState(false);
  async function logout() {
    try {
      const res = await fetch("/api/session", {
        method: "DELETE",
        headers: { "x-p4-action": "session" },
      });
      if (res.ok) {
        location.replace("/");
        return;
      }
    } catch {}
    setFailed(true);
  }
  const [page, setPage] = useState(0),
    [open, setOpen] = useState(false);
  useEffect(() => {
    function update() {
      const [route, id] = location.hash.slice(1).split("/");
      setUid(id || "");
      setPage(Math.max(0, links.indexOf(route)));
      window.scrollTo(0, 0);
    }
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      {open && (
        <button
          className="fixed inset-0 z-10 bg-black/60"
          aria-label="Fechar"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <Image src="/logo.svg" width={110} height={66} alt="P4 Fit" priority />
        <button
          className="mobile absolute top-6 right-4"
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <a
                key={p}
                href={"#" + links[i]}
                onClick={() => setOpen(false)}
                aria-current={page === i ? "page" : undefined}
              >
                <Icon size={19} />
                {p}
              </a>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-gray-700 pt-5 flex gap-3 items-center">
          <div className="min-w-0">
            <b>Administrador</b>
            <p className="truncate" title={email}>
              {email ?? "Prévia local"}
            </p>
            {email && (
              <button className="mt-2 text-primary" onClick={logout}>
                Sair
              </button>
            )}
            {failed && <p>Falha ao sair. Tente novamente.</p>}
          </div>
        </div>
      </aside>
      <main>
        <header className="row">
          <div className="flex gap-3 items-center">
            <button
              className="mobile"
              aria-label="Menu"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </button>
            Painel administrativo
          </div>
          <small>{page === 1 && email ? "Firebase" : "Dados simulados"}</small>
        </header>
        <section>
          {page === 0 ? (
            <Overview />
          ) : (
            <>
              <h1>{page === 1 && uid ? "Ficha do aluno" : pages[page]}</h1>
              {page === 1 ? (
                <DirectoryView uid={uid} preview={!email} />
              ) : page === 2 ? (
                <Competition full />
              ) : (
                <Ranking tests={tests} />
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
