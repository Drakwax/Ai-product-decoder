import { X, DownloadSimple, Trash, Tag, ShieldCheck, CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useState, useRef, useEffect } from "react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ContentViewer({ item, onClose, onDelete }) {
  const [fullData, setFullData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [decoding, setDecoding] = useState(false);
  const [decodeResult, setDecodeResult] = useState(null);
  const audioRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const fetchFull = async () => {
      try {
        const res = await fetch(`${API}/content/${item.id}`);
        const data = await res.json();
        setFullData(data);
      } catch (e) {
        console.error("Error fetching content:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchFull();
  }, [item.id]);

  const handleDownload = () => {
    window.open(`${API}/content/${item.id}/download`, "_blank");
  };

  const handleDelete = async () => {
    try {
      await fetch(`${API}/content/${item.id}`, { method: "DELETE" });
      if (onDelete) onDelete(item.id);
      onClose();
    } catch (e) {
      console.error("Delete error:", e);
    }
  };

  const handleDecode = async () => {
    setDecoding(true);
    setDecodeResult(null);
    try {
      const res = await fetch(`${API}/decode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content_id: item.id }),
      });
      if (!res.ok) throw new Error("Decode failed");
      const data = await res.json();
      setDecodeResult(data);
    } catch (e) {
      console.error("Decode error:", e);
      setDecodeResult({ decode_report: "Decode failed: " + e.message });
    } finally {
      setDecoding(false);
    }
  };

  const getDataUrl = () => {
    if (!fullData?.data) return null;
    return `data:${fullData.mime_type};base64,${fullData.data}`;
  };

  return (
    <div
      data-testid="content-viewer-overlay"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        data-testid="content-viewer-modal"
        className="relative w-full max-w-4xl max-h-[90vh] bg-[#0A0A0A] border border-zinc-800 overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex-1 min-w-0">
            <h3
              className="text-sm font-bold text-white truncate"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              {item.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                {item.content_type}
              </span>
              <span className="text-[10px] text-zinc-600">|</span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                {item.source}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Button
              data-testid="viewer-decode-btn"
              variant="outline"
              size="sm"
              onClick={handleDecode}
              disabled={decoding}
              className="h-8 px-3 bg-transparent border-emerald-800/50 text-emerald-400 hover:bg-emerald-900/20 rounded-sm"
            >
              {decoding ? (
                <CircleNotch size={14} className="animate-spin" />
              ) : (
                <>
                  <ShieldCheck size={14} className="mr-1" />
                  Decode
                </>
              )}
            </Button>
            <Button
              data-testid="viewer-download-btn"
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="h-8 px-3 bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white rounded-sm"
            >
              <DownloadSimple size={14} className="mr-1" />
              Export
            </Button>
            <Button
              data-testid="viewer-delete-btn"
              variant="outline"
              size="sm"
              onClick={handleDelete}
              className="h-8 px-3 bg-transparent border-red-900/50 text-red-400 hover:bg-red-900/20 rounded-sm"
            >
              <Trash size={14} />
            </Button>
            <Button
              data-testid="viewer-close-btn"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-sm"
            >
              <X size={16} />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center min-h-[300px]">
          {loading ? (
            <div className="text-zinc-500 text-sm animate-pulse-glow">Loading...</div>
          ) : (
            <>
              {item.content_type === "image" && fullData?.data && (
                <img
                  data-testid="viewer-image"
                  src={getDataUrl()}
                  alt={item.name}
                  className="max-w-full max-h-[60vh] object-contain"
                />
              )}
              {item.content_type === "audio" && fullData?.data && (
                <div className="w-full max-w-md">
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-sm">
                    <p className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-4">Audio Player</p>
                    <audio
                      ref={audioRef}
                      data-testid="viewer-audio"
                      controls
                      className="w-full"
                      src={getDataUrl()}
                    />
                  </div>
                </div>
              )}
              {item.content_type === "video" && fullData?.data && (
                <video
                  ref={videoRef}
                  data-testid="viewer-video"
                  controls
                  className="max-w-full max-h-[60vh]"
                  src={getDataUrl()}
                />
              )}
              {item.content_type === "text" && fullData?.data && (
                <div className="w-full max-h-[60vh] overflow-auto">
                  <pre
                    data-testid="viewer-text"
                    className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed p-4 bg-zinc-900 border border-zinc-800 rounded-sm"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {atob(fullData.data)}
                  </pre>
                </div>
              )}
              {!fullData?.data && (
                <p className="text-zinc-500 text-sm">No preview available</p>
              )}
            </>
          )}
        </div>

        {/* Footer with tags/prompt */}
        {(item.prompt || (item.tags && item.tags.length > 0)) && (
          <div className="p-4 border-t border-zinc-800">
            {item.prompt && (
              <p className="text-xs text-zinc-500 mb-2">
                <span className="text-zinc-600">Prompt:</span> {item.prompt}
              </p>
            )}
            {item.tags && item.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag size={12} className="text-zinc-600" />
                {item.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="text-[10px] uppercase tracking-[0.15em] px-2 py-0.5 bg-zinc-800 text-zinc-400 border border-zinc-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Decode Result */}
        {(decoding || decodeResult) && (
          <div className="border-t border-emerald-800/30 bg-[#050505]">
            <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
              <ShieldCheck size={14} weight="bold" className="text-emerald-400" />
              <span
                className="text-[10px] uppercase tracking-[0.2em] font-medium text-emerald-400"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Decode Report
              </span>
            </div>
            <div className="p-4 max-h-[200px] overflow-auto">
              {decoding ? (
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <CircleNotch size={14} className="animate-spin text-emerald-400" />
                  <span className="animate-pulse-glow" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Decoding hidden data...
                  </span>
                </div>
              ) : decodeResult ? (
                <div className="space-y-2">
                  {decodeResult.signatures && decodeResult.signatures.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap mb-2">
                      {decodeResult.signatures.map((sig, i) => (
                        <span key={i} className="text-[9px] px-2 py-0.5 bg-emerald-900/20 text-emerald-400 border border-emerald-800/50">
                          {sig}
                        </span>
                      ))}
                    </div>
                  )}
                  <pre
                    data-testid="decode-result-text"
                    className="text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {decodeResult.decode_report}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
