import { editionsCollection, mobileIdentity } from "@/lib/admin";
import { activeEdition, saveMark, validChange } from "@/lib/mobile-edition";

const headers = { "Cache-Control": "private, no-store" };
async function identity(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return { status: 401, uid: null };
  try {
    const uid = await mobileIdentity(token);
    return { status: uid ? 200 : 403, uid };
  } catch (error) {
    const code = (error as { code?: string })?.code;
    return {
      status: [
        "auth/argument-error",
        "auth/id-token-expired",
        "auth/id-token-revoked",
        "auth/invalid-id-token",
        "auth/user-disabled",
        "auth/user-not-found",
      ].includes(code ?? "")
        ? 401
        : 503,
      uid: null,
    };
  }
}
export async function GET(request: Request) {
  const { uid, status } = await identity(request);
  if (!uid) return new Response(null, { status, headers });
  try {
    return Response.json(await activeEdition(editionsCollection(), uid), {
      headers,
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
export async function PUT(request: Request) {
  const { uid, status } = await identity(request);
  if (!uid) return new Response(null, { status, headers });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400, headers });
  }
  if (!validChange(body)) return new Response(null, { status: 400, headers });
  try {
    return new Response(null, {
      status: (await saveMark(editionsCollection(), uid, body)) ? 204 : 409,
      headers,
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
