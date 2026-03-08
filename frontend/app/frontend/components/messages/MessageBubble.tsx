interface MessageBubbleProps {
  direction: "outgoing" | "incoming";
  bodyEn: string;
  bodyTranslated: string | null;
  targetLang: string;
  sentAt: number;
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MessageBubble({
  direction,
  bodyEn,
  bodyTranslated,
  targetLang,
  sentAt,
}: MessageBubbleProps) {
  const isOutgoing = direction === "outgoing";

  return (
    <div className={`flex ${isOutgoing ? "justify-end" : "justify-start"} mb-3`}>
      <div className={`max-w-xs sm:max-w-sm lg:max-w-md ${isOutgoing ? "items-end" : "items-start"} flex flex-col`}>
        <div
          className={`rounded-2xl px-4 py-2.5 ${
            isOutgoing
              ? "bg-blue-600 text-white rounded-br-sm"
              : "bg-white border border-gray-200 text-gray-900 rounded-bl-sm"
          }`}
        >
          {/* Original English */}
          <p className="text-sm leading-relaxed">{bodyEn}</p>

          {/* Translation */}
          {bodyTranslated && bodyTranslated !== bodyEn && (
            <div className={`mt-2 pt-2 border-t ${isOutgoing ? "border-blue-500" : "border-gray-100"}`}>
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                    isOutgoing ? "bg-blue-500 text-blue-100" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {targetLang.toUpperCase()}
                </span>
              </div>
              <p className={`text-sm italic leading-relaxed ${isOutgoing ? "text-blue-100" : "text-gray-500"}`}>
                {bodyTranslated}
              </p>
            </div>
          )}
        </div>
        <span className="text-[11px] text-gray-400 mt-1 px-1">{formatTime(sentAt)}</span>
      </div>
    </div>
  );
}
