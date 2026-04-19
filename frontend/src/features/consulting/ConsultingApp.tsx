import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { motion, useReducedMotion } from "framer-motion"
import {
  FaClipboardList,
  FaComments,
  FaFileAlt,
  FaLightbulb,
  FaMicrophone,
  FaRegCircle,
  FaUpload,
  FaWaveSquare,
} from "react-icons/fa"

import {
  captureVoiceAnswer,
  type ClientTokenPolicy,
  fetchClients,
  fetchClientTokenPolicy,
  generateWorkflowPlan,
  generateWorkflowProposal,
  importTranscriptToIntake,
  saveProposalDraft,
  sendWorkflowChat,
  type ConsultingPlanResponse,
  type IntakeAnswers,
  type TranscriptImportResponse,
  type VoiceCaptureResponse,
} from "./api"
import "./styles.css"

type WorkspaceStage = "discovery" | "plan" | "proposal"
type CaptureMode = "voice" | "transcript" | "manual"

type AssistantMessage = {
  role: "user" | "assistant"
  text: string
}

type IntakeSignal = {
  confidence: number
  status: string
  sourceExcerpt: string | null
}

type IntakeInsight = {
  transcriptSummary?: string
  missingFields: string[]
  assumptions: string[]
  nextStep: string
}

type IntakeFieldConfig = {
  key: keyof IntakeAnswers
  label: string
  prompt: string
  group: string
  multiline?: boolean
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

const captureModes: Array<{ id: CaptureMode; label: string; icon: ReactNode }> = [
  { id: "voice", label: "Voice intake", icon: <FaMicrophone /> },
  { id: "transcript", label: "Transcript import", icon: <FaUpload /> },
  { id: "manual", label: "Manual review", icon: <FaClipboardList /> },
]

const intakeFields: IntakeFieldConfig[] = [
  {
    key: "practiceName",
    label: "Practice name",
    prompt: "What is the practice name?",
    group: "Practice basics",
  },
  {
    key: "contactName",
    label: "Primary contact",
    prompt: "Who is the main contact for this engagement?",
    group: "Practice basics",
  },
  {
    key: "specialty",
    label: "Specialty",
    prompt: "What type of practice is this?",
    group: "Practice basics",
  },
  {
    key: "location",
    label: "Location",
    prompt: "Where is the practice based?",
    group: "Practice basics",
  },
  {
    key: "numLocations",
    label: "Locations",
    prompt: "How many locations are in scope?",
    group: "Practice basics",
  },
  {
    key: "numProviders",
    label: "Providers",
    prompt: "How many doctors, nurse practitioners, or PAs are in scope?",
    group: "Scale",
  },
  {
    key: "numStaff",
    label: "Staff",
    prompt: "How many total staff members are in scope?",
    group: "Scale",
  },
  {
    key: "numExamRooms",
    label: "Exam rooms",
    prompt: "How many exam rooms or patient rooms are in scope?",
    group: "Scale",
  },
  {
    key: "currentEHR",
    label: "Current EHR / EMR",
    prompt: "What EHR or EMR system do they use today?",
    group: "Systems",
  },
  {
    key: "currentITSummary",
    label: "Current IT environment",
    prompt: "Describe the current IT environment.",
    group: "Systems",
    multiline: true,
  },
  {
    key: "painPoints",
    label: "Pain points",
    prompt: "What are the main pain points or problems?",
    group: "Pain points",
    multiline: true,
  },
  {
    key: "complianceConcerns",
    label: "Compliance concerns",
    prompt: "What compliance or security concerns matter here?",
    group: "Pain points",
    multiline: true,
  },
  {
    key: "budget",
    label: "Budget",
    prompt: "What budget has the client given or implied?",
    group: "Commercials",
  },
  {
    key: "timeline",
    label: "Timeline",
    prompt: "What timeline or deadline is driving the engagement?",
    group: "Commercials",
  },
  {
    key: "hostingPreference",
    label: "Hosting preference",
    prompt: "Do they want on-prem, cloud, or hybrid?",
    group: "Commercials",
  },
  {
    key: "extraNotes",
    label: "Additional notes",
    prompt: "Capture anything else that matters for the engagement.",
    group: "Commercials",
    multiline: true,
  },
]

const groupedFields = intakeFields.reduce<Record<string, IntakeFieldConfig[]>>((acc, field) => {
  acc[field.group] = acc[field.group] || []
  acc[field.group].push(field)
  return acc
}, {})

function ConsultingApp() {
  const reduceMotion = useReducedMotion()
  const [stage, setStage] = useState<WorkspaceStage>("discovery")
  const [captureMode, setCaptureMode] = useState<CaptureMode>("voice")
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
  const [fieldSignals, setFieldSignals] = useState<Partial<Record<keyof IntakeAnswers, IntakeSignal>>>({})
  const [insight, setInsight] = useState<IntakeInsight>({
    missingFields: [],
    assumptions: [],
    nextStep: "Capture enough discovery detail to build the internal plan.",
  })
  const [activeVoiceField, setActiveVoiceField] = useState<keyof IntakeAnswers>("practiceName")
  const [lastTranscript, setLastTranscript] = useState("")
  const [transcriptInput, setTranscriptInput] = useState("")
  const [recordingError, setRecordingError] = useState("")
  const [isRecording, setIsRecording] = useState(false)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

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
    setFieldSignals({})
    setInsight({
      missingFields: [],
      assumptions: [],
      nextStep: "Capture enough discovery detail to build the internal plan.",
    })
    setLastTranscript("")
    setTranscriptInput("")
    setCaptureMode("voice")
    setActiveVoiceField("practiceName")
    setStage("discovery")
  }, [selectedClientId])

  useEffect(() => {
    return () => {
      stopStream()
    }
  }, [])

  const currentClient = useMemo(
    () => clients.find((client) => client.id === selectedClientId) ?? null,
    [clients, selectedClientId],
  )

  const currentVoiceField = intakeFields.find((field) => field.key === activeVoiceField) || intakeFields[0]
  const activeVoiceIndex = intakeFields.findIndex((field) => field.key === activeVoiceField)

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

  const voiceMutation = useMutation({
    mutationFn: (blob: Blob) =>
      captureVoiceAnswer({
        clientId: selectedClientId,
        fieldKey: activeVoiceField,
        answers: intakeForm,
        audio: blob,
        fileName: "voice-answer.webm",
      }),
    onSuccess: (result) => {
      applyIntakeAutomation(result)
      setLastTranscript(result.transcript)
      if (result.autoAdvanceField && isIntakeField(result.autoAdvanceField)) {
        setActiveVoiceField(result.autoAdvanceField)
      }
      setRecordingError("")
    },
    onError: (error: unknown) => {
      setRecordingError(error instanceof Error ? error.message : "Voice capture failed.")
    },
  })

  const transcriptImportMutation = useMutation({
    mutationFn: () =>
      importTranscriptToIntake({
        clientId: selectedClientId,
        transcript: transcriptInput.trim(),
        source: "transcript_upload",
        existingAnswers: intakeForm,
      }),
    onSuccess: (result) => {
      applyIntakeAutomation(result)
      setLastTranscript(result.transcriptSummary)
      setRecordingError("")
      const firstMissing = result.missingFields.find(isIntakeField)
      if (firstMissing) {
        setActiveVoiceField(firstMissing)
      }
      setCaptureMode("manual")
    },
    onError: (error: unknown) => {
      setRecordingError(error instanceof Error ? error.message : "Transcript import failed.")
    },
  })

  const updateField = (field: keyof IntakeAnswers, value: string) => {
    setIntakeForm((prev) => ({ ...prev, [field]: value }))
  }

  const resetDiscovery = () => {
    stopRecordingIfNeeded()
    setIntakeForm(emptyForm)
    setPlanData(null)
    setEditablePlan("")
    setProposal("")
    setProposalGuidance("")
    setProposalTitle("")
    setAssistantMessages([])
    setSaveMessage("")
    setFieldSignals({})
    setInsight({
      missingFields: [],
      assumptions: [],
      nextStep: "Capture enough discovery detail to build the internal plan.",
    })
    setLastTranscript("")
    setTranscriptInput("")
    setRecordingError("")
    setActiveVoiceField("practiceName")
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

  const startRecording = async () => {
    if (!selectedClientId || voiceMutation.isPending) return
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("Voice intake is not supported in this browser.")
      return
    }
    try {
      setRecordingError("")
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        })
        stopStream()
        setIsRecording(false)
        if (blob.size > 0) {
          voiceMutation.mutate(blob)
        }
      }
      recorder.start()
      setIsRecording(true)
    } catch (error) {
      setRecordingError(error instanceof Error ? error.message : "Microphone access failed.")
      stopStream()
    }
  }

  const stopRecordingIfNeeded = () => {
    if (!recorderRef.current || recorderRef.current.state === "inactive") {
      stopStream()
      setIsRecording(false)
      return
    }
    recorderRef.current.stop()
  }

  const loadTranscriptFile = async (file: File | null) => {
    if (!file) return
    const text = await file.text()
    setTranscriptInput(text)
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

  function applyIntakeAutomation(result: TranscriptImportResponse | VoiceCaptureResponse) {
    setIntakeForm(result.answers)
    setActivePolicy(result.token_policy)
    setInsight({
      transcriptSummary: "transcriptSummary" in result ? result.transcriptSummary : result.transcript,
      missingFields: result.missingFields,
      assumptions: result.assumptions,
      nextStep: result.nextStep,
    })
    setFieldSignals((prev) => {
      const next = { ...prev }
      for (const suggestion of result.suggestedAnswers) {
        if (!isIntakeField(suggestion.fieldKey)) continue
        next[suggestion.fieldKey] = {
          confidence: suggestion.confidence,
          status: suggestion.status,
          sourceExcerpt: suggestion.sourceExcerpt,
        }
      }
      return next
    })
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

                    <div className="capture-mode-bar card feature-surface">
                      <div className="capture-mode-bar__header">
                        <div>
                          <div className="eyebrow">Capture mode</div>
                          <div className="step-title">One intake object, multiple inputs</div>
                        </div>
                        <div className="muted">
                          {insight.nextStep}
                        </div>
                      </div>
                      <div className="capture-mode-tabs">
                        {captureModes.map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            className={`capture-mode-tab ${captureMode === mode.id ? "active" : ""}`}
                            onClick={() => setCaptureMode(mode.id)}
                          >
                            <span className="icon">{mode.icon}</span>
                            <span>{mode.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {captureMode === "voice" && (
                      <motion.div className="card feature-surface voice-panel" {...reveal}>
                        <div className="voice-panel__header">
                          <div>
                            <div className="eyebrow">Voice-first intake</div>
                            <div className="step-title">{currentVoiceField.label}</div>
                            <p className="muted">{currentVoiceField.prompt}</p>
                          </div>
                          <div className="voice-panel__progress">
                            <span>
                              {activeVoiceIndex + 1} / {intakeFields.length}
                            </span>
                          </div>
                        </div>

                        <div className="voice-controls">
                          <button
                            className={`btn primary ${isRecording ? "is-recording" : ""}`}
                            type="button"
                            onClick={isRecording ? stopRecordingIfNeeded : startRecording}
                            disabled={!selectedClientId || voiceMutation.isPending}
                          >
                            <FaMicrophone />
                            {isRecording
                              ? "Stop capture"
                              : voiceMutation.isPending
                                ? "Transcribing..."
                                : "Record answer"}
                          </button>
                          <button
                            className="btn ghost"
                            type="button"
                            onClick={() =>
                              setActiveVoiceField(
                                intakeFields[Math.max(0, activeVoiceIndex - 1)].key,
                              )
                            }
                            disabled={activeVoiceIndex === 0}
                          >
                            Previous
                          </button>
                          <button
                            className="btn ghost"
                            type="button"
                            onClick={() =>
                              setActiveVoiceField(
                                intakeFields[Math.min(intakeFields.length - 1, activeVoiceIndex + 1)].key,
                              )
                            }
                            disabled={activeVoiceIndex === intakeFields.length - 1}
                          >
                            Next
                          </button>
                        </div>

                        <div className="voice-meta-grid">
                          <div className="voice-live card-shell">
                            <div className="eyebrow">Latest transcript</div>
                            <div className="voice-transcript">
                              {lastTranscript || "Record an answer to capture transcript and auto-fill the intake."}
                            </div>
                          </div>
                          <div className="voice-live card-shell">
                            <div className="eyebrow">Auto-fill status</div>
                            <div className="voice-autofill-list">
                              {currentVoiceField && fieldSignals[currentVoiceField.key] ? (
                                <div className="signal-chip">
                                  <FaWaveSquare />
                                  {Math.round((fieldSignals[currentVoiceField.key]?.confidence || 0) * 100)}% confidence
                                </div>
                              ) : (
                                <div className="muted">No extracted answer yet.</div>
                              )}
                              {insight.missingFields.length > 0 && (
                                <div className="muted">
                                  {insight.missingFields.length} key fields still unresolved
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {recordingError && <div className="error">{recordingError}</div>}
                      </motion.div>
                    )}

                    {captureMode === "transcript" && (
                      <motion.div className="card feature-surface transcript-panel" {...reveal}>
                        <div className="section-heading">
                          <div>
                            <div className="eyebrow">Transcript import</div>
                            <div className="step-title">Paste or upload a meeting transcript</div>
                          </div>
                          <div className="header-actions">
                            <label className="btn ghost transcript-upload">
                              <FaUpload />
                              Upload text
                              <input
                                type="file"
                                accept=".txt,.md,.vtt,.srt"
                                onChange={(event) => {
                                  const file = event.target.files?.[0] || null
                                  void loadTranscriptFile(file)
                                }}
                              />
                            </label>
                            <button
                              className="btn primary"
                              type="button"
                              onClick={() => transcriptImportMutation.mutate()}
                              disabled={!selectedClientId || !transcriptInput.trim() || transcriptImportMutation.isPending}
                            >
                              {transcriptImportMutation.isPending ? "Importing..." : "Extract intake"}
                            </button>
                          </div>
                        </div>
                        <textarea
                          className="input-area transcript-area"
                          value={transcriptInput}
                          onChange={(event) => setTranscriptInput(event.target.value)}
                          placeholder="Paste a Zoom or meeting transcript here..."
                        />
                        {recordingError && <div className="error">{recordingError}</div>}
                      </motion.div>
                    )}

                    <motion.div
                      className="card form-card feature-surface"
                      whileHover={reduceMotion ? undefined : { y: -2 }}
                      transition={{ duration: 0.18 }}
                    >
                      {Object.entries(groupedFields).map(([group, fields]) => (
                        <div className="section" key={group}>
                          <div className="section-heading">
                            <div className="eyebrow">{group}</div>
                          </div>
                          <div className={`grid ${fields.some((item) => item.multiline) ? "two-col" : fields.length > 2 ? "three-col" : "two-col"}`}>
                            {fields.map((field) => (
                              <Field
                                key={field.key}
                                label={field.label}
                                badge={renderFieldSignal(fieldSignals[field.key])}
                                onLabelClick={() => setActiveVoiceField(field.key)}
                              >
                                {field.multiline ? (
                                  <textarea
                                    value={intakeForm[field.key]}
                                    onChange={(event) => updateField(field.key, event.target.value)}
                                  />
                                ) : (
                                  <input
                                    value={intakeForm[field.key]}
                                    onChange={(event) => updateField(field.key, event.target.value)}
                                  />
                                )}
                              </Field>
                            ))}
                          </div>
                        </div>
                      ))}

                      {planMutation.isError && (
                        <div className="error">Planning failed. Check policy or backend logs.</div>
                      )}
                    </motion.div>

                    <div className="card feature-surface insights-panel">
                      <div className="section-heading">
                        <div>
                          <div className="eyebrow">Automation review</div>
                          <div className="step-title">Resolve only what still matters</div>
                        </div>
                      </div>

                      <div className="insights-grid">
                        <div className="card-shell">
                          <div className="eyebrow">Transcript summary</div>
                          <div className="workspace-copy">
                            {insight.transcriptSummary || "Transcript-backed extraction appears here after voice capture or transcript import."}
                          </div>
                        </div>
                        <div className="card-shell">
                          <div className="eyebrow">Missing fields</div>
                          {insight.missingFields.length > 0 ? (
                            <div className="chip-cloud">
                              {insight.missingFields.map((field) => (
                                <button
                                  key={field}
                                  type="button"
                                  className="signal-chip signal-chip--muted"
                                  onClick={() => {
                                    if (isIntakeField(field)) setActiveVoiceField(field)
                                    setCaptureMode("voice")
                                  }}
                                >
                                  <FaRegCircle />
                                  {labelForField(field)}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="muted">No major gaps flagged right now.</div>
                          )}
                        </div>
                        <div className="card-shell">
                          <div className="eyebrow">Assumptions</div>
                          {insight.assumptions.length > 0 ? (
                            <div className="question-list">
                              {insight.assumptions.map((item) => (
                                <div key={item} className="question-item">
                                  <span className="question-item__bullet">•</span>
                                  <span>{item}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="muted">No explicit assumptions captured yet.</div>
                          )}
                        </div>
                      </div>
                    </div>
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

  function stopStream() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    recorderRef.current = null
    chunksRef.current = []
  }
}

function stageTitle(stage: WorkspaceStage) {
  if (stage === "plan") return "Internal plan"
  if (stage === "proposal") return "Proposal"
  return "Discovery workspace"
}

function stageSubtitle(stage: WorkspaceStage) {
  if (stage === "plan") return "Refine the internal draft before client-facing output."
  if (stage === "proposal") return "Polish the deliverable and save the working version."
  return "Capture discovery once, normalize it, and only resolve the remaining gaps."
}

function assistantPromptSuggestions(stage: WorkspaceStage) {
  if (stage === "discovery") {
    return [
      "What is still missing from this intake?",
      "Which answers are weak or contradictory?",
      "What follow-up questions matter most?",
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

function renderFieldSignal(signal: IntakeSignal | undefined) {
  if (!signal) return null
  return (
    <span className={`signal-chip ${signal.status === "ready" ? "signal-chip--ready" : "signal-chip--muted"}`}>
      <FaWaveSquare />
      {Math.round(signal.confidence * 100)}%
    </span>
  )
}

function labelForField(fieldKey: string) {
  return intakeFields.find((field) => field.key === fieldKey)?.label || fieldKey
}

function isIntakeField(value: string): value is keyof IntakeAnswers {
  return intakeFields.some((field) => field.key === value)
}

function Field({
  label,
  children,
  badge,
  onLabelClick,
}: {
  label: string
  children: ReactNode
  badge?: ReactNode
  onLabelClick?: () => void
}) {
  return (
    <div className="field">
      <label className={onLabelClick ? "field-label field-label--interactive" : "field-label"} onClick={onLabelClick}>
        <span>{label}</span>
        {badge}
      </label>
      {children}
    </div>
  )
}

export default ConsultingApp
