import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Create account · DevOps SQL Academy" };

export default async function RegisterPage() {
  if (await currentUser()) redirect("/");
  return <AuthForm mode="register" />;
}
