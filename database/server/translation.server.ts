interface TranslationResult {
  translatedText: string;
  error?: string;
}

export async function translate(
  text: string,
  targetLang: string
): Promise<TranslationResult> {
  if (!text.trim()) return { translatedText: "" };

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;

    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    // Response is a nested array: [ [ ["translated", "original", ...], ... ], ... ]
    const data = (await res.json()) as Array<Array<Array<string>>>;

    const translatedText = data[0]
      .map((chunk) => chunk[0])
      .filter(Boolean)
      .join("");

    console.log("[translation]", { text, targetLang, result: translatedText });

    return { translatedText };
  } catch (err) {
    console.error("[translation] error:", err);
    return { translatedText: text, error: "Translation unavailable" };
  }
}
