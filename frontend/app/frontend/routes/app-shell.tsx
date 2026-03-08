import { Outlet } from "react-router";
import type { Route } from "./+types/app-shell";
import { requireUser } from "@server/auth.server";
import { Sidebar } from "~/frontend/components/layout/Sidebar";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  return { user };
}

export default function AppShell({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar user={user} />
      <main className="flex-1 overflow-hidden flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
