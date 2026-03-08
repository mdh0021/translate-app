import { Form, Link, redirect, useActionData, useNavigation } from "react-router";
import { useState } from "react";
import type { Route } from "./+types/messages";
import { requireUser } from "@server/auth.server";
import db from "@db/db.server";
import { nanoid } from "nanoid";
import { CARRIERS } from "~/shared/carriers";

interface Conversation {
  id: string;
  recipient_phone: string;
  contact_name: string | null;
  created_at: number;
  last_message: string | null;
  last_sent_at: number | null;
}

export function meta() {
  return [{ title: "Messages — LinguaText" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);

  const conversations = db.prepare(`
    SELECT c.id, c.recipient_phone, c.contact_name, c.created_at,
           m.body_en as last_message, m.sent_at as last_sent_at
    FROM conversations c
    LEFT JOIN messages m ON m.id = (
      SELECT id FROM messages WHERE conversation_id = c.id ORDER BY sent_at DESC LIMIT 1
    )
    WHERE c.user_id = ?
    ORDER BY COALESCE(m.sent_at, c.created_at) DESC
  `).all(user.id) as Conversation[];

  return { conversations };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const recipient_phone = String(form.get("recipient_phone") ?? "").trim();
  const contact_name = String(form.get("contact_name") ?? "").trim() || null;
  const carrier = String(form.get("carrier") ?? "").trim() || null;

  if (!recipient_phone) {
    return { error: "Phone number is required." };
  }

  // Check if conversation already exists
  const existing = db
    .prepare("SELECT id FROM conversations WHERE user_id = ? AND recipient_phone = ?")
    .get(user.id, recipient_phone) as { id: string } | undefined;

  if (existing) {
    throw redirect(`/messages/${existing.id}`);
  }

  const id = nanoid();
  db.prepare(
    "INSERT INTO conversations (id, user_id, recipient_phone, contact_name, carrier, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, user.id, recipient_phone, contact_name, carrier, Date.now());

  throw redirect(`/messages/${id}`);
}

function formatTime(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function Messages({ loaderData }: Route.ComponentProps) {
  const { conversations } = loaderData;
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [showCompose, setShowCompose] = useState(false);
  const submitting = navigation.state === "submitting";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">Messages</h1>
        <button
          onClick={() => setShowCompose(true)}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-3 py-1.5 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-8">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-gray-600 font-medium mb-1">No conversations yet</p>
            <p className="text-sm text-gray-400">Start a new message to begin learning</p>
          </div>
        ) : (
          conversations.map((conv) => (
            <Link
              key={conv.id}
              to={`/messages/${conv.id}`}
              className="flex items-center gap-3 px-6 py-4 hover:bg-gray-50 border-b border-gray-100 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm shrink-0">
                {(conv.contact_name ?? conv.recipient_phone).charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <p className="font-medium text-gray-900 truncate text-sm">
                    {conv.contact_name ?? conv.recipient_phone}
                  </p>
                  {conv.last_sent_at && (
                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                      {formatTime(conv.last_sent_at)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 truncate">
                  {conv.last_message ?? "No messages yet"}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Compose modal */}
      {showCompose && (
        <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">New Message</h2>
              <button
                onClick={() => setShowCompose(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <Form method="post" className="space-y-4">
              {actionData?.error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {actionData.error}
                </div>
              )}
              <div>
                <label htmlFor="recipient_phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone number
                </label>
                <input
                  id="recipient_phone"
                  name="recipient_phone"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="contact_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  id="contact_name"
                  name="contact_name"
                  type="text"
                  placeholder="Contact name"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="carrier" className="block text-sm font-medium text-gray-700 mb-1">
                  Carrier <span className="text-gray-400 font-normal">(for SMS delivery)</span>
                </label>
                <select
                  id="carrier"
                  name="carrier"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select carrier...</option>
                  {Object.entries(CARRIERS).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="flex-1 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg px-4 py-2 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
                >
                  {submitting ? "Creating..." : "Start conversation"}
                </button>
              </div>
            </Form>
          </div>
        </div>
      )}
    </div>
  );
}
