import { currentAdmin, studentHistory } from "@/lib/admin";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  if (!(await currentAdmin())) return new Response(null, { status: 401 });
  try {
    const rows = await studentHistory((await params).uid);
    if (!rows) return new Response(null, { status: 404 });
    return Response.json(rows, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return new Response(null, {
      status:
        (error as { code?: string }).code === "auth/user-not-found" ? 404 : 503,
    });
  }
}
