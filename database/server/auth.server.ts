import { redirect } from "react-router";
import { getSession } from "./session.server";
import db from "@db/db.server";

export interface User {
  id: string;
  name: string;
  email: string;
  target_lang: string;
  phone_number: string | null;
  created_at: number;
}

export async function requireUser(request: Request): Promise<User> {
  const session = await getSession(request.headers.get("Cookie"));
  const userId = session.get("userId");

  if (!userId) {
    throw redirect("/login");
  }

  const user = db
    .prepare("SELECT id, name, email, target_lang, phone_number, created_at FROM users WHERE id = ?")
    .get(userId) as User | undefined;

  if (!user) {
    throw redirect("/login");
  }

  return user;
}

export async function getUser(request: Request): Promise<User | null> {
  try {
    return await requireUser(request);
  } catch {
    return null;
  }
}
