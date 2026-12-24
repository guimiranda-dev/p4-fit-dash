"use client";
import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  CalendarDays,
  ChevronRight,
  X,
  Flag,
  Trash2,
} from "lucide-react";
import {
  transitionEdition,
  listEditions,
  saveEdition,
  type Summary,
} from "@/app/editions";
import {
  localDay,
  status,
  settings,
  type Settings,
} from "@/lib/performance-week";
const zone = "America/Sao_Paulo";
const blank = { name: "", start: "", end: "", zone };
const format = (date: string) => date.split("-").reverse().join("/");
const duration = (s: Settings) =>
  (Date.parse(s.end) - Date.parse(s.start)) / 86400000 + 1;
import { action, samples } from "@/lib/week-demo";
import { Board } from "./week-board";
const stateOf = (e: Summary) => status({ ...e, participants: {} });
const primary =
  "inline-flex gap-2 justify-center items-center bg-primary text-gray-900 rounded-lg px-4 py-3 font-semibold disabled:opacity-50";
export default function Editions({
  preview,
  id,
}: {
  preview: boolean;
  id: string;
}) {
  const [filter, setFilter] = useState("Todas");
  const [search, setSearch] = useState("");
  const [selected, select] = useState<Summary | null>();
  const [notice, setNotice] = useState("");
  const [demo, setDemo] = useState(samples);
  const query = useQuery({
    queryKey: ["editions"],
    queryFn: () => listEditions(),
    enabled: !preview,
    refetchInterval: 30000,
    retry: false,
    gcTime: 0,
  });
  const all = preview ? demo : (query.data ?? []);
  const viewing = all.find((e) => e.started && e.id === id);
  const visible = all
    .filter(
      (e) =>
        (filter === "Todas" || stateOf(e) === filter) &&
        e.name.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => b.start.localeCompare(a.start));
  async function transition() {
    if (!selected) return "Selecione uma edição.";
    const mode = selected.started ? "finish" : "start";
    if (preview) {
      const stamp = { by: "Prévia", at: Date.now() };
      setDemo(
        demo.map((e) =>
          e.id === selected.id
            ? { ...e, [mode === "start" ? "started" : "ended"]: stamp }
            : e,
        ),
      );
    } else {
      const result = await transitionEdition(
        selected.id,
        selected.version,
        mode,
      );
      await query.refetch();
      if (result.error) return result.error;
    }
    select(undefined);
    setFilter("Todas");
    setSearch("");
    setNotice(
      mode === "start"
        ? "Competição publicada e iniciada."
        : "Competição encerrada.",
    );
    return "";
  }
  async function save(data: Settings | null) {
    if (preview) {
      if (!selected && data)
        setDemo([
          { ...data, id: crypto.randomUUID(), created: action, version: 1 },
          ...demo,
        ]);
      else
        setDemo(
          demo.flatMap((e) =>
            e.id !== selected?.id ? [e] : data ? [{ ...e, ...data }] : [],
          ),
        );
    } else {
      const result = await saveEdition(data, selected?.id, selected?.version);
      if (result.error) return result.error;
      await query.refetch();
    }
    setNotice(
      !data
        ? "Rascunho excluído."
        : selected
          ? "Alterações salvas."
          : "Rascunho criado.",
    );
    select(undefined);
    setFilter("Todas");
    setSearch("");
    return "";
  }
  return (
    <>
      {viewing ? (
        <>
          <a className="text-primary w-fit" href="#performance-week">
            ← Todas as competições
          </a>
          <Board
            edition={viewing}
            preview={preview}
            manage={() => select(viewing)}
          />
        </>
      ) : (
        <>
          <div className="row flex-wrap gap-3">
            <div className="flex flex-wrap gap-2">
              {["Todas", "Rascunho", "Em andamento", "Encerrada"].map(
                (label) => (
                  <button
                    key={label}
                    aria-pressed={filter === label}
                    onClick={() => setFilter(label)}
                    className="rounded-lg bg-gray-800 px-3 py-3 aria-pressed:text-primary aria-pressed:ring-1 ring-primary"
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
            <button className={primary} onClick={() => select(null)}>
              <Plus size={18} />
              Nova competição
            </button>
          </div>
          {notice && <div role="status">{notice}</div>}
          <article>
            <div className="row flex-wrap gap-3 mb-5">
              <h2>Competições</h2>
              <input
                type="search"
                aria-label="Buscar competição"
                placeholder="Buscar competição"
                className="rounded-lg bg-gray-900 px-4 py-3 max-w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!preview && query.isPending ? (
              <p>Carregando competições…</p>
            ) : !preview && query.isError ? (
              <p role="alert">
                Não foi possível consultar as competições.{" "}
                <button
                  className="text-primary"
                  onClick={() => query.refetch()}
                >
                  Tentar novamente
                </button>
              </p>
            ) : visible.length ? (
              visible.map((e) => (
                <div
                  key={e.id}
                  className="flex flex-wrap items-center border-t border-gray-600"
                >
                  <button
                    onClick={() => select(e)}
                    className="flex items-center gap-4 text-left py-5 flex-1 min-w-[200px] hover:bg-gray-700"
                  >
                    <CalendarDays
                      className="hidden sm:block text-primary"
                      size={25}
                    />
                    <div className="flex-1 min-w-0 flex flex-wrap gap-3 items-center justify-between">
                      <div className="wrap-anywhere">
                        <b className="text-base">{e.name}</b>
                        <p>
                          {format(e.start)} a {format(e.end)} · {duration(e)}{" "}
                          dias
                        </p>
                      </div>
                      <span
                        className={
                          e.ended
                            ? "text-gray-300"
                            : e.started
                              ? "text-green-300"
                              : "text-primary"
                        }
                      >
                        {stateOf(e)}
                      </span>
                    </div>
                    <ChevronRight size={18} />
                  </button>
                  {e.started && (
                    <a
                      className="text-primary font-semibold p-3"
                      href={"#performance-week/" + e.id}
                    >
                      {e.ended ? "Resultado final" : "Ver ranking"}
                    </a>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <Flag className="mx-auto mb-4 text-primary" />
                <h2>
                  {all.length
                    ? "Nenhuma competição encontrada"
                    : "Nenhuma competição cadastrada"}
                </h2>
                <p>
                  {all.length
                    ? "Revise os filtros ou a busca."
                    : "Crie a primeira edição e defina o período da competição."}
                </p>
              </div>
            )}
          </article>
        </>
      )}
      {selected !== undefined && (
        <Editor
          transition={transition}
          hasActive={all.some((e) => e.started && !e.ended)}
          edition={selected}
          close={() => select(undefined)}
          save={save}
        />
      )}
    </>
  );
}
function Editor({
  transition,
  hasActive,
  edition,
  close,
  save,
}: {
  transition: () => Promise<string>;
  hasActive: boolean;
  edition: Summary | null;
  close: () => void;
  save: (d: Settings | null) => Promise<string>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [form, set] = useState<Settings>(edition ?? blank);
  const [remove, confirm] = useState(false);
  const [busy, pending] = useState(false);
  const [error, report] = useState("");
  const locked = !!edition?.started || !!edition?.ended;
  const [confirming, ask] = useState(false);
  const today = edition ? localDay(edition.zone, Date.now()) : "";
  const disabledReason =
    !edition || locked
      ? ""
      : hasActive
        ? "Encerre a competição em andamento antes de publicar outra."
        : today < edition.start
          ? "Publicação disponível a partir de " + format(edition.start) + "."
          : today > edition.end
            ? "O período terminou. Ajuste as datas para publicar."
            : Object.keys(blank).some(
                  (k) =>
                    form[k as keyof Settings] !== edition[k as keyof Settings],
                )
              ? "Salve as alterações antes de publicar."
              : "";
  async function apply() {
    pending(true);
    try {
      report(await transition());
    } catch {
      report(
        "Não foi possível confirmar a operação. Atualize a lista antes de tentar novamente.",
      );
    } finally {
      pending(false);
    }
  }
  const days = duration(form);
  async function submit() {
    if (busy || locked) return;
    if (!remove) {
      try {
        settings(form);
      } catch {
        report("Informe um nome e uma data final posterior à inicial.");
        return;
      }
    }
    pending(true);
    try {
      report(await save(remove ? null : form));
    } catch {
      report("Falha ao salvar. Confira a conexão e atualize a lista.");
    } finally {
      pending(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="editor-title"
      className="m-auto p-6 bg-gray-800 text-white w-[min(94vw,520px)] rounded-xl backdrop:bg-black/70"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row mb-6">
        <h2 id="editor-title">
          {confirming
            ? locked
              ? "Encerrar competição"
              : "Publicar e iniciar"
            : remove
              ? "Excluir rascunho"
              : locked
                ? "Detalhes da competição"
                : edition
                  ? "Editar rascunho"
                  : "Nova competição"}
        </h2>
        <button aria-label="Fechar" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      {confirming && edition ? (
        <div>
          <b className="wrap-anywhere">{edition.name}</b>
          <p>
            {format(edition.start)} a {format(edition.end)} · {edition.zone}
          </p>
          <p>
            {locked
              ? "O encerramento é definitivo. A edição ficará disponível somente para consulta."
              : "A competição começa agora para todos os alunos. As datas e o nome ficarão bloqueados. O app atual ainda não recebe esta edição."}
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap justify-end gap-4 mt-6">
            <button
              disabled={busy}
              onClick={() => {
                ask(false);
                report("");
              }}
            >
              Cancelar
            </button>
            <button disabled={busy} className={primary} onClick={apply}>
              {busy
                ? "Aguarde…"
                : locked
                  ? "Confirmar encerramento"
                  : "Confirmar publicação"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {remove ? (
              <p className="wrap-anywhere">
                Excluir “{edition?.name}”? Essa ação é permanente.
              </p>
            ) : (
              <fieldset
                disabled={busy || locked}
                className="grid gap-4 min-w-0"
              >
                {(["name", "start", "end"] as const).map((k) => (
                  <label key={k} className="grid gap-2 min-w-0">
                    {
                      {
                        name: "Nome da competição",
                        start: "Data de início",
                        end: "Data de fim",
                      }[k]
                    }
                    <input
                      className="rounded-lg bg-gray-900 p-3 min-w-0 w-full"
                      required
                      maxLength={100}
                      type={k === "name" ? "text" : "date"}
                      value={form[k]}
                      onChange={(e) => set({ ...form, [k]: e.target.value })}
                    />
                  </label>
                ))}
                <label className="grid gap-2 min-w-0">
                  Fuso horário
                  <select
                    className="min-w-0 px-3"
                    style={{ appearance: "auto" }}
                    value={form.zone}
                    onChange={(e) => set({ ...form, zone: e.target.value })}
                  >
                    {Intl.supportedValuesOf("timeZone").map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
                </label>
                <div className="bg-gray-900 p-4 rounded-lg">
                  <b>
                    5 metas diárias
                    {days > 1
                      ? " · " + days + " dias · até " + days * 5 + " pontos"
                      : ""}
                  </b>
                  <p>
                    Exercício físico, 2 L de água, zero frituras, zero
                    refrigerantes e zero doces.
                  </p>
                </div>
              </fieldset>
            )}
            {error && (
              <p role="alert" className="text-red-300">
                {error}
              </p>
            )}
            {!locked && (
              <div className="flex flex-wrap gap-4 mt-6 justify-end items-center">
                {edition && !remove && (
                  <button
                    type="button"
                    className="mr-auto text-red-300 inline-flex gap-2"
                    disabled={busy}
                    onClick={() => {
                      report("");
                      confirm(true);
                    }}
                  >
                    <Trash2 size={16} />
                    Excluir
                  </button>
                )}
                <button
                  disabled={busy}
                  type="button"
                  onClick={() => (remove ? confirm(false) : close())}
                >
                  Cancelar
                </button>
                <button
                  disabled={busy}
                  className={
                    remove ? "rounded-lg p-3 bg-red-700 text-white" : primary
                  }
                  type="submit"
                >
                  {busy
                    ? "Salvando…"
                    : remove
                      ? "Confirmar exclusão"
                      : edition
                        ? "Salvar alterações"
                        : "Criar rascunho"}
                </button>
              </div>
            )}
          </form>
          {edition && !remove && (
            <div className="mt-5 border-t border-gray-600 pt-4">
              {[edition.started, edition.ended].map(
                (event, i) =>
                  event && (
                    <p key={i} className="wrap-anywhere">
                      {i ? "Encerrada" : "Iniciada"} em{" "}
                      {new Date(event.at).toLocaleString("pt-BR", {
                        timeZone: edition.zone,
                      })}{" "}
                      por {event.by}
                    </p>
                  ),
              )}
              {disabledReason && <p>{disabledReason}</p>}
              {!edition.ended && (
                <button
                  disabled={busy || !!disabledReason}
                  className={primary + " w-full mt-3"}
                  onClick={() => {
                    report("");
                    ask(true);
                  }}
                >
                  {locked ? "Encerrar competição" : "Publicar e iniciar"}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
