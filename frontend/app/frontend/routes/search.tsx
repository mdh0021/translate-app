import { Form, useNavigation } from "react-router";
import type { Route } from "./+types/search";
import { requireUser } from "@server/auth.server";
import { searchDuckDuckGo } from "@server/search.server";
import { translate } from "@server/translation.server";
import { getLangLabel } from "~/shared/languages";

export function meta() {
  return [{ title: "Search — LinguaText" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() ?? "";

  if (!query) return { query: "", results: [], targetLang: user.target_lang };

  const rawResults = await searchDuckDuckGo(query).catch(() => []);

  // Translate snippets in parallel (cap at 8)
  const limited = rawResults.slice(0, 8);
  const results = await Promise.all(
    limited.map(async (r) => {
      const { translatedText } = await translate(r.snippet, user.target_lang);
      return { ...r, translatedSnippet: translatedText };
    })
  );

  return { query, results, targetLang: user.target_lang };
}

export default function Search({ loaderData }: Route.ComponentProps) {
  const { query, results, targetLang } = loaderData;
  const navigation = useNavigation();
  const searching = navigation.state === "loading";

  return (
    <div className="flex flex-col h-full">
      {/* Search header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-semibold text-gray-900 mb-3">Search</h1>
        <Form method="get" className="flex gap-2">
          <input
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Search anything..."
            autoComplete="off"
            className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={searching}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl px-4 py-2 transition-colors"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </Form>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {!query && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-gray-600 font-medium mb-1">Search the web</p>
            <p className="text-sm text-gray-400">Results will show in English + {getLangLabel(targetLang)}</p>
          </div>
        )}

        {query && results.length === 0 && !searching && (
          <div className="text-center py-16">
            <p className="text-gray-500">No results found for &ldquo;{query}&rdquo;</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
              Results · translations in {getLangLabel(targetLang)}
            </p>
            {results.map((result, i) => (
              <a
                key={i}
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <p className="text-xs text-green-700 truncate mb-1">{result.url}</p>
                <h3 className="text-sm font-semibold text-blue-700 hover:underline mb-2 line-clamp-2">
                  {result.title}
                </h3>

                {/* English snippet */}
                <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">{result.snippet}</p>

                {/* Translated snippet */}
                {result.translatedSnippet && result.translatedSnippet !== result.snippet && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">
                        {targetLang.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 italic leading-relaxed line-clamp-3">
                      {result.translatedSnippet}
                    </p>
                  </div>
                )}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
