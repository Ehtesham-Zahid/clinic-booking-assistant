import { getSessionUser, homeFor } from "@/lib/auth";
import { clinicDateLabel } from "@/lib/clinic";
import { DOCTORS, doctorHoursLabel } from "@/lib/doctors";
import Landing from "@/components/Landing";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  const doctors = DOCTORS.map((d) => ({ name: d.name, shortName: d.shortName, speciality: d.speciality, hours: doctorHoursLabel(d), days: d.days, start: d.start, end: d.end }));
  return <Landing user={user ? { name: user.name, home: homeFor(user.role) } : null} clinicDate={clinicDateLabel()} doctors={doctors} />;
}
