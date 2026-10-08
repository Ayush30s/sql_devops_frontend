import type { DatasetSchema } from "@/lib/types";
import { Playground } from "@/components/playground";
import { apiOrLogin } from "@/lib/api";

export const metadata = { title: "SQL playground · DevOps SQL Academy" };

export default async function PlaygroundPage() {
  const { datasets } = await apiOrLogin<{ datasets: DatasetSchema[] }>("/api/datasets", "/playground");

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">SQL playground</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Every run gets a fresh copy of the dataset in an isolated schema, as a restricted role, with a {}
        few seconds of execution time. Break things freely.
      </p>
      <div className="mt-6">
        <Playground datasets={datasets} />
      </div>
    </div>
  );
}
