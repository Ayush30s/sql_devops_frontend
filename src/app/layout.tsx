import type { Metadata, Viewport } from "next";
import { Chrome } from "@/components/chrome";
import { Preferences, ThemeScript } from "@/components/preferences";
import { api, ApiError } from "@/lib/api";
import { currentUser } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "DevOps SQL Academy",
  description: "Learn SQL and Linux by doing: real queries, a real shell, automatic verification.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

interface Prefs {
  profile: { theme: "SYSTEM" | "LIGHT" | "DARK"; focusMode: boolean; editorFontSize: number };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser().catch((err) => {
    // The API being down should not blank the whole app; the page below says so instead.
    if (err instanceof ApiError) return null;
    throw err;
  });
  const prefs = user ? await api<Prefs>("/api/profile").catch(() => null) : null;
  const profile = prefs?.profile;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <Preferences theme={profile?.theme ?? "SYSTEM"} focusMode={profile?.focusMode ?? false} editorFontSize={profile?.editorFontSize ?? 15} />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Chrome user={user}>{children}</Chrome>
      </body>
    </html>
  );
}
