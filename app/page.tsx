import { currentAdmin, catalog } from "@/lib/admin";
import { Login } from "@/components/login";
import Dashboard from "@/components/dashboard";
export default async function Page() {
  const email = await currentAdmin();
  if (!email) return <Login />;
  const tests = await catalog().catch(() => null);
  return <Dashboard email={email} tests={tests} />;
}
