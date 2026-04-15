import { useState, useEffect, useCallback } from "react";
import { Images, Upload, Funnel, ArrowClockwise } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import ContentCard from "@/components/ContentCard";
import ContentViewer from "@/components/ContentViewer";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const filters = [
  { id: "all", label: "All" },
  { id: "image", label: "Images" },
  { id: "audio", label: "Audio" },
  { id: "video", label: "Video" },
  { id: "text", label: "Text" },
];

export default function Gallery() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [viewItem, setViewItem] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const url = activeFilter === "all"
        ? `${API}/content`
        : `${API}/content?content_type=${activeFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      setItems(data.items || []);
    } catch (e) {
      toast.error("Failed to load content");
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large (max 10MB)");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", file.name);
      const res = await fetch(`${API}/content/upload`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      toast.success("File imported successfully");
      fetchItems();
    } catch (e) {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen p-6 md:p-8" data-testid="gallery-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1
            className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-white"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
          >
            Gallery
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            {items.length} item{items.length !== 1 ? "s" : ""} in your library
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            data-testid="refresh-btn"
            variant="outline"
            size="sm"
            onClick={fetchItems}
            className="h-8 bg-transparent border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-sm"
          >
            <ArrowClockwise size={14} className={loading ? "animate-spin" : ""} />
          </Button>
          <label data-testid="upload-btn">
            <input
              type="file"
              className="hidden"
              accept="image/*,audio/*,video/*,.txt,.pdf"
              onChange={handleUpload}
              disabled={uploading}
            />
            <div className="h-8 px-3 bg-white text-black text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-zinc-200 transition-colors rounded-sm">
              <Upload size={14} weight="bold" />
              {uploading ? "Importing..." : "Import"}
            </div>
          </label>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1 mb-6 border-b border-zinc-800 pb-4">
        <Funnel size={14} className="text-zinc-600 mr-2" />
        {filters.map((f) => (
          <button
            key={f.id}
            data-testid={`filter-${f.id}`}
            onClick={() => setActiveFilter(f.id)}
            className={`px-3 py-1.5 text-xs uppercase tracking-[0.15em] transition-colors rounded-sm ${
              activeFilter === f.id
                ? "bg-white text-black font-medium"
                : "text-zinc-500 hover:text-white hover:bg-zinc-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="border border-zinc-800 bg-[#0A0A0A] animate-pulse">
              <div className="aspect-[4/3] bg-zinc-900" />
              <div className="p-3 space-y-2">
                <div className="h-3 w-2/3 bg-zinc-800 rounded" />
                <div className="h-2 w-1/3 bg-zinc-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Images size={48} weight="thin" className="text-zinc-700 mb-4" />
          <p className="text-sm text-zinc-500">No content found</p>
          <p className="text-xs text-zinc-600 mt-1">
            Import files or generate content to get started
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item, i) => (
            <ContentCard
              key={item.id}
              item={item}
              index={i}
              onView={setViewItem}
            />
          ))}
        </div>
      )}

      {/* Viewer modal */}
      {viewItem && (
        <ContentViewer
          item={viewItem}
          onClose={() => setViewItem(null)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
