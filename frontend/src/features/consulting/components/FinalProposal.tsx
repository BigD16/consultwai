import { useState } from "react"

import { requestProposal } from "../api"

function FinalProposal() {
  const [summary, setSummary] = useState("")
  const [proposal, setProposal] = useState("")
  const [loading, setLoading] = useState(false)
  const [copyLabel, setCopyLabel] = useState("Copy proposal")

  const generateProposal = async () => {
    setLoading(true)
    setCopyLabel("Copy proposal")

    const enrichedSummary = `${summary}

Please create a client-facing IT proposal. Include:
- Executive summary and scope.
- Solution architecture and phases.
- A concrete product stack list with real vendor examples for firewalls, switching, Wi-Fi, endpoints, EDR, backup, MFA/SSO, VPN, email security, and monitoring.
- Risks/assumptions and next steps.`

    try {
      const response = await requestProposal(enrichedSummary)
      setProposal(response)
    } catch (error) {
      console.error(error)
      setProposal("Error generating proposal. Check backend.")
    } finally {
      setLoading(false)
    }
  }

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) setSummary(text)
    } catch {
      // Browser denied clipboard access; ignore.
    }
  }

  const copyProposal = async () => {
    if (!proposal) return
    try {
      await navigator.clipboard.writeText(proposal)
      setCopyLabel("Copied!")
      window.setTimeout(() => setCopyLabel("Copy proposal"), 1500)
    } catch {
      setCopyLabel("Copy failed")
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Client-facing output</div>
          <h1>Final IT proposal builder</h1>
          <p className="muted">
            Paste the internal intake summary and generate a clean proposal to hand to the
            client, including architecture, phasing, and pricing guidance.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Source material</div>
            <h3>Paste your intake summary</h3>
          </div>
          <span className="muted">Use the draft from the agent or your own notes.</span>
        </div>

        <textarea
          className="input-area"
          placeholder="Paste your internal planning summary here..."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />

        <div className="form-footer">
          <div className="muted">
            The proposal will include executive summary, solution outline, vendor-specific
            stack, risks, and next steps.
          </div>
          <div className="button-row">
            <button className="btn ghost" type="button" onClick={pasteFromClipboard}>
              Paste from clipboard
            </button>
            <button className="btn primary" type="button" onClick={generateProposal} disabled={loading}>
              {loading ? "Generating..." : "Generate client proposal"}
            </button>
          </div>
        </div>
      </div>

      {proposal && (
        <div className="card output-card">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Generated proposal</div>
              <h3>Client-ready draft</h3>
            </div>
            <span className="muted">Review, tweak tone, then send.</span>
          </div>
          <pre>{proposal}</pre>
          <div className="button-row" style={{ marginTop: "10px" }}>
            <button className="btn secondary" type="button" onClick={copyProposal}>
              {copyLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default FinalProposal
