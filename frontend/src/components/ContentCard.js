import { Image, MusicNote, VideoCamera, FileText, DownloadSimple, Eye } from "@phosphor-icons/react";

const typeIcons = {
  image: Image,
  audio: MusicNote,
  video: VideoCamera,
  text: FileText,
};

const sourceColors = {
  uploaded: "text-zinc-400 border-zinc-700",
  "ai-generated": "text-blue-400 border-blue-800/50",
  research: "text-emerald-400 border-emerald-800/50",
};

export default function ContentCard({ item, onView, index = 0 }) {
  const Icon = typeIcons[item.content_type] || FileText;
  const sourceClass = sourceColors[item.source] || sourceColors.uploaded;

  const formatSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div
      data-testid={`content-card-${item.id}`}
      className="group border border-zinc-800 bg-[#0A0A0A] hover:border-zinc-600 transition-all duration-200 cursor-pointer animate-fade-in"
      style={{ animationDelay: `${index * 50}ms` }}
      onClick={() => onView(item)}
    >
      {/* Type icon area */}
      <div className="aspect-[4/3] bg-zinc-900 flex items-center justify-center relative overflow-hidden">
        <Icon size={40} weight="thin" className="text-zinc-700 group-hover:text-zinc-500 transition-colors" />
        {/* Source badge */}
        <span
          className={`absolute top-2 left-2 text-[9px] uppercase tracking-[0.15em] px-2 py-0.5 border ${sourceClass} bg-black/60 backdrop-blur-sm`}
        >
          {item.source}
        </span>
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <Eye size={24} weight="bold" className="text-white" />
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-xs font-medium text-white truncate">{item.name}</p>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
            {item.content_type}
          </span>
          <span className="text-[10px] text-zinc-600">
            {formatSize(item.file_size)} · {formatDate(item.created_at)}
          </span>
        </div>
      </div>
    </div>
  );
}
