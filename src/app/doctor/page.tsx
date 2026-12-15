import { redirect } from "next/navigation";
import { getSessionUser, homeFor } from "@/lib/auth";
import { clinicDateLabel } from "@/lib/clinic";
import DoctorApp from "@/components/DoctorApp";

export const dynamic = "force-dynamic";

export default async function DoctorPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "DOCTOR") redirect(homeFor(user.role));
  return <DoctorApp userName={user.name} clinicDate={clinicDateLabel()} />;
}
