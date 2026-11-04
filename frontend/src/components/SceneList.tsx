import { Image, Tag, Mic, Music, VolumeX } from "lucide-react";
import type { Scene } from "../api/client";

interface Props {
  scenes: Scene[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function scoreColor(score: number): string {
  if (score >= 0.7) return "bg-accent";
  if (score >= 0.4) return "bg-amber-400";
  return "bg-red-400";
}

function scoreRingColor(score: number): string {
  if (score >= 0.7) return "ring-accent/20";
  if (score >= 0.4) return "ring-amber-400/20";
  return "ring-red-400/20";
}

function scoreTextColor(score: number): string {
  if (score >= 0.7) return "text-accent";
  if (score >= 0.4) return "text-amber-400";
  return "text-red-400";
}

export default function SceneList({ scenes, selectedIds, onToggle }: Props) {
  if (scenes.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-zinc-500">
        No scenes detected yet
      </p>
    );
  }

  const sorted = [...scenes].sort(
    (a, b) => b.interest_score - a.interest_score,
  );

  return (
    <div className="scene-grid">
      {sorted.map((scene, idx) => {
        const selected = selectedIds.has(scene.id);
        return (
          <button
            key={scene.id}
            onClick={() => onToggle(scene.id)}
            className={`focus-ring group relative rounded-xl text-left transition-shadow duration-200 animate-fade-in overflow-hidden
              ${
                selected
                  ? "ring-2 ring-accent/70 bg-surface-raised"
                  : "bg-surface-raised shadow-card hover:shadow-card-hover"
              }
            `}
            style={{ animationDelay: `${Math.min(idx, 2) * 40}ms` }}
            aria-pressed={selected}
            aria-label={`Scene at ${formatTime(scene.start_time)}, score ${(scene.interest_score * 10).toFixed(1)}`}
          >
            {/* Thumbnail */}
            <div className="relative aspect-video w-full overflow-hidden bg-surface-overlay">
              {scene.thumbnail_path ? (
                <img
                  src={scene.thumbnail_path}
                  alt={scene.description || "Scene thumbnail"}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Image className="h-5 w-5 text-zinc-700" />
                </div>
              )}

              {/* Gradient overlay at bottom */}
              <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/60 to-transparent" />

              {/* Time overlay */}
              <div className="absolute bottom-2 left-2 flex items-center gap-1">
                <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-white">
                  {formatTime(scene.start_time)}
                </span>
                <span className="text-[11px] text-white/50">/</span>
                <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-white">
                  {formatTime(scene.end_time)}
                </span>
              </div>

              {/* Selection marker: the frame-guide corners, reused */}
              {selected && <div className="frame-corners" aria-hidden="true" />}
            </div>

            {/* Content */}
            <div className="p-3">
              {/* Score bar */}
              <div className="mb-2 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-sm bg-surface-overlay">
                  <div
                    className={`h-full rounded-sm ${scoreColor(scene.interest_score)} transition-[width] duration-500`}
                    style={{
                      width: `${Math.round(scene.interest_score * 100)}%`,
                    }}
                  />
                </div>
                <span className={`inline-flex items-center justify-center h-6 min-w-[2.25rem] rounded ring-1 ${scoreRingColor(scene.interest_score)} font-mono text-[11px] font-medium tabular-nums ${scoreTextColor(scene.interest_score)}`}>
                  {(scene.interest_score * 10).toFixed(1)}
                </span>
              </div>

              {/* Description */}
              {scene.description && (
                <p className="mb-2 line-clamp-2 text-xs leading-relaxed text-zinc-400 text-pretty">
                  {scene.description}
                </p>
              )}

              {/* Tags + audio indicators */}
              <div className="flex flex-wrap items-center gap-2">
                {scene.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded bg-surface-overlay px-2 py-0.5 text-[11px] font-medium text-zinc-500"
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </span>
                ))}
                {scene.has_speech && (
                  <span title="Has speech" className="rounded bg-surface-overlay p-1">
                    <Mic className="h-3.5 w-3.5 text-zinc-400" />
                  </span>
                )}
                {scene.has_music && (
                  <span title="Has music" className="rounded bg-surface-overlay p-1">
                    <Music className="h-3.5 w-3.5 text-zinc-400" />
                  </span>
                )}
                {scene.is_silent && (
                  <span title="Silent" className="rounded bg-surface-overlay p-1">
                    <VolumeX className="h-3.5 w-3.5 text-zinc-600" />
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
