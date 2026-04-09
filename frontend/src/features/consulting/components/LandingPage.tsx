import {
  FaClipboardList,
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

  const highlights = [
    {
      icon: <FaShieldAlt />,
      title: "Compliance-aware",
      copy: "Security, auditability, and HIPAA concerns stay visible throughout the workflow.",
    },
    {
      icon: <FaComments />,
      title: "Fast follow-up",
      copy: "Use chat mid-call for questions, summaries, and next-step prompts.",
    },
    {
      icon: <FaClipboardList />,
      title: "Structured intake",
      copy: "The existing discovery questions stay intact, but the surrounding interface is simpler.",
    },
  ]

  return (
    <div className="landing">
      <div className="landing-hero card">
        <div className="hero-copy">
          <div className="eyebrow">Consulting workspace</div>
          <h1>
            A simpler space for intake, drafting, and live consulting work.
          </h1>
          <p className="muted">
            Start with discovery, move into planning, and generate a proposal
            without bouncing between tools or losing the thread.
          </p>
          <div className="cta-row">
            <button className="btn primary" type="button" onClick={onStartIntake}>
              Open intake
            </button>
            <button className="btn ghost" type="button" onClick={onOpenChat}>
              Open chat
            </button>
            <button className="btn secondary" type="button" onClick={onViewProposal}>
              Proposal builder
            </button>
          </div>
        </div>

        <div className="hero-summary">
          <div className="hero-stat">
            <span className="hero-stat__label">Workflow</span>
            <strong>Intake → Plan → Proposal</strong>
          </div>
          <div className="hero-stat">
            <span className="hero-stat__label">Best use</span>
            <strong>Live client discovery calls</strong>
          </div>
          <div className="hero-stat">
            <span className="hero-stat__label">Output</span>
            <strong>Internal draft or client-ready proposal</strong>
          </div>
        </div>
      </div>

      <div className="landing-grid">
        <div className="card process-card">
          <div className="section-heading">
            <div className="eyebrow">Process</div>
            <div className="muted">How the workspace flows</div>
          </div>
          <div className="simple-flow">
            {flow.map((item, idx) => (
              <div key={item.title} className="simple-flow__item">
                <span className="simple-flow__index">{idx + 1}</span>
                <div>
                  <div className="step-title">{item.title}</div>
                  <div className="muted">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card features-card">
          <div className="section-heading">
            <div className="eyebrow">Highlights</div>
            <div className="muted">Designed for practical consulting work</div>
          </div>
          <div className="simple-features">
            {highlights.map((item) => (
              <div key={item.title} className="simple-feature">
                <div className="simple-feature__icon">{item.icon}</div>
                <div>
                  <div className="step-title">{item.title}</div>
                  <div className="muted">{item.copy}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
