import { useState, useEffect, useCallback } from "react";
import { ShieldCheck, Upload, CircleNotch, FileMagnifyingGlass, Binary, ArrowRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Decoder() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [decoding, setDecoding] = useState(false);
  const [decodeResult, setDecodeResult] = useState(null);
  const [uploadDecoding, setUploadDecoding] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/content`);
      const data = await res.json();
      setItems(data.items || []);
    } catch (e) {
      toast.error("Failed to load content");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleDecode = async (itemId) => {
    setDecoding(true);
    setDecodeResult(null);
    setSelectedItem(itemId);
    try {
      const res = await fetch(`${API}/decode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content_id: itemId }),
      });
      if (!res.ok) throw new Error("Decode failed");
      const data = await res.json();
      setDecodeResult(data);
      toast.success("Decode complete");
    } catch (e) {
      toast.error(e.message || "Decode failed");
    } finally {
      setDecoding(false);
    }
  };

  const handleUploadDecode = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large (max 10MB)");
      return;
    }
    setUploadDecoding(true);
    setDecodeResult(null);
    setSelectedItem(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const b64 = reader.result.split(",")[1];
        const ctype = file.type.startsWith("image") ? "image"
          : file.type.startsWith("audio") ? "audio"
          : file.type.startsWith("video") ? "video" : "text";
        const res = await fetch(`${API}/decode`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            raw_data: b64,
            content_type: ctype,
            filename: file.name
          }),
        });
        if (!res.ok) throw new Error("Decode failed");
        const data = await res.json();
        setDecodeResult(data);
        toast.success("File decoded");
        setUploadDecoding(false);
      };
      reader.readAsDataURL(file);
    } catch (e) {
      toast.error(e.message || "Decode failed");
      setUploadDecoding(false);
    }
    e.target.value = "";
  };

  const formatSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen p-6 md:p-8" data-testid="decoder-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1
            className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-white"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
          >
            AI Decoder
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Reveal hidden data, embedded programs & metadata inside AI-generated files
          </p>
        </div>
        <label data-testid="decoder-upload-btn">
          <input
            type="file"
            className="hidden"
            accept="image/*,audio/*,video/*,.txt,.pdf"
            onChange={handleUploadDecode}
            disabled={uploadDecoding}
          />
          <div className="h-9 px-4 bg-emerald-600 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer hover:bg-emerald-500 transition-colors rounded-sm">
            {uploadDecoding ? (
              <CircleNotch size={14} className="animate-spin" />
            ) : (
              <Upload size={14} weight="bold" />
            )}
            {uploadDecoding ? "Decoding..." : "Decode File"}
          </div>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Content list to decode */}
        <div className="lg:col-span-1 border border-zinc-800 bg-[#0A0A0A] max-h-[70vh] flex flex-col">
          <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
            <FileMagnifyingGlass size={14} className="text-zinc-500" />
            <span
              className="text-[10px] uppercase tracking-[0.2em] text-zinc-500"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Select content to decode ({items.length})
            </span>
          </div>
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="p-6 text-center">
                <CircleNotch size={20} className="animate-spin text-zinc-600 mx-auto" />
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-600">
                No content available. Import or generate content first.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  data-testid={`decode-item-${item.id}`}
                  onClick={() => handleDecode(item.id)}
                  disabled={decoding}
                  className={`w-full text-left p-3 border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors flex items-center gap-3 ${
                    selectedItem === item.id ? "bg-emerald-900/10 border-l-2 border-l-emerald-500" : ""
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-zinc-300 truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] uppercase tracking-wider text-zinc-600">{item.content_type}</span>
                      <span className="text-[9px] text-zinc-700">{formatSize(item.file_size)}</span>
                    </div>
                  </div>
                  {decoding && selectedItem === item.id ? (
                    <CircleNotch size={14} className="animate-spin text-emerald-400 shrink-0" />
                  ) : (
                    <ArrowRight size={12} className="text-zinc-700 shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Decode result */}
        <div className="lg:col-span-2 border border-zinc-800 bg-[#0A0A0A] max-h-[70vh] flex flex-col">
          <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
            <Binary size={14} className="text-emerald-400" />
            <span
              className="text-[10px] uppercase tracking-[0.2em] text-emerald-400"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Decode Output
            </span>
            {decodeResult?.file_info && (
              <span className="text-[9px] text-zinc-600 ml-auto" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                {decodeResult.file_info.name} | {decodeResult.file_info.type} | {formatSize(decodeResult.file_info.size)}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-auto p-4">
            {decoding || uploadDecoding ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[300px]">
                <div className="relative mb-4">
                  <ShieldCheck size={48} weight="thin" className="text-emerald-500/30" />
                  <CircleNotch size={20} className="animate-spin text-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p
                  className="text-xs text-emerald-400/70 animate-pulse-glow"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  Scanning for hidden programs & data...
                </p>
                <div className="mt-3 space-y-1 text-center">
                  <p className="text-[10px] text-zinc-600" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    analyzing binary structure...
                  </p>
                  <p className="text-[10px] text-zinc-700 animate-pulse" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    checking steganographic patterns...
                  </p>
                </div>
              </div>
            ) : decodeResult ? (
              <div className="space-y-3">
                {/* Signatures */}
                {decodeResult.signatures && decodeResult.signatures.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap mb-3">
                    {decodeResult.signatures.map((sig, i) => (
                      <span
                        key={i}
                        className="text-[9px] px-2 py-0.5 bg-emerald-900/20 text-emerald-400 border border-emerald-800/50"
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                )}
                {/* Embedded strings */}
                {decodeResult.embedded_strings && decodeResult.embedded_strings.length > 0 && (
                  <div className="border border-amber-800/30 bg-amber-900/10 p-3 mb-3">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400 mb-1.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      Embedded Strings Detected
                    </p>
                    {decodeResult.embedded_strings.map((str, i) => (
                      <p key={i} className="text-[11px] text-amber-300/80" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                        {str}
                      </p>
                    ))}
                  </div>
                )}
                {/* Header hex */}
                {decodeResult.file_info?.header_hex && (
                  <div className="border border-zinc-800 bg-zinc-900 p-3 mb-3">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-1" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      File Header (hex)
                    </p>
                    <p className="text-[10px] text-zinc-400 break-all" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      {decodeResult.file_info.header_hex}
                    </p>
                  </div>
                )}
                {/* Full report */}
                <pre
                  data-testid="decoder-report-text"
                  className="text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {decodeResult.decode_report}
                </pre>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
                <ShieldCheck size={48} weight="thin" className="text-zinc-700 mb-4" />
                <p className="text-sm text-zinc-500">Select content or upload a file to decode</p>
                <p className="text-xs text-zinc-600 mt-1">
                  Reveals hidden AI programs, embedded metadata & steganographic patterns
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
