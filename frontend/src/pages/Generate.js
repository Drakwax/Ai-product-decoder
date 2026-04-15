import { useState } from "react";
import { Lightning, Image, Sparkle, CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Generate() {
  const [imagePrompt, setImagePrompt] = useState("");
  const [researchQuery, setResearchQuery] = useState("");
  const [generatingImage, setGeneratingImage] = useState(false);
  const [generatingResearch, setGeneratingResearch] = useState(false);
  const [imageResult, setImageResult] = useState(null);
  const [researchResult, setResearchResult] = useState(null);

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    setGeneratingImage(true);
    setImageResult(null);
    try {
      const res = await fetch(`${API}/generate/image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: imagePrompt }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Generation failed");
      }
      const data = await res.json();
      setImageResult(data);
      toast.success("Image generated and saved to gallery");
    } catch (e) {
      toast.error(e.message || "Image generation failed");
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleResearch = async () => {
    if (!researchQuery.trim()) return;
    setGeneratingResearch(true);
    setResearchResult(null);
    try {
      const res = await fetch(`${API}/generate/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: researchQuery }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Research failed");
      }
      const data = await res.json();
      setResearchResult(data);
      toast.success("Research completed and saved");
    } catch (e) {
      toast.error(e.message || "Research failed");
    } finally {
      setGeneratingResearch(false);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-8" data-testid="generate-page">
      <div className="mb-8">
        <h1
          className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-white"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          Generate
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Create AI-generated content using OpenAI
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Image Generation */}
        <div className="border border-zinc-800 bg-[#0A0A0A]">
          <div className="p-4 border-b border-zinc-800 flex items-center gap-2">
            <Image size={16} weight="bold" className="text-blue-400" />
            <span
              className="text-xs uppercase tracking-[0.2em] font-medium text-white"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              Image Generation
            </span>
            <span className="text-[9px] px-1.5 py-0.5 bg-blue-900/30 text-blue-400 border border-blue-800/50 ml-auto">
              GPT IMAGE 1
            </span>
          </div>
          <div className="p-4 space-y-4">
            <Textarea
              data-testid="image-prompt-input"
              placeholder="Describe the image you want to generate..."
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              className="min-h-[100px] bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 rounded-sm resize-none focus:border-zinc-600 focus:ring-0"
            />
            <Button
              data-testid="generate-image-btn"
              onClick={handleGenerateImage}
              disabled={!imagePrompt.trim() || generatingImage}
              className="w-full h-10 bg-white text-black font-medium hover:bg-zinc-200 rounded-sm disabled:opacity-40"
            >
              {generatingImage ? (
                <span className="flex items-center gap-2">
                  <CircleNotch size={14} className="animate-spin" />
                  Generating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lightning size={14} weight="bold" />
                  Generate Image
                </span>
              )}
            </Button>

            {/* Image Result */}
            {generatingImage && (
              <div className="border border-zinc-800 bg-zinc-900 p-6 flex items-center justify-center min-h-[200px]">
                <div className="text-center">
                  <CircleNotch size={32} className="animate-spin text-blue-400 mx-auto mb-3" />
                  <p className="text-xs text-zinc-500 animate-pulse-glow">Processing with AI...</p>
                </div>
              </div>
            )}
            {imageResult && imageResult.items && imageResult.items.length > 0 && (
              <div className="space-y-3">
                {imageResult.items.map((item) => (
                  <div key={item.id} className="border border-zinc-800 bg-zinc-900 overflow-hidden">
                    {item.data && (
                      <img
                        data-testid="generated-image-preview"
                        src={`data:${item.mime_type};base64,${item.data}`}
                        alt={item.name}
                        className="w-full object-contain max-h-[400px]"
                      />
                    )}
                    <div className="p-3 border-t border-zinc-800">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                        Saved to Gallery
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Research / Text Generation */}
        <div className="border border-zinc-800 bg-[#0A0A0A]">
          <div className="p-4 border-b border-zinc-800 flex items-center gap-2">
            <Sparkle size={16} weight="bold" className="text-emerald-400" />
            <span
              className="text-xs uppercase tracking-[0.2em] font-medium text-white"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              AI Research
            </span>
            <span className="text-[9px] px-1.5 py-0.5 bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 ml-auto">
              GPT-5.2
            </span>
          </div>
          <div className="p-4 space-y-4">
            <Textarea
              data-testid="research-query-input"
              placeholder="What AI topic do you want to research? (e.g., 'best AI image generators 2025')"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              className="min-h-[100px] bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 rounded-sm resize-none focus:border-zinc-600 focus:ring-0"
            />
            <Button
              data-testid="generate-research-btn"
              onClick={handleResearch}
              disabled={!researchQuery.trim() || generatingResearch}
              className="w-full h-10 bg-white text-black font-medium hover:bg-zinc-200 rounded-sm disabled:opacity-40"
            >
              {generatingResearch ? (
                <span className="flex items-center gap-2">
                  <CircleNotch size={14} className="animate-spin" />
                  Researching...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkle size={14} weight="bold" />
                  Research Topic
                </span>
              )}
            </Button>

            {/* Research Result */}
            {generatingResearch && (
              <div className="border border-zinc-800 bg-zinc-900 p-6 flex items-center justify-center min-h-[200px]">
                <div className="text-center">
                  <CircleNotch size={32} className="animate-spin text-emerald-400 mx-auto mb-3" />
                  <p className="text-xs text-zinc-500 animate-pulse-glow">Researching with AI...</p>
                </div>
              </div>
            )}
            {researchResult && (
              <div className="border border-zinc-800 bg-zinc-900 overflow-hidden">
                <div className="p-4 max-h-[400px] overflow-auto">
                  <pre
                    data-testid="research-result-text"
                    className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed"
                    style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}
                  >
                    {researchResult.text}
                  </pre>
                </div>
                <div className="p-3 border-t border-zinc-800">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                    Saved to Gallery
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
