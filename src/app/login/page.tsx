import { redirect } from "next/navigation";
import { getSessionUser, homeFor } from "@/lib/auth";
import { clinicDateLabel } from "@/lib/clinic";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(homeFor(user.role));
  return <LoginForm clinicDate={clinicDateLabel()} />;
}
