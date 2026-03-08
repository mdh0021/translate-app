import { Form, redirect, useNavigation } from "react-router";
import { useEffect, useRef } from "react";
import type { Route } from "./+types/messages.$conversationId";
import { requireUser } from "@server/auth.server";
import db from "@db/db.server";
import { nanoid } from "nanoid";
import { translate } from "@server/translation.server";
import { sendSMS } from "@server/sms.server";
import { MessageBubble } from "~/frontend/components/messages/MessageBubble";

interface ConversationRow {
  id: string;
  recipient_phone: string;
  contact_name: string | null;
  carrier: string | null;
  user_id: string;
}

interface MessageRow {
  id: string;
  direction: "outgoing" | "incoming";
  body_en: string;
  body_translated: string | null;
  target_lang: string;
  sent_at: number;
}

export function meta({ data }: Route.MetaArgs) {
  const name = data?.conversation?.contact_name ?? data?.conversation?.recipient_phone ?? "Conversation";
  return [{ title: `${name} — LinguaText` }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);

  const conversation = db
    .prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?")
    .get(params.conversationId, user.id) as ConversationRow | undefined;

  if (!conversation) throw redirect("/messages");

  const messages = db
    .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY sent_at ASC")
    .all(conversation.id) as MessageRow[];

  return { conversation, messages, targetLang: user.target_lang };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);

  const conversation = db
    .prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?")
    .get(params.conversationId, user.id) as ConversationRow | undefined;

  if (!conversation) throw redirect("/messages");

  const form = await request.formData();
  const body = String(form.get("body") ?? "").trim();

  if (!body) return null;

  // Translate the message
  const { translatedText } = await translate(body, user.target_lang);

  // Save to DB
  const id = nanoid();
  db.prepare(
    `INSERT INTO messages (id, conversation_id, direction, body_en, body_translated, target_lang, sent_at)
     VALUES (?, ?, 'outgoing', ?, ?, ?, ?)`
  ).run(id, conversation.id, body, translatedText, user.target_lang, Date.now());

  // Send SMS via email-to-SMS gateway — shows sender's name to recipient
  await sendSMS(conversation.recipient_phone, body, conversation.carrier, user.name);

  return null;
}

export default function ConversationThread({ loaderData }: Route.ComponentProps) {
  const { conversation, messages, targetLang } = loaderData;
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";
  const bottomRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Clear form after submit
  useEffect(() => {
    if (navigation.state === "idle") {
      formRef.current?.reset();
    }
  }, [navigation.state]);

  const displayName = conversation.contact_name ?? conversation.recipient_phone;

  return (
    <div className="flex flex-col h-full">
      {/* Thread header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm">{displayName}</p>
          <p className="text-xs text-gray-400">{conversation.recipient_phone}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-gray-400">Send a message to get started</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              direction={msg.direction}
              bodyEn={msg.body_en}
              bodyTranslated={msg.body_translated}
              targetLang={msg.target_lang ?? targetLang}
              sentAt={msg.sent_at}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Message input */}
      <div className="px-4 py-4 border-t border-gray-200 bg-white">
        <Form ref={formRef} method="post" className="flex items-end gap-2">
          <textarea
            name="body"
            rows={1}
            placeholder="Type a message..."
            required
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className="flex-1 resize-none border border-gray-300 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 max-h-32"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-10 h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-full flex items-center justify-center transition-colors shrink-0"
          >
            {submitting ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </Form>
        <p className="text-xs text-gray-400 mt-2 text-center">
          Translations shown in {targetLang.toUpperCase()} below each message
        </p>
      </div>
    </div>
  );
}
