import { useState } from "react";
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
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-4 w-4 animate-spin text-zinc-600" />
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
        <Film className="mb-2 h-5 w-5" />
        <p>No projects yet</p>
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
          <li key={job.id}>
            <div className={`project-item ${active ? "is-selected" : ""}`}>
              <button
                onClick={() => onSelect(job.id)}
                className="project-select focus-ring"
                aria-pressed={active}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-medium text-zinc-200">
                    {job.source_name || job.id.slice(0, 8)}
                  </p>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-600">
                    {timeAgo(job.created_at)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 whitespace-nowrap">
                  <span
                    className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_COLORS[job.status]} ${
                      isRunning ? "animate-pulse-slow" : ""
                    }`}
                  />
                  <span className="text-xs text-zinc-500">{STATUS_LABELS[job.status]}</span>
                  {job.clips_generated > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-zinc-600">
                      · {job.clips_generated} {job.clips_generated === 1 ? "clip" : "clips"}
                    </span>
                  )}
                </div>
              </button>
              <button
                onClick={() => setPendingDelete(job.id)}
                disabled={deleteMut.isPending}
                className="project-delete focus-ring"
                aria-label={`Delete project ${job.source_name || job.id.slice(0, 8)}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
            {pendingDelete === job.id && (
              <div className="project-confirm" role="group" aria-label="Confirm delete">
                <span>Delete this project?</span>
                <button
                  className="danger focus-ring"
                  disabled={deleteMut.isPending}
                  onClick={() =>
                    deleteMut.mutate(job.id, {
                      onSuccess: () => {
                        setPendingDelete(null);
                        onDeleted(job.id);
                      },
                    })
                  }
                >
                  {deleteMut.isPending ? "Deleting" : "Delete"}
                </button>
                <button className="quiet focus-ring" onClick={() => setPendingDelete(null)}>
                  Cancel
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
