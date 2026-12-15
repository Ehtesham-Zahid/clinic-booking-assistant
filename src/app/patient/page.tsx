import { redirect } from "next/navigation";
import { getSessionUser, homeFor } from "@/lib/auth";
import { clinicDateLabel } from "@/lib/clinic";
import { DOCTORS, doctorHoursLabel } from "@/lib/doctors";
import PatientApp from "@/components/PatientApp";

export const dynamic = "force-dynamic";

export default async function PatientPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "PATIENT") redirect(homeFor(user.role));
  const doctors = DOCTORS.map((d) => ({ name: d.name, speciality: d.speciality, hours: doctorHoursLabel(d) }));
  return <PatientApp userName={user.name} clinicDate={clinicDateLabel()} doctors={doctors} />;
}
