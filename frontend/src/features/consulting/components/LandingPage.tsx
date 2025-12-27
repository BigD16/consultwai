import {
  FaBolt,
  FaClipboardList,
  FaCloudUploadAlt,
  FaComments,
  FaShieldAlt,
} from "react-icons/fa"

type LandingPageProps = {
  onStartIntake: () => void
  onOpenChat: () => void
  onViewProposal: () => void
}

function LandingPage({ onStartIntake, onOpenChat, onViewProposal }: LandingPageProps) {
  const flow = [
    { title: "Intake", detail: "Capture practice footprint and pain points." },
    {
      title: "Plan",
      detail: "Agent shapes architecture, compliance notes, and gaps.",
    },
    {
      title: "Proposal",
      detail: "Turn the internal draft into a client-facing deliverable.",
    },
    { title: "Follow-up", detail: "Keep a running dialogue with the client." },
  ]

  const features = [
    {
      icon: <FaShieldAlt />,
      title: "HIPAA-aware prompts",
      copy: "Security, auditability, and access flows are baked into every draft.",
    },
    {
      icon: <FaCloudUploadAlt />,
      title: "Hybrid ready",
      copy: "Cloud-first by default, with clear on-prem options when needed.",
    },
    {
      icon: <FaComments />,
      title: "Always-on chat",
      copy: "Drop in quick questions mid-call and keep the thread attached.",
    },
  ]

  return (
    <div className="landing">
      <div className="landing-hero card">
        <div className="hero-text">
          <div className="pill">Drake IT Consulting · Medical Practices</div>
          <h1>
            Smooth discovery to proposal in one workspace built for consults.
          </h1>
          <p className="muted">
            Open the intake, keep notes flowing, and have the agent turn them
            into a draft plan or a client-ready proposal without breaking stride.
          </p>
          <div className="cta-row">
            <button className="btn primary" type="button" onClick={onStartIntake}>
              Start a new intake
            </button>
            <button className="btn ghost" type="button" onClick={onOpenChat}>
              Chat with the agent
            </button>
            <button className="btn text" type="button" onClick={onViewProposal}>
              View proposal builder
            </button>
          </div>
          <div className="metrics">
            <div>
              <div className="metric-number">15 min</div>
              <div className="metric-label">to a clean discovery draft</div>
            </div>
            <div>
              <div className="metric-number">1 click</div>
              <div className="metric-label">to convert into proposal</div>
            </div>
            <div>
              <div className="metric-number">Live</div>
              <div className="metric-label">collab-ready chat + notes</div>
            </div>
          </div>
        </div>

        <div className="hero-panel">
          <div className="hero-panel__header">
            <div className="pill soft">
              <FaBolt /> Agent workspace
            </div>
            <p className="muted">
              Intake → Plan → Proposal, with HIPAA-ready talking points.
            </p>
          </div>

          <div className="hero-flow">
            {flow.map((item, idx) => (
              <div key={item.title} className="flow-step">
                <div className="step-index">{idx + 1}</div>
                <div>
                  <div className="step-title">{item.title}</div>
                  <div className="step-copy muted">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="hero-cta">
            <div>
              <div className="step-title">Prefer to jump in?</div>
              <div className="muted">
                Bring the agent into a live call or spin a proposal from your last summary.
              </div>
            </div>
            <div className="hero-buttons">
              <button className="btn secondary" type="button" onClick={onStartIntake}>
                Launch intake
              </button>
              <button className="btn ghost" type="button" onClick={onOpenChat}>
                Open chat
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="landing-grid">
        <div className="card highlight">
          <div className="highlight-header">
            <FaClipboardList />
            <div>
              <div className="eyebrow">Live meeting mode</div>
              <h3>Guided discovery that keeps you present with the client.</h3>
            </div>
          </div>
          <p className="muted">
            Capture footprint, systems, and risk in structured blocks while the agent drafts
            follow-up questions and a starter architecture in the background.
          </p>
        </div>

        <div className="card features">
          {features.map((feat) => (
            <div key={feat.title} className="feature">
              <div className="icon">{feat.icon}</div>
              <div>
                <div className="step-title">{feat.title}</div>
                <div className="muted">{feat.copy}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card insight">
          <div className="eyebrow">What to expect</div>
          <h3>Purpose-built for fast IT consulting cycles.</h3>
          <ul className="bullet-list">
            <li>Clean layout that mirrors how you talk through a practice.</li>
            <li>Rich prompt shaping for architecture, compliance, and next steps.</li>
            <li>Conversation stays attached to the intake and proposal draft.</li>
          </ul>
          <div className="progress">
            <div className="progress-bar" style={{ width: "78%" }} />
            <span className="muted">Today&apos;s pipeline: 78% to done</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
