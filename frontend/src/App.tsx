import { useState } from "react";
import { Scissors, Wifi, WifiOff, Plus, PanelLeft, ArrowUpRight, AlertTriangle, Film } from "lucide-react";
import { useHealth, useJob, jobIsActive } from "./hooks/useJobs";
import JobList from "./components/JobList";
import JobProgress from "./components/JobProgress";
import SceneList from "./components/SceneList";
import ClipPreview from "./components/ClipPreview";
import ExportPanel from "./components/ExportPanel";
import StudioWelcome from "./components/StudioWelcome";

export default function App() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedSceneIds, setSelectedSceneIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"scenes" | "clips">("scenes");
  const [historyOpen, setHistoryOpen] = useState(false);
  const health = useHealth();
  const job = useJob(selectedJobId);
  const data = job.data;
  const scenes = data?.scenes ?? [];
  const clips = data?.clips ?? [];

  const selectJob = (id: string | null) => {
    setSelectedJobId(id);
    setSelectedSceneIds(new Set());
    setActiveTab("scenes");
    setHistoryOpen(false);
  };

  const toggleScene = (id: string) => {
    setSelectedSceneIds(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="studio-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="studio-header">
        <button className="studio-brand" onClick={() => selectJob(null)} aria-label="Gemma Clipper home">
          <span className="studio-mark"><Scissors size={20} /></span>
          <span>gemma<span className="brand-light">clipper</span><small>The local video studio</small></span>
        </button>
        <div className="header-context"><span>Workspace</span><span className="context-slash">/</span>Studio</div>
        <div className="studio-connection" role="status">
          {health.data ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{health.isPending ? "Connecting" : health.data ? "API connected" : "API offline"}</span>
        </div>
        <button className="history-toggle" onClick={() => setHistoryOpen(!historyOpen)} aria-expanded={historyOpen} aria-controls="project-sidebar" aria-label="Toggle projects"><PanelLeft size={20} /></button>
      </header>

      <div className="studio-body">
        <aside id="project-sidebar" className={`project-sidebar ${historyOpen ? "is-open" : ""}`}>
          <button className="new-project" onClick={() => selectJob(null)}><Plus size={16} /> New project <ArrowUpRight size={14} aria-hidden="true" /></button>
          <div className="sidebar-section-title"><Film size={14} /><h2>Your projects</h2></div>
          <nav className="project-history" aria-label="Project history">
            <JobList selectedJobId={selectedJobId} onSelect={selectJob} onDeleted={id => { if (id === selectedJobId) selectJob(null); }} />
          </nav>
          <div className="studio-engine">
            <span className={`engine-indicator ${health.data?.vllm_connected ? "is-ready" : ""}`} />
            <div><strong>Gemma multimodal</strong><span>{health.data?.vllm_connected ? "Model connected" : "Model unavailable"}</span></div>
            <span className="engine-label">Local</span>
          </div>
          <p className="sidebar-footnote">Your footage. Your machine.</p>
        </aside>

        <main id="main-content" className="studio-main" tabIndex={-1}>
          {!selectedJobId ? <StudioWelcome onJobCreated={selectJob} /> : (
            <div className="project-workspace">
              <div className="project-heading">
                <div><p className="eyebrow">Project / {data?.status ?? "Loading"}</p><h1>{data?.source_name || "Opening your project"}</h1></div>
                {data?.video_duration != null && <span className="project-duration">{Math.floor(data.video_duration / 60)}m {Math.floor(data.video_duration % 60)}s <span>source footage</span></span>}
              </div>
              {job.isPending && <div className="project-loading" role="status"><span /><span /><span /><p>Loading your project</p></div>}
              {job.isError && <div className="studio-error" role="alert"><AlertTriangle size={20} /><h2>Could not open this project</h2><p>Check the API connection, then try again.</p><button className="new-project" onClick={() => job.refetch()}>Retry</button></div>}
              {data && jobIsActive(data) && <JobProgress status={data.status} progress={data.progress} error={data.error} />}
              {data?.status === "failed" && <div className="studio-error" role="alert"><AlertTriangle size={20} /><h2>Processing failed</h2><p>{data.error || "Start a new project to try another video."}</p></div>}
              {data?.status === "complete" && <>
                <div className="project-toolbar">
                  <div className="project-tabs" aria-label="Project views">
                    <button onClick={() => setActiveTab("scenes")} aria-pressed={activeTab === "scenes"}>Detected scenes <span>{scenes.length}</span></button>
                    <button onClick={() => setActiveTab("clips")} aria-pressed={activeTab === "clips"}>Your clips <span>{clips.length}</span></button>
                  </div>
                  <span className="selection-hint">{selectedSceneIds.size ? `${selectedSceneIds.size} selected` : "Ranked by interest"}<ArrowUpRight size={14} aria-hidden="true" /></span>
                </div>
                <div className={`project-content ${clips.length ? "has-export" : ""}`}>
                  <section className="project-scenes" aria-label={activeTab === "scenes" ? "Detected scenes" : "Generated clips"}>
                    {activeTab === "scenes" ? <SceneList scenes={scenes} selectedIds={selectedSceneIds} onToggle={toggleScene} /> : <ClipPreview clips={clips} />}
                  </section>
                  {clips.length > 0 && <aside className="project-export"><ExportPanel key={data.id} jobId={data.id} clips={clips} selectedSceneIds={selectedSceneIds} /></aside>}
                </div>
              </>}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
