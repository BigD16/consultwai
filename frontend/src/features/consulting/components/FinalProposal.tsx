import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { fetchClients, requestProposal, saveProposalDraft } from "../api"

function FinalProposal() {
  const [summary, setSummary] = useState("")
  const [proposal, setProposal] = useState("")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState("")
  const [copyLabel, setCopyLabel] = useState("Copy proposal")
  const [selectedClientId, setSelectedClientId] = useState("")
  const [proposalTitle, setProposalTitle] = useState("")
  const { data: clients = [] } = useQuery({
    queryKey: ["consulting-clients"],
    queryFn: fetchClients,
  })

  useEffect(() => {
    if (!selectedClientId && clients.length > 0) {
      setSelectedClientId(clients[0].id)
    }
  }, [clients, selectedClientId])

  const generateProposal = async () => {
    setLoading(true)
    setCopyLabel("Copy proposal")
    setSaveMessage("")

    const enrichedSummary = `${summary}

Please create a client-facing IT proposal. Include:
- Executive summary and scope.
- Solution architecture and phases.
- A professionally formatted infrastructure and product stack section with real vendor examples for routers, switches, VoIP phones, mice, laptops, accountant and management workstations, patient room workstations, high-resolution computers, printer/scanner units, tablets, security cameras, microphones, network attached storage, next-generation firewalls, keyboards, countertop terminals, ID makers, electronic signature pads, standalone security pods, Wi-Fi, endpoints, EDR, backup, MFA/SSO, VPN, email security, and monitoring.
- A clean budgetary pricing breakdown with quantity, unit price, extended price, and an estimated total.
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

  const handleSave = async () => {
    if (!proposal || !selectedClientId) return
    setSaving(true)
    setSaveMessage("")
    try {
      const title =
        proposalTitle.trim() ||
        summary.trim().split("\n")[0]?.slice(0, 100) ||
        "Consulting proposal draft"
      await saveProposalDraft({ title, content: proposal, clientId: selectedClientId })
      setSaveMessage("Saved to workspace")
      setTimeout(() => setSaveMessage(""), 2000)
    } catch {
      setSaveMessage("Save failed. Check your connection.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Client-facing output</div>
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
            </div>
            <span className="muted">Review, tweak tone, then save.</span>
          </div>
          <div className="grid two-col">
            <div className="field">
              <label>Client</label>
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="field">
              <label>Proposal title</label>
              <input
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                placeholder="Consulting proposal draft"
              />
            </div>
          </div>
          {clients.length === 0 && (
            <div className="error">
              Create a client from the Clients page before saving a final proposal.
            </div>
          )}
          <pre>{proposal}</pre>
          <div className="button-row" style={{ marginTop: "10px" }}>
            <button className="btn secondary" type="button" onClick={copyProposal}>
              {copyLabel}
            </button>
            <button
              className="btn primary"
              type="button"
              onClick={handleSave}
              disabled={saving || clients.length === 0 || !selectedClientId}
            >
              {saving ? "Saving..." : "Save draft to workspace"}
            </button>
            {saveMessage && <span className="muted">{saveMessage}</span>}
          </div>
        </div>
      )}
    </div>
  )
}

export default FinalProposal
