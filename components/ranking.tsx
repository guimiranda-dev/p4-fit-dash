"use client";
import { useState } from "react";
import { ChevronRight, ArrowLeft } from "lucide-react";
const groups: Record<string, string> = {
  test: "P4 Sport",
  "fast-test": "Fast Test",
  "power-test": "Power Test",
};
export type Test = { group: string; id: string };
const categories = [
  "Challenge",
  "Challenge 1.0",
  "Power",
  "Power 1.0",
  "Fitness",
];
const divisions = [
  ["Lucas Rocha", "Pedro Nunes", "Felipe Dias", "Rafael Mendes", "Bruno Ramos"],
  ["Ana Martins", "Beatriz Lima", "Joana Silva", "Marina Costa", "Maria Luz"],
];
export default function Ranking({ tests }: { tests: Test[] | null }) {
  const [selected, setSelected] = useState<Test>();
  const [category, setCategory] = useState(0);
  if (!tests?.length)
    return (
      <article>
        {tests
          ? "Nenhum teste cadastrado."
          : "Catálogo indisponível. Verifique o acesso ao Realtime Database."}
      </article>
    );
  if (!selected)
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {Object.entries(groups).map(([key, name]) => (
          <article key={key}>
            <h2 className="mb-4">{name}</h2>
            {tests
              .filter((t) => t.group === key)
              .map((t) => (
                <button
                  className="row w-full py-4 border-t border-gray-600 hover:text-primary"
                  key={t.id}
                  onClick={() => {
                    setSelected(t);
                    setCategory(0);
                  }}
                >
                  {name} {t.id}.0
                  <ChevronRight size={16} />
                </button>
              ))}
          </article>
        ))}
      </div>
    );
  return (
    <>
      <button
        className="flex gap-2 items-center text-primary w-fit"
        onClick={() => setSelected(undefined)}
      >
        <ArrowLeft size={16} />
        Todos os testes
      </button>
      <article>
        <h2>
          {groups[selected.group]} {selected.id}.0
        </h2>
        <p>Top 5 histórico · Exemplo com dados simulados</p>
        <div className="flex flex-wrap gap-2 mt-5">
          {categories.map((label, i) => (
            <button
              key={label}
              aria-pressed={i === category}
              onClick={() => setCategory(i)}
              className="px-4 py-3 rounded-md bg-gray-700 aria-pressed:bg-primary aria-pressed:text-gray-900 font-semibold"
            >
              {label}
            </button>
          ))}
        </div>
      </article>
      <div className="grid md:grid-cols-2 gap-4">
        {divisions.map((names, d) => (
          <article key={d}>
            <h2>{d ? "Feminino" : "Masculino"}</h2>
            <p>{categories[category]}</p>
            {names.map((_, i) => {
              const offset =
                category +
                Number(selected.id) +
                Object.keys(groups).indexOf(selected.group);
              return (
                <div key={i} className="row border-t border-gray-600 mt-4 pt-4">
                  <span>
                    <b className="text-primary mr-3">{i + 1}º</b>
                    {names[(offset + i) % 5]}
                  </span>
                  <b>
                    {selected.group === "fast-test"
                      ? "01:" + String(10 + offset + 3 * i + d).padStart(2, "0")
                      : 36 - offset - 2 * i - d + " rep."}
                  </b>
                </div>
              );
            })}
          </article>
        ))}
      </div>
    </>
  );
}
