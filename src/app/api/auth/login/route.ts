import { login, homeFor } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "");
  const password = String(body.password ?? "");
  if (!email || !password) return Response.json({ error: "Please enter your email and password." }, { status: 400 });
  try {
    const user = await login(email, password);
    if (!user) return Response.json({ error: "Wrong email or password." }, { status: 401 });
    return Response.json({ user, redirect: homeFor(user.role) });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Login is unavailable right now (database error). Please try again." }, { status: 500 });
  }
}
