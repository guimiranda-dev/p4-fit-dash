export const categories = [
  { code: "ch", label: "Challenge" },
  { code: "ch1", label: "Challenge 1.0" },
  { code: "pw", label: "Power" },
  { code: "pw1", label: "Power 1.0" },
  { code: "fit", label: "Fitness" },
] as const;
export type Metric = "time" | "reps" | "weight";
export type Criterion = { metric: Metric; direction: "min" | "max" };
export type RankingConfig = {
  enabled: boolean;
  divideCategory: boolean;
  divideGender: boolean;
  criteria: Criterion[];
  completion: null | {
    metric: Metric;
    operator: "gte" | "lte";
    threshold: number;
    includeIncomplete: boolean;
    incompleteCriteria: Criterion[];
  };
};
export type Category = {
  key: string;
  name: string;
  value: string;
  man: number;
  woman: number;
};
export type TestInput = {
  description: string;
  hasTime: boolean;
  hasReps: boolean;
  hasWeight: boolean;
  maxTime: number | null;
  maxReps: number | null;
  categories: Category[];
  ranking: RankingConfig;
};
const metrics = ["time", "reps", "weight"];
const groups = ["test", "fast-test", "power-test"];
export function validKey(group: string, id: string) {
  return groups.includes(group) && /^(?:[1-9]\d{0,2})$/.test(id);
}
export function validateTest(v: TestInput) {
  if (
    !v ||
    typeof v.description !== "string" ||
    !v.description.trim() ||
    v.description.length > 500
  )
    throw Error("Informe uma descrição de até 500 caracteres.");
  for (const k of ["hasTime", "hasReps", "hasWeight"] as const)
    if (typeof v[k] !== "boolean") throw Error("Campos inválidos.");
  for (const n of [v.maxTime, v.maxReps])
    if (n !== null && (!Number.isSafeInteger(n) || n < 0 || n > 100000))
      throw Error("Limite inválido.");
  if (!Array.isArray(v.categories) || v.categories.length > 5)
    throw Error("Categorias inválidas.");
  const seen = new Set<string>();
  const keys = new Set<string>();
  for (const c of v.categories) {
    if (
      !c ||
      typeof c.key !== "string" ||
      !c.key ||
      /[.#$\[\]/]/.test(c.key) ||
      c.key.length > 80 ||
      !categories.some((x) => x.code === c.value) ||
      seen.has(c.value) ||
      keys.has(c.key) ||
      typeof c.name !== "string" ||
      !c.name.trim() ||
      c.name.length > 80 ||
      ![c.man, c.woman].every(
        (x) =>
          typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 10000,
      )
    )
      throw Error("Confira as categorias e cargas.");
    seen.add(c.value);
    keys.add(c.key);
  }
  const r = v.ranking;
  if (
    !r ||
    typeof r.enabled !== "boolean" ||
    typeof r.divideCategory !== "boolean" ||
    typeof r.divideGender !== "boolean"
  )
    throw Error("Configuração de ranking inválida.");
  const allowed = (m: Metric) =>
    m === "time" ? v.hasTime : m === "reps" ? v.hasReps : v.hasWeight;
  const validCriteria = (list: Criterion[]) =>
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= 3 &&
    list.every(
      (x) =>
        x &&
        metrics.includes(x.metric) &&
        ["min", "max"].includes(x.direction) &&
        allowed(x.metric),
    ) &&
    new Set(list.map((x) => x.metric)).size === list.length;
  if (
    r.enabled &&
    (!validCriteria(r.criteria) || (r.divideCategory && !v.categories.length))
  )
    throw Error("Defina critérios válidos e categorias para as divisões.");
  if (
    r.enabled &&
    r.completion &&
    (!metrics.includes(r.completion.metric) ||
      !allowed(r.completion.metric) ||
      !["gte", "lte"].includes(r.completion.operator) ||
      !Number.isFinite(r.completion.threshold) ||
      r.completion.threshold <= 0 ||
      typeof r.completion.includeIncomplete !== "boolean" ||
      (r.completion.includeIncomplete &&
        !validCriteria(r.completion.incompleteCriteria)))
  )
    throw Error(
      "Confira a condição de conclusão e os critérios para quem não concluiu.",
    );
  return {
    description: v.description.trim(),
    hasTime: v.hasTime,
    hasReps: v.hasReps,
    hasWeight: v.hasWeight,
    maxTime: v.maxTime,
    maxReps: v.maxReps,
    categories: v.categories.map(({ key, name, value, man, woman }) => ({
      key,
      name: name.trim(),
      value,
      man,
      woman,
    })),
    ranking: r.enabled
      ? {
          enabled: true,
          divideCategory: r.divideCategory,
          divideGender: r.divideGender,
          criteria: r.criteria.map(({ metric, direction }) => ({
            metric,
            direction,
          })),
          completion: r.completion
            ? {
                metric: r.completion.metric,
                operator: r.completion.operator,
                threshold: r.completion.threshold,
                includeIncomplete: r.completion.includeIncomplete,
                incompleteCriteria: r.completion.includeIncomplete
                  ? r.completion.incompleteCriteria.map(
                      ({ metric, direction }) => ({ metric, direction }),
                    )
                  : [],
              }
            : null,
        }
      : {
          enabled: false,
          divideCategory: false,
          divideGender: false,
          criteria: [],
          completion: null,
        },
  } satisfies TestInput;
}
