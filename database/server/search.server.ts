export interface SearchResult {
  title: string;
  snippet: string;
  translatedSnippet: string;
  url: string;
}

interface DDGTopic {
  Text?: string;
  FirstURL?: string;
  Result?: string;
  Name?: string;
  Topics?: DDGTopic[];
}

export async function searchDuckDuckGo(query: string): Promise<{ title: string; snippet: string; url: string }[]> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;

  const res = await fetch(url, {
    headers: { "User-Agent": "TranslateApp/1.0" },
  });

  if (!res.ok) throw new Error(`DuckDuckGo HTTP ${res.status}`);

  const data = (await res.json()) as {
    Heading?: string;
    AbstractText?: string;
    AbstractURL?: string;
    RelatedTopics?: DDGTopic[];
  };

  const results: { title: string; snippet: string; url: string }[] = [];

  // Abstract (top result)
  if (data.AbstractText && data.AbstractURL) {
    results.push({
      title: data.Heading ?? query,
      snippet: data.AbstractText,
      url: data.AbstractURL,
    });
  }

  // Related topics
  const topics = data.RelatedTopics ?? [];
  for (const topic of topics) {
    if (results.length >= 10) break;

    if (topic.Text && topic.FirstURL) {
      results.push({
        title: topic.Text.split(" - ")[0] ?? topic.Text,
        snippet: topic.Text,
        url: topic.FirstURL,
      });
    } else if (topic.Topics) {
      for (const sub of topic.Topics) {
        if (results.length >= 10) break;
        if (sub.Text && sub.FirstURL) {
          results.push({
            title: sub.Text.split(" - ")[0] ?? sub.Text,
            snippet: sub.Text,
            url: sub.FirstURL,
          });
        }
      }
    }
  }

  return results;
}
