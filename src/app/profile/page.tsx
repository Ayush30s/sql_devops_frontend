import type { SessionUser } from "@/lib/types";
import { ProfileForm } from "@/components/profile-form";
import { apiOrLogin } from "@/lib/api";

interface Profile {
  bio: string;
  timezone: string;
  theme: "SYSTEM" | "LIGHT" | "DARK";
  editorFontSize: number;
  focusMode: boolean;
  onLeaderboard: boolean;
}

export const metadata = { title: "Profile · DevOps SQL Academy" };

export default async function ProfilePage() {
  const { user, profile } = await apiOrLogin<{ user: SessionUser; profile: Profile }>("/api/profile", "/profile");

  return (
    <div className="reading-column mx-auto max-w-2xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
      <p className="mt-1.5 text-sm text-ink-soft">{user.email}</p>
      <ProfileForm
        name={user.name}
        bio={profile.bio}
        timezone={profile.timezone}
        theme={profile.theme}
        editorFontSize={profile.editorFontSize}
        focusMode={profile.focusMode}
        onLeaderboard={profile.onLeaderboard}
      />
    </div>
  );
}
