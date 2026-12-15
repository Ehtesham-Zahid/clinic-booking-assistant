import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { sql } from "./db";

export type Role = "PATIENT" | "RECEPTION" | "DOCTOR";

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  doctorId: number | null;
}

const COOKIE = "shifacare_session";

function secret() {
  return new TextEncoder().encode(process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me");
}

export function homeFor(role: Role) {
  return role === "RECEPTION" ? "/reception" : role === "DOCTOR" ? "/doctor" : "/patient";
}

export async function login(email: string, password: string): Promise<SessionUser | null> {
  const rows = await sql`SELECT id, email, name, role, doctor_id, password_hash FROM users WHERE email = ${email.trim().toLowerCase()}`;
  const u = rows[0];
  if (!u) return null;
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) return null;
  const user: SessionUser = { id: u.id, email: u.email, name: u.name, role: u.role, doctorId: u.doctor_id };
  const token = await new SignJWT({ uid: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return user;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

/** Reads the signed cookie and loads the user fresh from the DB (never trusts client-sent identity). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!uid) return null;
    const rows = await sql`SELECT id, email, name, role, doctor_id FROM users WHERE id = ${uid}`;
    const u = rows[0];
    if (!u) return null;
    return { id: u.id, email: u.email, name: u.name, role: u.role, doctorId: u.doctor_id };
  } catch {
    return null;
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Please log in.");
  if (role && user.role !== role) throw new HttpError(403, "You don't have access to this.");
  return user;
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
  console.error(err);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
