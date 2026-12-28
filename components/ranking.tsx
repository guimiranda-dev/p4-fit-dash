"use client";
import { useEffect, useState } from "react";
import { ChevronRight, ArrowLeft, Plus, Settings2 } from "lucide-react";
import { StudentAvatar } from "./ui/student-avatar";
import { TestEditor } from "./test-editor";
import { categories, type Metric, type RankingConfig } from "@/lib/test-config";
const groups: Record<string, string> = {
  test: "P4 Sport",
  "fast-test": "Fast Test",
  "power-test": "Power Test",
};
export type Test = { group: string; id: string; categories?: string[] };
type RawTest = {
  description?: string;
  hasTime?: boolean;
  hasReps?: boolean;
  hasWeight?: boolean;
  maxTime?: number;
  maxReps?: number;
  categories?: Record<
    string,
    { name: string; value: string; man: number; woman: number }
  >;
  rankingConfig?: RankingConfig;
  _dashVersion?: number;
};
type Row = {
  name: string;
  photoURL: string | null;
  values: Partial<Record<Metric, number>>;
  position: number;
  date: number;
  complete: boolean;
};
type Data = { available: boolean; rule?: RankingConfig; rows?: Row[] };
const names: Record<Metric, string> = {
  time: "Tempo",
  reps: "Repetições",
  weight: "Carga",
};
function format(value: number, metric: Metric) {
  if (metric === "time")
    return Math.floor(value / 60) + ":" + String(value % 60).padStart(2, "0");
  return value.toLocaleString("pt-BR") + (metric === "reps" ? " rep." : " kg");
}
function Panel({ title, data }: { title: string; data: Data }) {
  return (
    <article>
      <h2>{title}</h2>
      {data.rows?.length ? (
        data.rows.map((row) => (
          <div
            key={row.position}
            className="row border-t border-gray-600 mt-4 pt-4 gap-3"
          >
            <span className="flex items-center gap-3">
              <b className="text-primary">{row.position}º</b>
              <StudentAvatar
                name={row.name}
                photoURL={row.photoURL}
                size="sm"
              />
              {row.name}
            </span>
            <span className="text-right">
              {(data.rule?.completion && !row.complete
                ? data.rule.completion.incompleteCriteria
                : data.rule?.criteria
              )?.map(
                (c) =>
                  row.values[c.metric] !== undefined && (
                    <span key={c.metric} className="block">
                      <b>{format(row.values[c.metric]!, c.metric)}</b>{" "}
                      <small>{names[c.metric]}</small>
                    </span>
                  ),
              )}
              {data.rule?.completion && (
                <small>{row.complete ? "Concluiu" : "Não concluiu"}</small>
              )}
            </span>
          </div>
        ))
      ) : (
        <p className="mt-5">
          Ainda não há resultados válidos para esta classificação.
        </p>
      )}
    </article>
  );
}
export default function Ranking({ tests }: { tests: Test[] | null }) {
  const [list, setList] = useState(tests);
  const [selected, setSelected] = useState<Test>();
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<RawTest | null>(null);
  const [detailError, setDetailError] = useState(false);
  const [category, setCategory] = useState("");
  const [rank, setRank] = useState<{
    loading: boolean;
    data?: Data[];
    error?: boolean;
  }>({ loading: false });
  const available = categories.filter((c) =>
    selected?.categories?.includes(c.code),
  );
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError(false);
    fetch(
      `/api/tests?${new URLSearchParams({ group: selected.group, id: selected.id })}`,
      { signal: controller.signal, cache: "no-store" },
    )
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json() as Promise<RawTest>;
      })
      .then((d) => setDetail(d))
      .catch((e) => {
        if (e.name !== "AbortError") setDetailError(true);
      });
    return () => controller.abort();
  }, [selected]);
  const rule = detail?.rankingConfig;
  useEffect(() => {
    if (!selected || !detail || editing) return;
    if (!rule?.enabled) {
      setRank({ loading: false, data: [{ available: false }] });
      return;
    }
    if (rule.divideCategory && !category) {
      setRank({ loading: false });
      return;
    }
    const controller = new AbortController();
    setRank({ loading: true });
    const divisions = rule.divideGender ? ["masc", "fem"] : [""];
    Promise.all(
      divisions.map((gender) => {
        const q = new URLSearchParams({
          group: selected.group,
          id: selected.id,
        });
        if (category && rule.divideCategory) q.set("category", category);
        if (gender) q.set("gender", gender);
        return fetch("/api/test-ranking?" + q, {
          signal: controller.signal,
          cache: "no-store",
        }).then((r) => {
          if (!r.ok) throw Error();
          return r.json() as Promise<Data>;
        });
      }),
    )
      .then((data) => setRank({ loading: false, data }))
      .catch((e) => {
        if (e.name !== "AbortError") setRank({ loading: false, error: true });
      });
    return () => controller.abort();
  }, [selected, detail, category, editing, rule]);
  async function saved() {
    setEditing(false);
    setCreating(false);
    setSelected(undefined);
    setDetail(null);
    try {
      const r = await fetch("/api/tests", { cache: "no-store" });
      if (!r.ok) throw Error();
      setList(await r.json());
    } catch {
      setList(null);
    }
  }
  if (creating)
    return (
      <TestEditor
        group="test"
        onClose={() => setCreating(false)}
        onSaved={saved}
      />
    );
  if (editing && selected && detail)
    return (
      <TestEditor
        key={selected.group + selected.id}
        group={selected.group}
        id={selected.id}
        raw={detail}
        onClose={() => setEditing(false)}
        onSaved={saved}
      />
    );
  if (!selected)
    return (
      <>
        <div className="flex justify-end">
          <button
            className="inline-flex gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-gray-900"
            onClick={() => setCreating(true)}
          >
            <Plus size={18} />
            Novo teste
          </button>
        </div>
        {!list?.length ? (
          <article>
            {list
              ? "Nenhum teste cadastrado."
              : "Catálogo indisponível. Verifique o acesso ao Realtime Database."}
          </article>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {Object.entries(groups).map(([key, name]) => (
              <article key={key}>
                <h2 className="mb-4">{name}</h2>
                {list
                  .filter((t) => t.group === key)
                  .map((t) => (
                    <button
                      className="row w-full py-4 border-t border-gray-600 hover:text-primary"
                      key={t.id}
                      onClick={() => {
                        setCategory(
                          categories.find((c) => t.categories?.includes(c.code))
                            ?.code ?? "",
                        );
                        setSelected(t);
                      }}
                    >
                      {name} {t.id}.0
                      <ChevronRight size={16} />
                    </button>
                  ))}
              </article>
            ))}
          </div>
        )}
      </>
    );
  return (
    <>
      <button
        className="flex gap-2 items-center text-primary w-fit"
        onClick={() => {
          setSelected(undefined);
          setDetail(null);
        }}
      >
        <ArrowLeft size={16} />
        Todos os testes
      </button>
      <article>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2>
              {groups[selected.group]} {selected.id}.0
            </h2>
            <p>{detail?.description ?? "Carregando teste…"}</p>
          </div>
          <button
            disabled={!detail}
            className="inline-flex gap-2 rounded-lg border border-gray-600 px-4 py-3 disabled:opacity-40"
            onClick={() => setEditing(true)}
          >
            <Settings2 size={18} />
            Editar teste e ranking
          </button>
        </div>
        {rule?.enabled && (
          <p className="mt-3">
            Top 5 histórico ·{" "}
            {rule.criteria
              .map(
                (c, i) =>
                  `${i + 1}º ${names[c.metric]} (${c.direction === "min" ? "menor" : "maior"})`,
              )
              .join(" · ")}
          </p>
        )}
        {rule?.enabled && rule.divideCategory && (
          <div className="flex flex-wrap gap-2 mt-5">
            {available.map((c) => (
              <button
                key={c.code}
                aria-pressed={c.code === category}
                onClick={() => setCategory(c.code)}
                className="px-4 py-3 rounded-md bg-gray-700 aria-pressed:bg-primary aria-pressed:text-gray-900 font-semibold"
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </article>
      {detailError ? (
        <article>
          Não foi possível carregar o teste. Volte e tente novamente.
        </article>
      ) : !detail || rank.loading ? (
        <article>Carregando ranking…</article>
      ) : !rule?.enabled ? (
        <article>
          <h2>Ranking não configurado</h2>
          <p>Edite o teste para definir os critérios e as divisões.</p>
        </article>
      ) : rule.divideCategory && !category ? (
        <article>Nenhuma categoria disponível no cadastro.</article>
      ) : rank.error ? (
        <article>
          Não foi possível carregar o ranking. Volte e tente novamente.
        </article>
      ) : rank.data?.length ? (
        rule.divideGender ? (
          <div className="grid md:grid-cols-2 gap-4">
            <Panel title="Masculino" data={rank.data[0]} />
            <Panel title="Feminino" data={rank.data[1]} />
          </div>
        ) : (
          <Panel
            title={
              rule.divideCategory
                ? "Classificação da categoria"
                : "Classificação geral"
            }
            data={rank.data[0]}
          />
        )
      ) : null}
    </>
  );
}
