import { type ReactNode, useEffect, useMemo, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { motion, useReducedMotion } from "framer-motion"
import {
  FaClipboardList,
  FaComments,
  FaFileAlt,
  FaLightbulb,
} from "react-icons/fa"

import {
  type ClientTokenPolicy,
  fetchClients,
  fetchClientTokenPolicy,
  generateWorkflowPlan,
  generateWorkflowProposal,
  saveProposalDraft,
  sendWorkflowChat,
  type ConsultingPlanResponse,
  type IntakeAnswers,
} from "./api"
import "./styles.css"

type WorkspaceStage = "discovery" | "plan" | "proposal"

type AssistantMessage = {
  role: "user" | "assistant"
  text: string
}

const emptyForm: IntakeAnswers = {
  practiceName: "",
  contactName: "",
  specialty: "",
  location: "",
  numProviders: "",
  numStaff: "",
  numExamRooms: "",
  numLocations: "",
  currentEHR: "",
  currentITSummary: "",
  painPoints: "",
  complianceConcerns: "",
  budget: "",
  timeline: "",
  hostingPreference: "",
  extraNotes: "",
}

const stages: Array<{
  id: WorkspaceStage
  label: string
  icon: ReactNode
}> = [
  { id: "discovery", label: "Discovery", icon: <FaClipboardList /> },
  { id: "plan", label: "Plan", icon: <FaLightbulb /> },
  { id: "proposal", label: "Proposal", icon: <FaFileAlt /> },
]

function ConsultingApp() {
  const reduceMotion = useReducedMotion()
  const [stage, setStage] = useState<WorkspaceStage>("discovery")
  const [selectedClientId, setSelectedClientId] = useState("")
  const [intakeForm, setIntakeForm] = useState<IntakeAnswers>(emptyForm)
  const [planData, setPlanData] = useState<ConsultingPlanResponse | null>(null)
  const [editablePlan, setEditablePlan] = useState("")
  const [proposal, setProposal] = useState("")
  const [proposalGuidance, setProposalGuidance] = useState("")
  const [proposalTitle, setProposalTitle] = useState("")
  const [saveMessage, setSaveMessage] = useState("")
  const [assistantInput, setAssistantInput] = useState("")
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([])
  const [activePolicy, setActivePolicy] = useState<ClientTokenPolicy | null>(null)

  const { data: clients = [] } = useQuery({
    queryKey: ["consulting-clients"],
    queryFn: fetchClients,
  })

  useEffect(() => {
    if (!selectedClientId && clients.length > 0) {
      setSelectedClientId(clients[0].id)
    }
  }, [clients, selectedClientId])

  const { data: tokenPolicy } = useQuery({
    queryKey: ["consulting-client-token-policy", selectedClientId],
    queryFn: () => fetchClientTokenPolicy(selectedClientId),
    enabled: Boolean(selectedClientId),
  })

  useEffect(() => {
    if (tokenPolicy) {
      setActivePolicy(tokenPolicy)
    }
  }, [tokenPolicy])

  useEffect(() => {
    if (!selectedClientId) return
    setPlanData(null)
    setEditablePlan("")
    setProposal("")
    setProposalGuidance("")
    setProposalTitle("")
    setSaveMessage("")
    setAssistantMessages([])
    setStage("discovery")
  }, [selectedClientId])

  const currentClient = useMemo(
    () => clients.find((client) => client.id === selectedClientId) ?? null,
    [clients, selectedClientId],
  )

  const planMutation = useMutation({
    mutationFn: () => generateWorkflowPlan(selectedClientId, intakeForm),
    onSuccess: (result) => {
      setPlanData(result)
      setEditablePlan(result.raw_draft)
      setActivePolicy(result.token_policy)
      setStage("plan")
    },
  })

  const proposalMutation = useMutation({
    mutationFn: () =>
      generateWorkflowProposal(selectedClientId, editablePlan.trim(), proposalGuidance.trim()),
    onSuccess: (result) => {
      setProposal(result.proposal)
      setActivePolicy(result.token_policy)
      setStage("proposal")
    },
  })

  const saveProposalMutation = useMutation({
    mutationFn: () =>
      saveProposalDraft({
        title:
          proposalTitle.trim() ||
          intakeForm.practiceName.trim() ||
          "Consulting proposal draft",
        content: proposal,
        clientId: selectedClientId,
      }),
    onSuccess: () => {
      setSaveMessage("Saved")
      window.setTimeout(() => setSaveMessage(""), 1800)
    },
  })

  const assistantMutation = useMutation({
    mutationFn: (question: string) =>
      sendWorkflowChat({
        clientId: selectedClientId,
        question,
        context: buildAssistantContext(stage, intakeForm, editablePlan, proposal),
        stage,
      }),
    onSuccess: (result) => {
      setAssistantMessages((prev) => [...prev, { role: "assistant", text: result.response }])
      setActivePolicy(result.token_policy)
    },
    onError: (error: unknown) => {
      const text =
        error instanceof Error ? error.message : "The assistant could not answer right now."
      setAssistantMessages((prev) => [...prev, { role: "assistant", text }])
    },
  })

  const updateField = (field: keyof IntakeAnswers, value: string) => {
    setIntakeForm((prev) => ({ ...prev, [field]: value }))
  }

  const resetDiscovery = () => {
    setIntakeForm(emptyForm)
    setPlanData(null)
    setEditablePlan("")
    setProposal("")
    setProposalGuidance("")
    setProposalTitle("")
    setAssistantMessages([])
    setSaveMessage("")
  }

  const sendAssistantMessage = () => {
    const question = assistantInput.trim()
    if (!question || !selectedClientId || assistantMutation.isPending) return
    setAssistantMessages((prev) => [...prev, { role: "user", text: question }])
    setAssistantInput("")
    assistantMutation.mutate(question)
  }

  const copyProposal = async () => {
    if (!proposal) return
    await navigator.clipboard.writeText(proposal)
  }

  const canGeneratePlan = Boolean(selectedClientId && intakeForm.practiceName.trim())
  const usagePercent = activePolicy
    ? Math.min(
        100,
        Math.round(
          (activePolicy.current_month_tokens_used / activePolicy.monthly_token_limit) * 100,
        ),
      )
    : 0

  const reveal = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
      }

  return (
    <div className="consulting-app">
      <div className="app-shell app-shell--consulting">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">C</div>
            <div>
              <div className="brand-name">Consulting Workspace</div>
              <div className="muted">Client scoped</div>
            </div>
          </div>

          <div className="field">
            <label>Client</label>
            <select
              className="workspace-select"
              value={selectedClientId}
              onChange={(event) => setSelectedClientId(event.target.value)}
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>

          {currentClient && (
            <div className="client-summary">
              <div className="client-summary__name">{currentClient.name}</div>
              <div className="client-summary__meta">{currentClient.guardrail_level} policy</div>
            </div>
          )}

          <div className="nav">
            {stages.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStage(item.id)}
                className={`nav-button ${stage === item.id ? "active" : ""}`}
              >
                <span className="icon">{item.icon}</span>
                <div className="nav-label">{item.label}</div>
              </button>
            ))}
          </div>

          {activePolicy && (
            <div className="budget-card">
              <div className="budget-card__top">
                <div>
                  <div className="eyebrow">Usage</div>
                  <div className="step-title">{currentClient?.name || "Client"}</div>
                </div>
                <div className="budget-card__value">{usagePercent}%</div>
              </div>
              <div className="budget-bar">
                <span style={{ width: `${usagePercent}%` }} />
              </div>
              <div className="budget-meta">
                <span>{activePolicy.current_month_tokens_used.toLocaleString()} used</span>
                <span>{activePolicy.remaining_tokens.toLocaleString()} left</span>
              </div>
              <div className="budget-meta">
                <span>In {activePolicy.max_input_tokens.toLocaleString()}</span>
                <span>Out {activePolicy.max_output_tokens.toLocaleString()}</span>
              </div>
            </div>
          )}
        </aside>

        <main className="main">
          <motion.div className="top-bar card workspace-hero" {...reveal}>
            <div>
              <div className="eyebrow">Workspace</div>
              <h1 className="workspace-title">{stageTitle(stage)}</h1>
              <p className="muted workspace-subtitle">{stageSubtitle(stage)}</p>
            </div>
            <div className="top-actions">
              {currentClient && <div className="status-dot">{currentClient.name}</div>}
              <div className="status-dot">{currentClient?.guardrail_level || "standard"}</div>
            </div>
          </motion.div>

          {clients.length === 0 ? (
            <div className="card empty-state">
              <div className="step-title">No clients</div>
              <div className="muted">Create a client to start an engagement.</div>
            </div>
          ) : (
            <div className="workspace-grid">
              <div className="page-body">
                {stage === "discovery" && (
                  <motion.div className="page" {...reveal}>
                    <div className="page-header">
                      <div className="header-actions">
                        <button className="btn ghost" type="button" onClick={resetDiscovery}>
                          Reset
                        </button>
                        <button
                          className="btn primary"
                          type="button"
                          onClick={() => planMutation.mutate()}
                          disabled={!canGeneratePlan || planMutation.isPending}
                        >
                          {planMutation.isPending ? "Building..." : "Build plan"}
                        </button>
                      </div>
                    </div>

                    <motion.div
                      className="card form-card feature-surface"
                      whileHover={reduceMotion ? undefined : { y: -2 }}
                      transition={{ duration: 0.18 }}
                    >
                      <div className="section">
                        <div className="section-heading">
                          <div className="eyebrow">Practice basics</div>
                        </div>
                        <div className="grid two-col">
                          <Field label="Practice name">
                            <input
                              value={intakeForm.practiceName}
                              onChange={(event) => updateField("practiceName", event.target.value)}
                            />
                          </Field>
                          <Field label="Primary contact">
                            <input
                              value={intakeForm.contactName}
                              onChange={(event) => updateField("contactName", event.target.value)}
                            />
                          </Field>
                          <Field label="Specialty">
                            <input
                              value={intakeForm.specialty}
                              onChange={(event) => updateField("specialty", event.target.value)}
                            />
                          </Field>
                          <Field label="Location">
                            <input
                              value={intakeForm.location}
                              onChange={(event) => updateField("location", event.target.value)}
                            />
                          </Field>
                          <Field label="Locations">
                            <input
                              value={intakeForm.numLocations}
                              onChange={(event) => updateField("numLocations", event.target.value)}
                            />
                          </Field>
                        </div>
                      </div>

                      <div className="section">
                        <div className="section-heading">
                          <div className="eyebrow">Scale</div>
                        </div>
                        <div className="grid three-col">
                          <Field label="Providers">
                            <input
                              value={intakeForm.numProviders}
                              onChange={(event) => updateField("numProviders", event.target.value)}
                            />
                          </Field>
                          <Field label="Staff">
                            <input
                              value={intakeForm.numStaff}
                              onChange={(event) => updateField("numStaff", event.target.value)}
                            />
                          </Field>
                          <Field label="Exam rooms">
                            <input
                              value={intakeForm.numExamRooms}
                              onChange={(event) => updateField("numExamRooms", event.target.value)}
                            />
                          </Field>
                        </div>
                      </div>

                      <div className="section">
                        <div className="section-heading">
                          <div className="eyebrow">Systems</div>
                        </div>
                        <Field label="Current EHR / EMR">
                          <input
                            value={intakeForm.currentEHR}
                            onChange={(event) => updateField("currentEHR", event.target.value)}
                          />
                        </Field>
                        <Field label="Current IT environment">
                          <textarea
                            value={intakeForm.currentITSummary}
                            onChange={(event) => updateField("currentITSummary", event.target.value)}
                          />
                        </Field>
                      </div>

                      <div className="section">
                        <div className="section-heading">
                          <div className="eyebrow">Pain points</div>
                        </div>
                        <div className="grid two-col">
                          <Field label="Pain points">
                            <textarea
                              value={intakeForm.painPoints}
                              onChange={(event) => updateField("painPoints", event.target.value)}
                            />
                          </Field>
                          <Field label="Compliance concerns">
                            <textarea
                              value={intakeForm.complianceConcerns}
                              onChange={(event) =>
                                updateField("complianceConcerns", event.target.value)
                              }
                            />
                          </Field>
                        </div>
                      </div>

                      <div className="section">
                        <div className="section-heading">
                          <div className="eyebrow">Commercials</div>
                        </div>
                        <div className="grid three-col">
                          <Field label="Budget">
                            <input
                              value={intakeForm.budget}
                              onChange={(event) => updateField("budget", event.target.value)}
                            />
                          </Field>
                          <Field label="Timeline">
                            <input
                              value={intakeForm.timeline}
                              onChange={(event) => updateField("timeline", event.target.value)}
                            />
                          </Field>
                          <Field label="Hosting preference">
                            <input
                              value={intakeForm.hostingPreference}
                              onChange={(event) =>
                                updateField("hostingPreference", event.target.value)
                              }
                            />
                          </Field>
                        </div>
                      </div>

                      <Field label="Additional notes">
                        <textarea
                          value={intakeForm.extraNotes}
                          onChange={(event) => updateField("extraNotes", event.target.value)}
                        />
                      </Field>

                      {planMutation.isError && (
                        <div className="error">Planning failed. Check policy or backend logs.</div>
                      )}
                    </motion.div>
                  </motion.div>
                )}

                {stage === "plan" && (
                  <motion.div className="page" {...reveal}>
                    <div className="page-header">
                      <div className="header-actions">
                        <button className="btn ghost" type="button" onClick={() => setStage("discovery")}>
                          Back
                        </button>
                        <button
                          className="btn primary"
                          type="button"
                          onClick={() => proposalMutation.mutate()}
                          disabled={!editablePlan.trim() || proposalMutation.isPending}
                        >
                          {proposalMutation.isPending ? "Generating..." : "Generate proposal"}
                        </button>
                      </div>
                    </div>

                    {!planData ? (
                      <div className="card empty-state">
                        <div className="step-title">No plan</div>
                        <div className="muted">Build the plan from discovery first.</div>
                      </div>
                    ) : (
                      <>
                      <div className="workflow-panels">
                        {planData.sections.map((section) => (
                            <motion.div
                              key={section.title}
                              className="card info-card feature-surface"
                              whileHover={reduceMotion ? undefined : { y: -2, rotateX: 0.3 }}
                              transition={{ duration: 0.18 }}
                            >
                              <div className="eyebrow">{section.title}</div>
                              <p className="workspace-copy">{section.content}</p>
                            </motion.div>
                          ))}
                      </div>

                        <div className="card feature-surface">
                          <div className="section-heading">
                            <div className="eyebrow">Follow-up questions</div>
                          </div>
                          <div className="question-list">
                            {planData.follow_up_questions.map((question) => (
                              <div key={question} className="question-item">
                                <span className="question-item__bullet">•</span>
                                <span>{question}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="card feature-surface">
                          <div className="section-heading">
                            <div className="eyebrow">Working draft</div>
                          </div>
                          <textarea
                            className="input-area"
                            value={editablePlan}
                            onChange={(event) => setEditablePlan(event.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                {stage === "proposal" && (
                  <motion.div className="page" {...reveal}>
                    <div className="page-header">
                      <div className="header-actions">
                        <button className="btn ghost" type="button" onClick={() => setStage("plan")}>
                          Back
                        </button>
                        <button
                          className="btn secondary"
                          type="button"
                          onClick={() => proposalMutation.mutate()}
                          disabled={!editablePlan.trim() || proposalMutation.isPending}
                        >
                          Regenerate
                        </button>
                      </div>
                    </div>

                    <div className="card feature-surface">
                      <div className="section-heading">
                        <div className="eyebrow">Guidance</div>
                      </div>
                      <textarea
                        className="input-area compact"
                        value={proposalGuidance}
                        onChange={(event) => setProposalGuidance(event.target.value)}
                      />
                    </div>

                    <div className="card output-card proposal-surface">
                      <div className="grid two-col">
                        <Field label="Proposal title">
                          <input
                            value={proposalTitle}
                            onChange={(event) => setProposalTitle(event.target.value)}
                          />
                        </Field>
                      </div>
                      <textarea
                        className="input-area"
                        value={proposal}
                        onChange={(event) => setProposal(event.target.value)}
                      />
                      <div className="button-row">
                        <button className="btn ghost" type="button" onClick={copyProposal} disabled={!proposal}>
                          Copy
                        </button>
                        <button
                          className="btn primary"
                          type="button"
                          onClick={() => saveProposalMutation.mutate()}
                          disabled={!proposal.trim() || saveProposalMutation.isPending}
                        >
                          {saveProposalMutation.isPending ? "Saving..." : "Save draft"}
                        </button>
                        {saveMessage && <span className="muted">{saveMessage}</span>}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              <motion.aside
                className="assistant-panel card assistant-surface"
                {...reveal}
                transition={{ duration: 0.48, delay: reduceMotion ? 0 : 0.08 }}
              >
                <div className="assistant-panel__header">
                  <div className="eyebrow">Assistant</div>
                  <div className="assistant-chip">
                    <FaComments />
                    {stage}
                  </div>
                </div>

                <div className="assistant-messages">
                  {assistantMessages.length === 0 ? (
                    <div className="chat-empty">
                      <div className="step-title">No messages yet</div>
                    </div>
                  ) : (
                    assistantMessages.map((message, index) => (
                      <div
                        key={`${message.role}-${index}`}
                        className={`chat-message ${message.role === "assistant" ? "agent" : "user"}`}
                      >
                        <div className="chat-label">{message.role === "assistant" ? "Assistant" : "You"}</div>
                        <div className="chat-bubble">{message.text}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="assistant-hints">
                  {assistantPromptSuggestions(stage).map((hint) => (
                    <button
                      key={hint}
                      type="button"
                      className="assistant-hint"
                      onClick={() => setAssistantInput(hint)}
                    >
                      {hint}
                    </button>
                  ))}
                </div>

                <div className="chat-input">
                  <input
                    placeholder="Ask..."
                    value={assistantInput}
                    onChange={(event) => setAssistantInput(event.target.value)}
                    onKeyDown={(event) => event.key === "Enter" && sendAssistantMessage()}
                  />
                  <button
                    className="btn primary"
                    type="button"
                    onClick={sendAssistantMessage}
                    disabled={!selectedClientId || assistantMutation.isPending}
                  >
                    {assistantMutation.isPending ? "Sending..." : "Send"}
                  </button>
                </div>
              </motion.aside>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

function stageTitle(stage: WorkspaceStage) {
  if (stage === "plan") return "Internal plan"
  if (stage === "proposal") return "Proposal"
  return "Discovery"
}

function stageSubtitle(stage: WorkspaceStage) {
  if (stage === "plan") return "Refine the internal draft before client-facing output."
  if (stage === "proposal") return "Polish the deliverable and save the working version."
  return "Capture the engagement cleanly and move fast."
}

function assistantPromptSuggestions(stage: WorkspaceStage) {
  if (stage === "discovery") {
    return [
      "What is missing from discovery?",
      "What should I clarify next?",
      "What risks are already visible?",
    ]
  }
  if (stage === "plan") {
    return [
      "Challenge the assumptions in this plan.",
      "Tighten the rollout phases.",
      "What would a client push back on?",
    ]
  }
  return [
    "Make this more executive-ready.",
    "Tighten the scope language.",
    "Sharpen the next steps.",
  ]
}

function buildAssistantContext(
  stage: WorkspaceStage,
  intakeForm: IntakeAnswers,
  editablePlan: string,
  proposal: string,
) {
  if (stage === "discovery") {
    return `Current intake notes:\n${JSON.stringify(intakeForm, null, 2)}`
  }
  if (stage === "plan") {
    return `Current internal plan:\n${editablePlan}`
  }
  return `Current internal plan:\n${editablePlan}\n\nCurrent proposal draft:\n${proposal}`
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  )
}

export default ConsultingApp
