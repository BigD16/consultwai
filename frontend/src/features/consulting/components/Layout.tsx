import type { ReactNode } from "react"
import { FaClipboardList, FaComments, FaFileAlt } from "react-icons/fa"

type WorkspacePage = "landing" | "intake" | "proposal" | "chat"

type NavItem = {
  id: WorkspacePage
  label: string
  hint: string
  icon: ReactNode
}

type LayoutProps = {
  page: WorkspacePage
  setPage: (page: WorkspacePage) => void
  goLanding: () => void
  children: ReactNode
}

function Layout({ page, setPage, goLanding, children }: LayoutProps) {
  const navItems: NavItem[] = [
    {
      id: "intake",
      label: "Intake",
      hint: "Guided discovery.",
      icon: <FaClipboardList />,
    },
    {
      id: "proposal",
      label: "Final Proposal",
      hint: "Turn notes into a deliverable.",
      icon: <FaFileAlt />,
    },
    {
      id: "chat",
      label: "Chat / Notes",
      hint: "Ask the agent mid-call.",
      icon: <FaComments />,
    },
  ]

  const active = navItems.find((item) => item.id === page)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">C</div>
          <div>
            <div className="brand-name">Consulting Workspace</div>
            <div className="muted">Intake, proposal, and live chat</div>
          </div>
        </div>

        <div className="nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPage(item.id)}
              className={`nav-button ${page === item.id ? "active" : ""}`}
            >
              <span className="icon">{item.icon}</span>
              <div>
                <div className="nav-label">{item.label}</div>
                <div className="nav-hint">{item.hint}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-note">Keep discovery, drafting, and chat in one place.</div>
          <button className="btn ghost full" type="button" onClick={goLanding}>
            Back to overview
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="top-bar card">
          <div>
            <div className="eyebrow">Workspace · {active?.label ?? "Overview"}</div>
            <p className="muted">
              {active?.hint ?? "Stay close to the client conversation."}
            </p>
          </div>
          <div className="top-actions">
            <div className="status-dot online">Agent ready</div>
            <button className="btn secondary" type="button" onClick={() => setPage("chat")}>
              Chat
            </button>
            <button className="btn ghost" type="button" onClick={goLanding}>
              Overview
            </button>
          </div>
        </div>

        <div className="page-body">{children}</div>
      </main>
    </div>
  )
}

export default Layout
