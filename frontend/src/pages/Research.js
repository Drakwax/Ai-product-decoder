import { useState } from "react";
import { MagnifyingGlass, ArrowSquareOut, CircleNotch, Globe, Tag } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Research() {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [tools, setTools] = useState([]);
  const [searchDone, setSearchDone] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setTools([]);
    setSearchDone(false);
    try {
      const res = await fetch(`${API}/research/search?query=${encodeURIComponent(query)}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Search failed");
      }
      const data = await res.json();
      setTools(data.tools || []);
      setSearchDone(true);
      toast.success(`Found ${(data.tools || []).length} AI tools`);
    } catch (e) {
      toast.error(e.message || "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleLaunch = (url) => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      toast.info("No URL available for this tool");
    }
  };

  const categoryColors = {
    image: "text-blue-400 border-blue-800/50 bg-blue-900/20",
    audio: "text-amber-400 border-amber-800/50 bg-amber-900/20",
    video: "text-purple-400 border-purple-800/50 bg-purple-900/20",
    text: "text-emerald-400 border-emerald-800/50 bg-emerald-900/20",
    multi: "text-pink-400 border-pink-800/50 bg-pink-900/20",
  };

  return (
    <div className="min-h-screen p-6 md:p-8" data-testid="research-page">
      <div className="mb-8">
        <h1
          className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-white"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          Research
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Discover AI tools, software, and hidden programs inside AI products
        </p>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2 mb-8">
        <div className="flex-1 relative">
          <MagnifyingGlass
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600"
          />
          <Input
            data-testid="research-search-input"
            type="text"
            placeholder="Search AI tools and software... (e.g., 'AI music generators', 'video editing AI')"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-10 h-10 bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 rounded-sm focus:border-zinc-600 focus:ring-0"
          />
        </div>
        <Button
          data-testid="research-search-btn"
          onClick={handleSearch}
          disabled={!query.trim() || searching}
          className="h-10 px-6 bg-white text-black font-medium hover:bg-zinc-200 rounded-sm disabled:opacity-40"
        >
          {searching ? (
            <CircleNotch size={14} className="animate-spin" />
          ) : (
            "Search"
          )}
        </Button>
      </div>

      {/* Loading state */}
      {searching && (
        <div className="border border-zinc-800 bg-[#0A0A0A] p-12 flex items-center justify-center">
          <div className="text-center">
            <CircleNotch size={40} className="animate-spin text-zinc-500 mx-auto mb-4" />
            <p
              className="text-xs text-zinc-500 uppercase tracking-[0.2em] animate-pulse-glow"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Searching AI ecosystem...
            </p>
          </div>
        </div>
      )}

      {/* Results */}
      {!searching && searchDone && tools.length === 0 && (
        <div className="border border-zinc-800 bg-[#0A0A0A] p-12 text-center">
          <Globe size={40} weight="thin" className="text-zinc-700 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">No tools found for this query</p>
        </div>
      )}

      {!searching && tools.length > 0 && (
        <div className="space-y-3">
          <p
            className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 mb-4"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            {tools.length} programs found
          </p>
          {tools.map((tool, i) => (
            <div
              key={i}
              data-testid={`ai-tool-${i}`}
              className="border border-zinc-800 bg-[#0A0A0A] hover:border-zinc-600 transition-all duration-200 animate-fade-in"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="p-4 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3
                      className="text-sm font-bold text-white"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
                    >
                      {tool.name}
                    </h3>
                    {tool.category && (
                      <span
                        className={`text-[9px] uppercase tracking-[0.15em] px-2 py-0.5 border ${
                          categoryColors[tool.category] || categoryColors.text
                        }`}
                      >
                        {tool.category}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-2">
                    {tool.description}
                  </p>
                  {tool.features && tool.features.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Tag size={10} className="text-zinc-600" />
                      {tool.features.slice(0, 4).map((feat, j) => (
                        <span
                          key={j}
                          className="text-[9px] px-1.5 py-0.5 bg-zinc-800 text-zinc-500 border border-zinc-700"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  data-testid={`launch-tool-${i}`}
                  variant="outline"
                  size="sm"
                  onClick={() => handleLaunch(tool.url)}
                  className="shrink-0 h-8 px-3 bg-transparent border-zinc-700 text-zinc-300 hover:bg-white hover:text-black hover:border-white rounded-sm transition-all"
                >
                  <ArrowSquareOut size={14} className="mr-1" />
                  Launch
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Initial state */}
      {!searching && !searchDone && (
        <div className="border border-zinc-800 bg-[#0A0A0A] p-12 text-center">
          <MagnifyingGlass size={40} weight="thin" className="text-zinc-700 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">
            Search for AI tools, programs, and software
          </p>
          <p className="text-xs text-zinc-600 mt-1">
            Discover hidden AI capabilities across products
          </p>
          <div className="flex items-center justify-center gap-2 mt-6 flex-wrap">
            {["AI image generators", "Music AI tools", "Video AI software", "Text AI programs"].map((suggestion) => (
              <button
                key={suggestion}
                data-testid={`suggestion-${suggestion.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => { setQuery(suggestion); }}
                className="text-[10px] uppercase tracking-[0.15em] px-3 py-1.5 border border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-600 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
