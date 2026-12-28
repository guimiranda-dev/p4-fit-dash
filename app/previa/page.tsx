import { notFound } from "next/navigation";
import Dashboard from "@/components/dashboard";
export default function Preview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Dashboard
      tests={["test", "fast-test", "power-test"].flatMap((group) =>
        ["1", "2"].map((id) => ({
          group,
          id,
          categories: ["ch", "ch1", "pw", "pw1", "fit"],
        })),
      )}
    />
  );
}
