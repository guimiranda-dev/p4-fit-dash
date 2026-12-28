import type { Database } from "firebase-admin/database";
import { validKey, validateTest, type TestInput } from "./test-config.ts";
export async function mutateTestInDatabase(
  db: Database,
  group: string,
  id: string,
  input: TestInput | null,
  version: number | null,
) {
  if (!validKey(group, id)) throw Error("Identificador inválido.");
  if (input) input = validateTest(input);
  if (version === null && input) {
    const histories = await db.ref("p4-fit/conditioning").get();
    if (
      Object.values(histories.val() ?? {}).some(
        (u) => !!(u as Record<string, Record<string, unknown>>)?.[group]?.[id],
      )
    )
      throw Error(
        "Este número já possui histórico. Escolha outro identificador.",
      );
  }
  let conflict = false;
  const target = db.ref(`exercises/${group}/${id}`);
  // Uma escuta ativa mantém o valor atual no cache da SDK durante a transação.
  // Sem ela, o primeiro callback pode receber null mesmo quando o nó existe.
  const listener = () => {};
  target.on("value", listener);
  await target.once("value");
  let result;
  try {
    result = await target.transaction(
      (current) => {
        if (
          version === null
            ? current !== null
            : !current || (current._dashVersion ?? 0) !== version
        ) {
          conflict = true;
          return;
        }
        if (!input) return null;
        const mapped = Object.fromEntries(
          input.categories.map((c) => [
            c.key,
            {
              ...(current?.categories?.[c.key] ?? {}),
              name: c.name,
              value: c.value,
              man: c.man,
              woman: c.woman,
            },
          ]),
        );
        const next = {
          ...(current ?? {}),
          description: input.description.trim(),
          hasTime: input.hasTime,
          hasReps: input.hasReps,
          hasWeight: input.hasWeight,
          rankingConfig: input.ranking,
          _dashVersion: (version ?? 0) + 1,
        };
        if (input.maxTime === null) delete next.maxTime;
        else next.maxTime = input.maxTime;
        if (input.maxReps === null) delete next.maxReps;
        else next.maxReps = input.maxReps;
        if (input.categories.length) next.categories = mapped;
        else delete next.categories;
        return next;
      },
      undefined,
      false,
    );
  } finally {
    target.off("value", listener);
  }
  if (conflict || !result.committed)
    throw Error("Este teste mudou ou já existe. Atualize e tente novamente.");
}
