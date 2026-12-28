"use client";
import { useState } from "react";
import {
  categories,
  type Category,
  type Criterion,
  type Metric,
  type RankingConfig,
  type TestInput,
} from "@/lib/test-config";
const labels: Record<Metric, string> = {
  time: "Tempo",
  reps: "Repetições",
  weight: "Carga",
};
const emptyRule = (): RankingConfig => ({
  enabled: false,
  divideCategory: false,
  divideGender: false,
  criteria: [],
  completion: null,
});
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
const field =
  "w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-white";
const button =
  "rounded-md border border-gray-600 px-3 py-2 disabled:opacity-40";
function readInitial(raw?: RawTest): TestInput {
  const rule = raw?.rankingConfig;
  return {
    description: raw?.description ?? "",
    hasTime: !!raw?.hasTime,
    hasReps: !!raw?.hasReps,
    hasWeight: !!raw?.hasWeight,
    maxTime: raw?.maxTime ?? null,
    maxReps: raw?.maxReps ?? null,
    categories: Object.entries(raw?.categories ?? {}).map(([key, c]) => ({
      key,
      ...c,
    })),
    ranking: rule
      ? {
          ...rule,
          criteria: rule.criteria ?? [],
          completion: rule.completion
            ? {
                ...rule.completion,
                incompleteCriteria: rule.completion.incompleteCriteria ?? [],
              }
            : null,
        }
      : emptyRule(),
  };
}
function Order({
  title,
  value,
  fields,
  onChange,
}: {
  title: string;
  value: Criterion[];
  fields: Metric[];
  onChange: (items: Criterion[]) => void;
}) {
  const add = fields.find((m) => !value.some((c) => c.metric === m));
  return (
    <div className="grid gap-3 rounded-lg border border-gray-600 p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold">{title}</h4>
        <button
          type="button"
          className={button}
          disabled={!add}
          onClick={() =>
            add &&
            onChange([
              ...value,
              { metric: add, direction: add === "time" ? "min" : "max" },
            ])
          }
        >
          Adicionar critério
        </button>
      </div>
      {!value.length && (
        <p className="text-sm text-gray-300">
          Adicione pelo menos um critério.
        </p>
      )}
      {value.map((c, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <span className="w-7 text-primary">{i + 1}º</span>
          <select
            className="rounded-md bg-gray-900 p-2"
            aria-label={`Métrica ${i + 1} ${title}`}
            value={c.metric}
            onChange={(e) =>
              onChange(
                value.map((x, n) =>
                  n === i ? { ...x, metric: e.target.value as Metric } : x,
                ),
              )
            }
          >
            {fields.map((f) => (
              <option
                key={f}
                value={f}
                disabled={value.some((x, n) => n !== i && x.metric === f)}
              >
                {labels[f]}
              </option>
            ))}
          </select>
          <select
            className="rounded-md bg-gray-900 p-2"
            aria-label={`Ordem ${i + 1} ${title}`}
            value={c.direction}
            onChange={(e) =>
              onChange(
                value.map((x, n) =>
                  n === i
                    ? { ...x, direction: e.target.value as "min" | "max" }
                    : x,
                ),
              )
            }
          >
            <option value="min">Menor é melhor</option>
            <option value="max">Maior é melhor</option>
          </select>
          <button
            type="button"
            className={button}
            disabled={i === 0}
            onClick={() => {
              const a = [...value];
              [a[i - 1], a[i]] = [a[i], a[i - 1]];
              onChange(a);
            }}
            aria-label={`Subir critério ${i + 1}`}
          >
            ↑
          </button>
          <button
            type="button"
            className={button}
            disabled={i === value.length - 1}
            onClick={() => {
              const a = [...value];
              [a[i + 1], a[i]] = [a[i], a[i + 1]];
              onChange(a);
            }}
            aria-label={`Descer critério ${i + 1}`}
          >
            ↓
          </button>
          <button
            type="button"
            className={button}
            onClick={() => onChange(value.filter((_, n) => n !== i))}
          >
            Remover
          </button>
        </div>
      ))}
    </div>
  );
}
export function TestEditor({
  group,
  id,
  raw,
  onClose,
  onSaved,
}: {
  group: string;
  id?: string;
  raw?: RawTest;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [test, setTest] = useState(() => readInitial(raw));
  const [testGroup, setGroup] = useState(group);
  const [testId, setId] = useState(id ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fields: Metric[] = [
    ...(test.hasTime ? ["time" as const] : []),
    ...(test.hasReps ? ["reps" as const] : []),
    ...(test.hasWeight ? ["weight" as const] : []),
  ];
  const setRule = (patch: Partial<RankingConfig>) =>
    setTest((t) => ({ ...t, ranking: { ...t.ranking, ...patch } }));
  const setCompletion = (
    patch: Partial<NonNullable<RankingConfig["completion"]>>,
  ) =>
    setTest((t) => ({
      ...t,
      ranking: {
        ...t.ranking,
        completion: { ...t.ranking.completion!, ...patch },
      },
    }));
  async function submit(remove = false) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/tests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-p4-action": "session",
        },
        body: JSON.stringify({
          group: testGroup,
          id: testId,
          version: id ? (raw?._dashVersion ?? 0) : null,
          input: remove ? null : test,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.error || "Não foi possível salvar.");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  }
  function updateCategory(code: string, patch: Partial<Category>) {
    setTest((t) => ({
      ...t,
      categories: t.categories.map((c) =>
        c.value === code ? { ...c, ...patch } : c,
      ),
    }));
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="grid gap-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2>{id ? "Editar teste" : "Novo teste"}</h2>
          <p>Catálogo do aplicativo e regras do ranking</p>
        </div>
        <button type="button" className={button} onClick={onClose}>
          Voltar
        </button>
      </div>
      <article className="grid gap-4">
        <h3>Identificação</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <label>
            Grupo
            <select
              className={field}
              value={testGroup}
              disabled={!!id}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="test">P4 Sport</option>
              <option value="fast-test">Fast Test</option>
              <option value="power-test">Power Test</option>
            </select>
          </label>
          <label>
            Número do teste
            <input
              className={field}
              type="number"
              min="1"
              max="999"
              required
              disabled={!!id}
              value={testId}
              onChange={(e) => setId(e.target.value)}
            />
          </label>
        </div>
        <label>
          Descrição
          <textarea
            className={field}
            required
            maxLength={500}
            rows={3}
            value={test.description}
            onChange={(e) => setTest({ ...test, description: e.target.value })}
          />
        </label>
        <p className="text-sm text-gray-300">
          O grupo e o número identificam o histórico e não podem ser alterados
          após a criação.
        </p>
      </article>
      <article className="grid gap-4">
        <h3>Campos registrados no app</h3>
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["hasTime", "Tempo"],
              ["hasReps", "Repetições"],
              ["hasWeight", "Carga"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={test[key]}
                onChange={(e) => setTest({ ...test, [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label>
            Limite de tempo cadastrado (opcional)
            <input
              className={field}
              type="number"
              min="0"
              step="1"
              value={test.maxTime ?? ""}
              onChange={(e) =>
                setTest({
                  ...test,
                  maxTime:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </label>
          <label>
            Limite de repetições (opcional)
            <input
              className={field}
              type="number"
              min="0"
              step="1"
              value={test.maxReps ?? ""}
              onChange={(e) =>
                setTest({
                  ...test,
                  maxReps:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </label>
        </div>
        <p className="text-sm text-gray-300">
          Os limites são mantidos no cadastro. O app atual não os aplica
          automaticamente.
        </p>
      </article>
      <article className="grid gap-4">
        <h3>Categorias e cargas de referência</h3>
        <p>
          Quando há categorias, o app solicita sexo e usa as cargas abaixo como
          valores iniciais.
        </p>
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => {
            const chosen = test.categories.some((x) => x.value === c.code);
            return (
              <label key={c.code} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={chosen}
                  onChange={(e) =>
                    setTest((t) => ({
                      ...t,
                      categories: e.target.checked
                        ? [
                            ...t.categories,
                            {
                              key: c.label.replace(".0", ""),
                              name: c.label,
                              value: c.code,
                              man: 0,
                              woman: 0,
                            },
                          ]
                        : t.categories.filter((x) => x.value !== c.code),
                    }))
                  }
                />
                {c.label}
              </label>
            );
          })}
        </div>
        {test.categories.map((c, i) => (
          <div key={c.key} className="grid gap-3 md:grid-cols-3">
            <span className="self-center">{c.name}</span>
            <label>
              Masculino (kg)
              <input
                className={field}
                type="number"
                min="0"
                max="10000"
                step="any"
                value={c.man}
                onChange={(e) =>
                  updateCategory(c.value, { man: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Feminino (kg)
              <input
                className={field}
                type="number"
                min="0"
                max="10000"
                step="any"
                value={c.woman}
                onChange={(e) =>
                  updateCategory(c.value, { woman: Number(e.target.value) })
                }
              />
            </label>
          </div>
        ))}
        <p className="text-sm text-gray-300">
          Remover uma categoria preserva os registros antigos, mas eles deixam
          de aparecer nessa divisão.
        </p>
      </article>
      <article className="grid gap-4">
        <h3>Configuração do ranking</h3>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={test.ranking.enabled}
            onChange={(e) => setRule({ enabled: e.target.checked })}
          />
          Habilitar ranking para este teste
        </label>
        {test.ranking.enabled && (
          <>
            <div className="flex flex-wrap gap-5">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={test.ranking.divideCategory}
                  onChange={(e) =>
                    setRule({ divideCategory: e.target.checked })
                  }
                />
                Separar por categoria
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={test.ranking.divideGender}
                  onChange={(e) => setRule({ divideGender: e.target.checked })}
                />
                Separar por sexo
              </label>
            </div>
            {test.ranking.divideGender && !test.categories.length && (
              <p className="text-amber-300">
                O app só solicita sexo quando há categorias. Registros sem sexo
                ficam fora da divisão.
              </p>
            )}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={!!test.ranking.completion}
                onChange={(e) =>
                  setRule({
                    completion: e.target.checked
                      ? {
                          metric: fields[0] ?? "reps",
                          operator: "gte",
                          threshold: 1,
                          includeIncomplete: false,
                          incompleteCriteria: [],
                        }
                      : null,
                  })
                }
              />
              Usar condição de conclusão
            </label>
            {test.ranking.completion && (
              <div className="grid gap-3 rounded-lg border border-gray-600 p-4">
                <p>Quem concluiu fica à frente de quem não concluiu.</p>
                <div className="flex flex-wrap gap-2">
                  <select
                    className="rounded-md bg-gray-900 p-2"
                    aria-label="Métrica de conclusão"
                    value={test.ranking.completion.metric}
                    onChange={(e) =>
                      setCompletion({ metric: e.target.value as Metric })
                    }
                  >
                    {fields.map((f) => (
                      <option key={f} value={f}>
                        {labels[f]}
                        {f === "time" ? " (segundos)" : ""}
                      </option>
                    ))}
                  </select>
                  <select
                    className="rounded-md bg-gray-900 p-2"
                    aria-label="Comparação de conclusão"
                    value={test.ranking.completion.operator}
                    onChange={(e) =>
                      setCompletion({
                        operator: e.target.value as "gte" | "lte",
                      })
                    }
                  >
                    <option value="gte">maior ou igual a</option>
                    <option value="lte">menor ou igual a</option>
                  </select>
                  <input
                    className="w-28 rounded-md bg-gray-900 p-2"
                    aria-label="Meta de conclusão"
                    type="number"
                    min="0.01"
                    step="any"
                    value={test.ranking.completion.threshold}
                    onChange={(e) =>
                      setCompletion({ threshold: Number(e.target.value) })
                    }
                  />
                </div>
                <label className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={test.ranking.completion.includeIncomplete}
                    onChange={(e) =>
                      setCompletion({ includeIncomplete: e.target.checked })
                    }
                  />
                  Incluir quem não concluiu
                </label>
              </div>
            )}
            <Order
              title={
                test.ranking.completion
                  ? "Ordem de quem concluiu"
                  : "Ordem de classificação"
              }
              value={test.ranking.criteria}
              fields={fields}
              onChange={(items) => setRule({ criteria: items })}
            />
            {test.ranking.completion?.includeIncomplete && (
              <Order
                title="Ordem de quem não concluiu"
                value={test.ranking.completion.incompleteCriteria}
                fields={fields}
                onChange={(items) =>
                  setCompletion({ incompleteCriteria: items })
                }
              />
            )}
            <p className="text-sm text-gray-300">
              Após os critérios, empates usam a data mais antiga e um
              identificador estável. Dados ausentes ficam fora da classificação
              correspondente.
            </p>
          </>
        )}
      </article>
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-5 py-3 font-semibold text-gray-900"
        >
          {busy ? "Salvando…" : "Salvar teste"}
        </button>
        {id && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border border-red-500 px-5 py-3 text-red-300"
            onClick={() => {
              if (
                window.confirm(
                  "Excluir este teste do catálogo? Ele deixará de aparecer no app. O histórico dos alunos será preservado.",
                )
              )
                void submit(true);
            }}
          >
            Excluir teste
          </button>
        )}
      </div>
    </form>
  );
}
