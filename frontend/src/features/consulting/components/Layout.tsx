import type { ReactNode } from "react"
import { FaClipboardList, FaComments, FaFileAlt, FaRocket } from "react-icons/fa"

import type { WorkspacePage } from "../ConsultingApp"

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
          <div className="brand-mark">CW</div>
          <div>
            <div className="brand-name">ConsultWAI Agent</div>
            <div className="muted">Medical & security consulting</div>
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
          <div className="sidebar-note">
            <FaRocket />
            <div>
              <div className="nav-label">Want a fresh start?</div>
              <div className="nav-hint">Jump back to the landing page.</div>
            </div>
          </div>
          <button className="btn ghost full" type="button" onClick={goLanding}>
            Return to landing
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="top-bar card">
          <div>
            <div className="eyebrow">Workspace · {active?.label ?? "Overview"}</div>
            <h2>{active?.hint ?? "Stay close to the client conversation."}</h2>
          </div>
          <div className="top-actions">
            <div className="status-dot online">Agent live</div>
            <button className="btn secondary" type="button" onClick={() => setPage("chat")}>
              Open chat
            </button>
            <button className="btn ghost" type="button" onClick={goLanding}>
              Landing
            </button>
          </div>
        </div>

        <div className="page-body">{children}</div>
      </main>
    </div>
  )
}

export default Layout
