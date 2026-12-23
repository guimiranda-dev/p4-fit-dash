import { NextResponse } from "next/server";
import { issue, cookieName, ttl } from "@/lib/admin";
import { sameOrigin } from "@/lib/access";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return new Response(null, { status: 401 });
  try {
    const value = await issue(token);
    if (!value) return new Response(null, { status: 403 });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(cookieName, value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: new URL(request.url).protocol === "https:",
      maxAge: ttl,
    });
    return res;
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.error("Firebase session", code ?? "configuration");
    return new Response(null, {
      status: [
        "auth/argument-error",
        "auth/id-token-expired",
        "auth/id-token-revoked",
        "auth/user-disabled",
      ].includes(code ?? "")
        ? 401
        : 503,
    });
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(cookieName);
  return res;
}
