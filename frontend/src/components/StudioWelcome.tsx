import { ArrowUpRight, ScanLine } from "lucide-react";
import VideoUpload from "./VideoUpload";

export default function StudioWelcome({ onJobCreated }: { onJobCreated: (id: string) => void }) {
  return (
    <div className="studio-welcome">
      <div className="welcome-kicker"><span className="eyebrow">Clipping studio</span><span>01 / Create</span></div>
      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <h1 id="welcome-title">Find the moments.<br />Make <span className="hl">the cut.</span></h1>
          <p>Long footage, short stories. Let Gemma find the scenes worth keeping. You decide what makes the final cut.</p>
          <div className="welcome-signature"><ScanLine size={14} /><span>Scene detection by Gemma, final cut by you</span></div>
        </div>
        <figure className="film-composition">
          <div className="film-still">
            <img src="/alpine-still.png" alt="Sunlit alpine peaks reflected in a quiet lake" width={1672} height={941} fetchPriority="high" />
            <div className="frame-guide" aria-hidden="true"><span>9:16</span></div>
            <div className="film-caption"><span>Frame guide</span><span>16:9</span></div>
          </div>
          <div className="film-timeline" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
          <figcaption><span>Illustrative preview</span><span>9:16 reframe <ArrowUpRight size={14} aria-hidden="true" /></span></figcaption>
        </figure>
      </section>

      <section className="studio-intake" aria-labelledby="intake-title">
        <div className="intake-upload">
          <div className="intake-heading"><span className="step-index">01</span><div><h2 id="intake-title">Start with your footage</h2><p>Upload a file or bring a video from YouTube.</p></div></div>
          <VideoUpload onJobCreated={onJobCreated} />
        </div>
        <div className="intake-guide">
          <p className="eyebrow">How it works</p><h2>A little more<br /><span className="hl">storytelling.</span></h2>
          <ol>
            <li><span>01</span><div><strong>Bring the raw material</strong><p>A conversation, a journey, a first take.</p></div></li>
            <li><span>02</span><div><strong>Discover the highlights</strong><p>Review scenes ranked by interest.</p></div></li>
            <li><span>03</span><div><strong>Make it yours</strong><p>Select, reframe, caption, and export.</p></div></li>
          </ol>
        </div>
      </section>
      <footer className="studio-footer"><span>Local video studio</span><span>Powered by Gemma · Processed locally</span></footer>
    </div>
  );
}
