import { currentAdmin, listStudents } from "@/lib/admin";
export async function GET() {
  if (!(await currentAdmin())) return new Response(null, { status: 401 });
  try {
    return Response.json(await listStudents(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
