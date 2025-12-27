import { useState } from "react"

import ChatWindow from "./components/ChatWindow"
import FinalProposal from "./components/FinalProposal"
import IntakeForm from "./components/IntakeForm"
import LandingPage from "./components/LandingPage"
import Layout from "./components/Layout"
import "./styles.css"

export type WorkspacePage =
  | "landing"
  | "intake"
  | "proposal"
  | "chat"
  | "tools"
  | "settings"

function ConsultingApp() {
  const [page, setPage] = useState<WorkspacePage>("landing")

  const renderWorkspace = () => {
    switch (page) {
      case "intake":
        return <IntakeForm />
      case "proposal":
        return <FinalProposal />
      case "chat":
        return <ChatWindow />
      case "tools":
        return <div className="card">Tools Coming Soon...</div>
      case "settings":
        return <div className="card">Settings Coming Soon...</div>
      default:
        return null
    }
  }

  if (page === "landing") {
    return (
      <div className="consulting-app">
        <LandingPage
          onStartIntake={() => setPage("intake")}
          onOpenChat={() => setPage("chat")}
          onViewProposal={() => setPage("proposal")}
        />
      </div>
    )
  }

  return (
    <div className="consulting-app">
      <Layout page={page} setPage={setPage} goLanding={() => setPage("landing")}>
        {renderWorkspace()}
      </Layout>
    </div>
  )
}

export default ConsultingApp
