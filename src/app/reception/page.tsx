import { redirect } from "next/navigation";
import { getSessionUser, homeFor } from "@/lib/auth";
import { CLINIC_TODAY, clinicDateLabel } from "@/lib/clinic";
import { DOCTORS } from "@/lib/doctors";
import ReceptionApp from "@/components/ReceptionApp";

export const dynamic = "force-dynamic";

export default async function ReceptionPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "RECEPTION") redirect(homeFor(user.role));
  return <ReceptionApp userName={user.name} clinicDate={clinicDateLabel()} today={CLINIC_TODAY} doctors={DOCTORS.map((d) => ({ id: d.id, name: d.name }))} />;
}
