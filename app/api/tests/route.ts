import { currentAdmin, catalog, readTest, mutateTest } from "@/lib/admin";
import { sameOrigin } from "@/lib/access";
import { validKey, type TestInput } from "@/lib/test-config";
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  if (!(await currentAdmin()))
    return new Response(null, { status: 401, headers });
  const q = new URL(request.url).searchParams,
    group = q.get("group"),
    id = q.get("id");
  try {
    if (group && id) {
      if (!validKey(group, id))
        return new Response(null, { status: 400, headers });
      const data = await readTest(group, id);
      return data
        ? Response.json(data, { headers })
        : new Response(null, { status: 404, headers });
    }
    return Response.json(await catalog(), { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403, headers });
  if (!(await currentAdmin()))
    return new Response(null, { status: 401, headers });
  let data: {
    group: string;
    id: string;
    input: TestInput | null;
    version: number | null;
  };
  try {
    const text = await request.text();
    if (text.length > 65536)
      return new Response(null, { status: 413, headers });
    data = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400, headers });
  }
  if (
    !data ||
    typeof data.group !== "string" ||
    typeof data.id !== "string" ||
    !validKey(data.group, data.id) ||
    (data.input === null && data.version === null) ||
    !(
      data.version === null ||
      (Number.isSafeInteger(data.version) && data.version >= 0)
    ) ||
    !(
      data.input === null ||
      (typeof data.input === "object" && !Array.isArray(data.input))
    )
  )
    return new Response(null, { status: 400, headers });
  try {
    await mutateTest(data.group, data.id, data.input, data.version);
    return Response.json({ ok: true }, { headers });
  } catch (e) {
    const known = [
      "Identificador inválido.",
      "Informe uma descrição de até 500 caracteres.",
      "Campos inválidos.",
      "Limite inválido.",
      "Categorias inválidas.",
      "Confira as categorias e cargas.",
      "Configuração de ranking inválida.",
      "Defina critérios válidos e categorias para as divisões.",
      "Confira a condição de conclusão e os critérios para quem não concluiu.",
      "Este número já possui histórico. Escolha outro identificador.",
      "Este teste mudou ou já existe. Atualize e tente novamente.",
    ];
    const message =
      e instanceof Error && known.includes(e.message) ? e.message : null;
    return Response.json(
      { error: message ?? "Não foi possível salvar. Tente novamente." },
      { status: message ? 400 : 503, headers },
    );
  }
}
