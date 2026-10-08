import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { TerminalPanel } from "@/components/terminal-panel";

export const metadata = { title: "Linux terminal · DevOps SQL Academy" };

export default async function TerminalPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/terminal");

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">Linux terminal</h1>
      <p className="mt-1 text-sm text-ink-soft">
        A simulated Ubuntu 24.04 server (<code className="rounded bg-surface-2 px-1 text-xs">ip-10-0-1-23</code>) with nginx, a Node app, logs, users,
        services and a mocked AWS CLI. It runs in a sandbox: nothing here touches your computer.
      </p>
      <div className="mt-6">
        <TerminalPanel />
      </div>
    </div>
  );
}
