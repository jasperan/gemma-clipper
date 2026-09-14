import { Film, Trash2, Loader2 } from "lucide-react";
import { useJobs, useDeleteJob } from "../hooks/useJobs";
import type { JobStatus } from "../api/client";

interface Props {
  selectedJobId: string | null;
  onSelect: (id: string) => void;
  onDeleted: (id: string) => void;
}

const STATUS_COLORS: Record<JobStatus, string> = {
  pending: "bg-zinc-500",
  downloading: "bg-blue-400",
  processing: "bg-amber-400",
  analyzing: "bg-violet-400",
  complete: "bg-accent",
  failed: "bg-red-400",
};

const STATUS_LABELS: Record<JobStatus, string> = {
  pending: "Pending",
  downloading: "Downloading",
  processing: "Processing",
  analyzing: "Analyzing",
  complete: "Complete",
  failed: "Failed",
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.max(0, now - then);
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function JobList({ selectedJobId, onSelect, onDeleted }: Props) {
  const { data: jobs, isLoading, error } = useJobs();
  const deleteMut = useDeleteJob();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-600" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="px-3 py-6 text-center text-sm text-zinc-500" role="alert">
        Could not load jobs
      </p>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="history-empty">
        <Film className="mb-2 h-8 w-8" />
        <p>A fresh start.</p>
        <span>Your projects will appear here.</span>
      </div>
    );
  }

  return (
    <ul className="space-y-1" aria-label="Processing jobs">
      {jobs.map((job) => {
        const active = job.id === selectedJobId;
        const isRunning = ["pending", "downloading", "processing", "analyzing"].includes(job.status);

        return (
          <li key={job.id} className={`project-item ${active ? "is-selected" : ""}`}>
            <button
              onClick={() => onSelect(job.id)}
              className="project-select focus-ring"
              aria-pressed={active}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-200">
                    {job.source_name || job.id.slice(0, 8)}
                  </p>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`inline-block h-1.5 w-1.5 rounded-full ${STATUS_COLORS[job.status]} ${
                          isRunning ? "animate-pulse-slow" : ""
                        }`}
                      />
                      <span className="text-xs text-zinc-500">
                        {STATUS_LABELS[job.status]}
                      </span>
                    </span>
                    {job.clips_generated > 0 && (
                      <span className="font-mono text-xs tabular-nums text-zinc-600">
                        {job.clips_generated} clip{job.clips_generated !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="font-mono text-[10px] tabular-nums text-zinc-600">
                    {timeAgo(job.created_at)}
                  </span>
                </div>
              </div>
            </button>
            <button
              onClick={() => {
                if (confirm("Delete this job?")) deleteMut.mutate(job.id, { onSuccess: () => onDeleted(job.id) });
              }}
              disabled={deleteMut.isPending}
              className="project-delete focus-ring"
              aria-label={`Delete job ${job.source_name || job.id.slice(0, 8)}`}
            ><Trash2 size={14} /></button>
          </li>
        );
      })}
    </ul>
  );
}
