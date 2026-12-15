// Doctor schedule data. Also seeded into the DB; this module is the static source of truth
// so the scheduling engine never needs a round trip to know working hours.

export type DoctorKey = "nadia" | "kashif" | "amna";

export interface Doctor {
  id: number;
  key: DoctorKey;
  name: string;
  shortName: string;
  speciality: string;
  /** 1 = Monday ... 5 = Friday */
  days: number[];
  start: string; // "HH:MM"
  end: string; // "HH:MM" (closing time; last slot starts 30 min earlier)
  email: string;
}

export const DOCTORS: Doctor[] = [
  {
    id: 1,
    key: "nadia",
    name: "Dr. Nadia Rehman",
    shortName: "Dr. Nadia",
    speciality: "General Physician",
    days: [1, 2, 3, 4, 5],
    start: "10:00",
    end: "13:00",
    email: "nadia@shifacare.example",
  },
  {
    id: 2,
    key: "kashif",
    name: "Dr. Kashif Mir",
    shortName: "Dr. Kashif",
    speciality: "Dentist",
    days: [1, 3, 5],
    start: "15:00",
    end: "18:00",
    email: "kashif@shifacare.example",
  },
  {
    id: 3,
    key: "amna",
    name: "Dr. Amna Farooq",
    shortName: "Dr. Amna",
    speciality: "Paediatrician (children)",
    days: [2, 4],
    start: "11:00",
    end: "14:00",
    email: "amna@shifacare.example",
  },
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function doctorById(id: number): Doctor | undefined {
  return DOCTORS.find((d) => d.id === id);
}

export function doctorByKey(key: string): Doctor | undefined {
  return DOCTORS.find((d) => d.key === key);
}

export function doctorDaysLabel(d: Doctor): string {
  if (d.days.length === 5) return "Mon - Fri";
  return d.days.map((n) => DAY_NAMES[n]).join(", ");
}

export function doctorHoursLabel(d: Doctor): string {
  return `${doctorDaysLabel(d)}, ${d.start} - ${d.end}`;
}

export function doctorWorkDayNames(d: Doctor): string {
  const full = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return d.days.map((n) => full[n]).join(", ");
}
