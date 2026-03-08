import { Form, redirect, useActionData, useNavigation } from "react-router";
import type { Route } from "./+types/settings";
import { requireUser } from "@server/auth.server";
import db from "@db/db.server";
import { LanguageSelect } from "~/frontend/components/auth/LanguageSelect";
import { getLangLabel } from "~/shared/languages";

export function meta() {
  return [{ title: "Settings — LinguaText" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  return { user };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "update_language") {
    const target_lang = String(form.get("target_lang") ?? "es");
    db.prepare("UPDATE users SET target_lang = ? WHERE id = ?").run(target_lang, user.id);
    return { success: `Language updated to ${getLangLabel(target_lang)}` };
  }

  if (intent === "update_profile") {
    const name = String(form.get("name") ?? "").trim();
    const phone_number = String(form.get("phone_number") ?? "").trim() || null;
    if (!name) return { error: "Name is required." };
    db.prepare("UPDATE users SET name = ?, phone_number = ? WHERE id = ?").run(name, phone_number, user.id);
    return { success: "Profile updated." };
  }

  return null;
}

export default function Settings({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";

  return (
    <div className="flex-1 overflow-y-auto p-8 max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>

      {actionData?.success && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3">
          {actionData.success}
        </div>
      )}
      {actionData?.error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {actionData.error}
        </div>
      )}

      {/* Profile */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Profile</h2>
        <Form method="post" className="space-y-4">
          <input type="hidden" name="intent" value="update_profile" />
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              id="name"
              name="name"
              type="text"
              defaultValue={user.name}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 mb-1">
              Your phone number <span className="text-gray-400 font-normal">(for sending SMS)</span>
            </label>
            <input
              id="phone_number"
              name="phone_number"
              type="tel"
              defaultValue={user.phone_number ?? ""}
              placeholder="+1 555 000 0000"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <p className="text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              {user.email}
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
          >
            {submitting ? "Saving..." : "Save profile"}
          </button>
        </Form>
      </section>

      {/* Language */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Translation Language</h2>
        <Form method="post" className="space-y-4">
          <input type="hidden" name="intent" value="update_language" />
          <LanguageSelect defaultValue={user.target_lang} label="Language I'm learning" />
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
          >
            {submitting ? "Saving..." : "Save language"}
          </button>
        </Form>
      </section>
    </div>
  );
}
