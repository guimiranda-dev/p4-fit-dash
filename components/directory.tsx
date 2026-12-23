"use client";
import StudentProfile from "./student-profile";
import { StudentAvatar } from "./ui/student-avatar";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { students } from "@/lib/demo";
import type { listStudents } from "@/lib/admin";
type Directory = Awaited<ReturnType<typeof listStudents>>;
async function load(): Promise<Directory> {
  const res = await fetch("/api/students", { cache: "no-store" });
  if (res.status === 401) {
    location.reload();
    throw Error();
  }
  if (!res.ok) throw Error();
  return res.json();
}
function clean(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}
const dates = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });
const perPage = 15;
const columns = [
  ["name", "Aluno"],
  ["created", "Cadastro"],
  ["last", "Último login"],
] as const;
type Column = (typeof columns)[number][0];
export default function DirectoryView({
  preview,
  uid,
}: {
  preview: boolean;
  uid: string;
}) {
  const [{ field, ascending }, setOrder] = useState<{
    field: Column;
    ascending: boolean;
  }>({ field: "name", ascending: true });
  const [term, search] = useState("");
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ["students", preview],
    queryFn: preview
      ? async () =>
          students.map((name, i) => ({
            name,
            uid: "demo-" + i,
            photoURL: null,
            email: "aluno" + i + "@example.org",
            created: `2026-03-0${i + 1}T12:00Z`,
            last: `2026-12-${23 - i}T12:00Z`,
          }))
      : load,
    retry: false,
    gcTime: 0,
  });
  const rows = query.data ?? [];
  if (uid) {
    const student = rows.find((row) => row.uid === uid);
    if (student)
      return <StudentProfile key={uid} student={student} preview={preview} />;
    if (query.isPending) return <p>Carregando aluno…</p>;
    return (
      <article>
        {query.isError ? "Falha ao carregar alunos." : "Aluno não encontrado."}{" "}
        <a href="#alunos" className="text-primary">
          Voltar aos alunos
        </a>
      </article>
    );
  }
  const matches = rows.filter((row) =>
    clean(row.name + " " + row.email).includes(clean(term.trim())),
  );

  matches.sort((a, b) => {
    const byName = (a.name || a.email).localeCompare(
      b.name || b.email,
      "pt-BR",
    );
    if (field === "name") return ascending ? byName : -byName;
    const diff = Date.parse(a[field]) - Date.parse(b[field]);
    return (ascending ? diff : -diff) || byName;
  });
  const pages = Math.max(1, Math.ceil(matches.length / perPage));
  const current = Math.min(page, pages - 1);
  return (
    <article>
      <div className="row flex-wrap gap-4">
        <label className="flex items-center gap-2 bg-gray-900 border border-gray-600 p-3 rounded-lg w-full sm:max-w-sm focus-within:border-primary">
          <Search size={18} />
          <input
            className="w-full min-w-0 outline-none"
            type="search"
            aria-label="Buscar alunos"
            placeholder="Buscar por nome ou e-mail"
            value={term}
            onChange={(e) => {
              search(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <button
          className="flex gap-2 items-center text-primary"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          <RefreshCw
            size={16}
            className={query.isFetching ? "animate-spin" : ""}
          />
          Atualizar
        </button>
      </div>
      {query.isPending ? (
        <p role="status">Carregando alunos…</p>
      ) : query.isError ? (
        <p role="alert">Falha ao consultar os alunos. Tente atualizar.</p>
      ) : (
        <>
          <p className="my-5" role="status">
            {matches.length} de {rows.length} alunos
          </p>
          {!matches.length ? (
            <p>Nenhum aluno encontrado.</p>
          ) : (
            <>
              <div className="flex flex-wrap justify-between gap-2 sm:grid sm:grid-cols-[2fr_1fr_1fr] sm:gap-3 text-xs sm:text-sm">
                {columns.map(([key, label]) => {
                  const active = field === key;
                  const Icon = !active
                    ? ArrowUpDown
                    : ascending
                      ? ArrowUp
                      : ArrowDown;
                  return (
                    <button
                      key={key}
                      aria-label={
                        label +
                        (active
                          ? ascending
                            ? ", ordem crescente"
                            : ", ordem decrescente"
                          : ", ordenar")
                      }
                      className={`inline-flex items-center gap-1 min-h-11 hover:text-primary ${active ? "text-primary" : "text-gray-300"}`}
                      onClick={() => {
                        setOrder({
                          field: key,
                          ascending: active ? !ascending : key === "name",
                        });
                        setPage(0);
                      }}
                    >
                      {label}
                      <Icon aria-hidden="true" size={15} />
                    </button>
                  );
                })}
              </div>
              {matches
                .slice(current * perPage, (current + 1) * perPage)
                .map(({ uid, name, email, photoURL, created, last }) => (
                  <a
                    href={`#alunos/${uid}`}
                    key={uid}
                    className="hover:bg-gray-700 focus-visible:bg-gray-700 grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr] gap-3 border-t border-gray-600 py-4 items-center"
                  >
                    <div className="col-span-2 sm:col-span-1 min-w-0 flex items-center gap-3">
                      <StudentAvatar
                        name={name}
                        email={email}
                        photoURL={photoURL}
                      />
                      <div className="min-w-0 wrap-anywhere">
                        <b>{name || "Sem nome informado"}</b>
                        <p>{email}</p>
                      </div>
                    </div>
                    <span>
                      <span className="block sm:hidden text-gray-300">
                        Cadastro
                      </span>
                      {dates.format(new Date(created))}
                    </span>
                    <span>
                      <span className="block sm:hidden text-gray-300">
                        Último login
                      </span>
                      {dates.format(new Date(last))}
                    </span>
                  </a>
                ))}
              <div className="row mt-4 text-primary">
                <button
                  disabled={!current}
                  className="disabled:text-gray-400"
                  onClick={() => setPage(current - 1)}
                >
                  Anterior
                </button>
                <span className="text-white">
                  {current + 1} / {pages}
                </span>
                <button
                  disabled={current === pages - 1}
                  className="disabled:text-gray-400"
                  onClick={() => setPage(current + 1)}
                >
                  Próxima
                </button>
              </div>
            </>
          )}
        </>
      )}
    </article>
  );
}
