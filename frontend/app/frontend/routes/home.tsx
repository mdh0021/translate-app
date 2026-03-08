import { redirect } from "react-router";
import type { Route } from "./+types/home";
import { getSession } from "@server/session.server";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getSession(request.headers.get("Cookie"));
  if (session.get("userId")) {
    throw redirect("/messages");
  }
  throw redirect("/login");
}

export default function Home() {
  return null;
}
