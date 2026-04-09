import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  Building2,
  CheckCircle2,
  Clock3,
  FileText,
  FolderKanban,
  FolderOpen,
  Link2,
  MessageSquare,
  Pencil,
  SendHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  convertProposalDraft,
  deleteClient,
  deleteProposalDraft,
  fetchClient,
  fetchProposalDrafts,
  fetchProposalVersions,
  shareProposalDraft,
  type ProposalDraftRecord,
  saveProposalDraft,
  updateClient,
  updateProposalDraft,
} from "@/features/consulting/api"
import { fetchMeetings } from "@/features/dashboard/api"
import {
  createConsultantPortalFile,
  createConsultantPortalMessage,
  createConsultantPortalOpenItem,
  createConsultantPortalUpdate,
  deleteConsultantPortalFile,
  fetchConsultantPortalFiles,
  fetchConsultantPortalMessages,
  fetchConsultantPortalOpenItems,
  fetchConsultantPortalUpdates,
  updateConsultantPortalOpenItem,
} from "@/features/portal/api"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/client/$clientId")({
  component: ClientFilePage,
  head: () => ({
    meta: [
      {
        title: "Client File - ConsultWAI",
      },
    ],
  }),
})

function startOfQuarter() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString()
}

function endOfNextQuarter() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + 6, 0, 23, 59, 59, 999).toISOString()
}

function proposalStatusLabel(status: string) {
  switch (status) {
    case "approved":
      return "Approved"
    case "changes_requested":
      return "Changes requested"
    case "shared":
      return "Shared"
    case "converted":
      return "Converted"
    default:
      return "Draft"
  }
}

function proposalStatusTone(status: string) {
  switch (status) {
    case "approved":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
    case "changes_requested":
      return "border-amber-500/30 bg-amber-500/10 text-amber-600"
    case "shared":
      return "border-sky-500/30 bg-sky-500/10 text-sky-600"
    case "converted":
      return "border-violet-500/30 bg-violet-500/10 text-violet-600"
    default:
      return "border-border/70 bg-secondary/60 text-muted-foreground"
  }
}

function ClientFilePage() {
  const { user } = useAuth()
  const canManageTokenPolicy = Boolean(user?.is_superuser)
  const { clientId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [name, setName] = useState("")
  const [contactName, setContactName] = useState("")
  const [notes, setNotes] = useState("")
  const [monthlyTokenLimit, setMonthlyTokenLimit] = useState("120000")
  const [maxInputTokens, setMaxInputTokens] = useState("6000")
  const [maxOutputTokens, setMaxOutputTokens] = useState("1800")
  const [proposalTitle, setProposalTitle] = useState("")
  const [proposalContent, setProposalContent] = useState("")
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null)
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null)
  const [shareState, setShareState] = useState<{ draftId: string; link: string; expiresAt: string } | null>(null)
  const [portalFileTitle, setPortalFileTitle] = useState("")
  const [portalFileDescription, setPortalFileDescription] = useState("")
  const [portalFileName, setPortalFileName] = useState("")
  const [portalFileDataUrl, setPortalFileDataUrl] = useState("")
  const [portalUpdateTitle, setPortalUpdateTitle] = useState("")
  const [portalUpdateBody, setPortalUpdateBody] = useState("")
  const [portalOpenItemTitle, setPortalOpenItemTitle] = useState("")
  const [portalOpenItemDescription, setPortalOpenItemDescription] = useState("")
  const [portalOpenItemOwnerType, setPortalOpenItemOwnerType] = useState("consultant")
  const [portalMessageBody, setPortalMessageBody] = useState("")

  const { data: client, isLoading: clientLoading } = useQuery({
    queryKey: ["consulting-client", clientId],
    queryFn: () => fetchClient(clientId),
  })

  const { data: drafts = [], isLoading: draftsLoading } = useQuery({
    queryKey: ["consulting-proposal-drafts", clientId],
    queryFn: () => fetchProposalDrafts(clientId),
  })

  const { data: clientMeetings = [], isLoading: meetingsLoading } = useQuery({
    queryKey: ["client-meetings", clientId],
    queryFn: async () => {
      const meetings = await fetchMeetings(startOfQuarter(), endOfNextQuarter())
      return meetings.filter((meeting) => meeting.client_id === clientId)
    },
  })

  const { data: versions = [], isLoading: versionsLoading } = useQuery({
    queryKey: ["proposal-versions", selectedProposalId],
    queryFn: () => fetchProposalVersions(selectedProposalId ?? ""),
    enabled: Boolean(selectedProposalId),
  })

  const { data: portalFiles = [] } = useQuery({
    queryKey: ["portal-files", clientId],
    queryFn: () => fetchConsultantPortalFiles(clientId),
  })

  const { data: portalUpdates = [] } = useQuery({
    queryKey: ["portal-updates", clientId],
    queryFn: () => fetchConsultantPortalUpdates(clientId),
  })

  const { data: portalOpenItems = [] } = useQuery({
    queryKey: ["portal-open-items", clientId],
    queryFn: () => fetchConsultantPortalOpenItems(clientId),
  })

  const { data: portalMessages = [] } = useQuery({
    queryKey: ["portal-messages", clientId],
    queryFn: () => fetchConsultantPortalMessages(clientId),
  })

  useEffect(() => {
    if (!client) return
    setName(client.name)
    setContactName(client.contact_name ?? "")
    setNotes(client.notes ?? "")
    setMonthlyTokenLimit(String(client.monthly_token_limit))
    setMaxInputTokens(String(client.max_input_tokens))
    setMaxOutputTokens(String(client.max_output_tokens))
  }, [client])

  useEffect(() => {
    if (!drafts.length) {
      setSelectedProposalId(null)
      return
    }
    setSelectedProposalId((current) => {
      if (current && drafts.some((draft) => draft.id === current)) {
        return current
      }
      return drafts[0].id
    })
  }, [drafts])

  const selectedProposal = useMemo(
    () => drafts.find((draft) => draft.id === selectedProposalId) ?? null,
    [drafts, selectedProposalId],
  )

  const resetProposalForm = () => {
    setEditingDraftId(null)
    setProposalTitle("")
    setProposalContent("")
  }

  const invalidateClientData = async () => {
    await queryClient.invalidateQueries({ queryKey: ["consulting-clients"] })
    await queryClient.invalidateQueries({ queryKey: ["consulting-client", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["consulting-proposal-drafts"] })
    await queryClient.invalidateQueries({ queryKey: ["proposal-versions"] })
    await queryClient.invalidateQueries({ queryKey: ["client-meetings", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["portal-files", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["portal-updates", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["portal-open-items", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["portal-messages", clientId] })
    await queryClient.invalidateQueries({ queryKey: ["meetings"] })
    await queryClient.invalidateQueries({ queryKey: ["todos"] })
  }

  const updateClientMutation = useMutation({
    mutationFn: () =>
      updateClient(clientId, {
        name: name.trim(),
        contactName: contactName.trim() || undefined,
        notes: notes.trim() || undefined,
        ...(canManageTokenPolicy
          ? {
              monthlyTokenLimit: Number(monthlyTokenLimit) || client?.monthly_token_limit,
              maxInputTokens: Number(maxInputTokens) || client?.max_input_tokens,
              maxOutputTokens: Number(maxOutputTokens) || client?.max_output_tokens,
            }
          : {}),
      }),
    onSuccess: invalidateClientData,
  })

  const deleteClientMutation = useMutation({
    mutationFn: () => deleteClient(clientId),
    onSuccess: async () => {
      await invalidateClientData()
      navigate({ to: "/clients" })
    },
  })

  const createProposalMutation = useMutation({
    mutationFn: () =>
      saveProposalDraft({
        title: proposalTitle.trim(),
        content: proposalContent.trim(),
        clientId,
      }),
    onSuccess: async (draft) => {
      resetProposalForm()
      setSelectedProposalId(draft.id)
      await invalidateClientData()
    },
  })

  const updateProposalMutation = useMutation({
    mutationFn: () =>
      updateProposalDraft(editingDraftId ?? "", {
        title: proposalTitle.trim(),
        content: proposalContent.trim(),
        clientId,
      }),
    onSuccess: async (draft) => {
      resetProposalForm()
      setSelectedProposalId(draft.id)
      await invalidateClientData()
    },
  })

  const deleteProposalMutation = useMutation({
    mutationFn: (draftId: string) => deleteProposalDraft(draftId),
    onSuccess: async () => {
      setShareState(null)
      await invalidateClientData()
    },
  })

  const shareProposalMutation = useMutation({
    mutationFn: (draftId: string) => shareProposalDraft(draftId),
    onSuccess: async (result, draftId) => {
      setShareState({ draftId, link: result.share_link, expiresAt: result.expires_at })
      await invalidateClientData()
    },
  })

  const convertProposalMutation = useMutation({
    mutationFn: (draftId: string) => convertProposalDraft(draftId),
    onSuccess: async (draft) => {
      setSelectedProposalId(draft.id)
      await invalidateClientData()
    },
  })

  const createPortalFileMutation = useMutation({
    mutationFn: () =>
      createConsultantPortalFile(clientId, {
        title: portalFileTitle.trim(),
        description: portalFileDescription.trim() || undefined,
        file_name: portalFileName,
        file_data_url: portalFileDataUrl,
      }),
    onSuccess: async () => {
      setPortalFileTitle("")
      setPortalFileDescription("")
      setPortalFileName("")
      setPortalFileDataUrl("")
      await invalidateClientData()
    },
  })

  const deletePortalFileMutation = useMutation({
    mutationFn: (fileId: string) => deleteConsultantPortalFile(clientId, fileId),
    onSuccess: invalidateClientData,
  })

  const createPortalUpdateMutation = useMutation({
    mutationFn: () =>
      createConsultantPortalUpdate(clientId, {
        title: portalUpdateTitle.trim(),
        body: portalUpdateBody.trim(),
        category: "status_update",
      }),
    onSuccess: async () => {
      setPortalUpdateTitle("")
      setPortalUpdateBody("")
      await invalidateClientData()
    },
  })

  const createPortalOpenItemMutation = useMutation({
    mutationFn: () =>
      createConsultantPortalOpenItem(clientId, {
        title: portalOpenItemTitle.trim(),
        description: portalOpenItemDescription.trim() || undefined,
        owner_type: portalOpenItemOwnerType,
        status: "open",
      }),
    onSuccess: async () => {
      setPortalOpenItemTitle("")
      setPortalOpenItemDescription("")
      setPortalOpenItemOwnerType("consultant")
      await invalidateClientData()
    },
  })

  const updatePortalOpenItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: string }) =>
      updateConsultantPortalOpenItem(clientId, itemId, { status }),
    onSuccess: invalidateClientData,
  })

  const createPortalMessageMutation = useMutation({
    mutationFn: () => createConsultantPortalMessage(clientId, portalMessageBody.trim()),
    onSuccess: async () => {
      setPortalMessageBody("")
      await invalidateClientData()
    },
  })

  const handleClientSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    updateClientMutation.mutate()
  }

  const handleProposalSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!proposalTitle.trim() || !proposalContent.trim()) return
    if (editingDraftId) {
      updateProposalMutation.mutate()
      return
    }
    createProposalMutation.mutate()
  }

  const handleClientDelete = () => {
    if (!window.confirm("Delete this client? Linked proposals will no longer be in this client file.")) {
      return
    }
    deleteClientMutation.mutate()
  }

  const handleProposalDelete = (draftId: string) => {
    if (!window.confirm("Delete this proposal and all of its saved versions?")) {
      return
    }
    deleteProposalMutation.mutate(draftId)
    if (editingDraftId === draftId) {
      resetProposalForm()
    }
  }

  const handleProposalEdit = (draft: ProposalDraftRecord) => {
    setEditingDraftId(draft.id)
    setProposalTitle(draft.title)
    setProposalContent(draft.content)
  }

  const copyShareLink = async (link: string) => {
    await navigator.clipboard.writeText(link)
  }

  const handlePortalFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setPortalFileDataUrl(String(reader.result || ""))
      setPortalFileName(file.name)
      if (!portalFileTitle.trim()) {
        setPortalFileTitle(file.name)
      }
    }
    reader.readAsDataURL(file)
    event.target.value = ""
  }

  if (clientLoading) {
    return <div className="text-sm text-muted-foreground">Loading client file...</div>
  }

  if (!client) {
    return (
      <Card className="border-dashed border-border/70 bg-card/80">
        <CardContent className="pt-6 text-muted-foreground">Client not found.</CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-primary">Client file</p>
        <h1 className="text-2xl font-semibold">{client.name}</h1>
        <p className="text-muted-foreground">
          Update the client record, review meeting intelligence, and move proposals from draft to delivery.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="grid gap-6">
          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <Building2 className="size-4" />
                <span className="text-xs uppercase tracking-[0.18em]">Client details</span>
              </div>
              <CardTitle>Edit client</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={handleClientSave}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Client name</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Primary contact</label>
                  <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Notes</label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={8} />
                </div>
                {canManageTokenPolicy ? (
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Monthly token limit</label>
                      <Input
                        value={monthlyTokenLimit}
                        onChange={(e) => setMonthlyTokenLimit(e.target.value)}
                        inputMode="numeric"
                      />
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Max input tokens</label>
                      <Input
                        value={maxInputTokens}
                        onChange={(e) => setMaxInputTokens(e.target.value)}
                        inputMode="numeric"
                      />
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Max output tokens</label>
                      <Input
                        value={maxOutputTokens}
                        onChange={(e) => setMaxOutputTokens(e.target.value)}
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                      Token policy
                    </div>
                    <div className="mt-2 text-sm text-muted-foreground">
                      {client.monthly_token_limit.toLocaleString()} monthly tokens · input max{" "}
                      {client.max_input_tokens.toLocaleString()} · output max{" "}
                      {client.max_output_tokens.toLocaleString()}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Token policy changes are managed by a superuser.
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={updateClientMutation.isPending || !name.trim()}>
                    {updateClientMutation.isPending ? "Saving..." : "Save client"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleClientDelete}
                    disabled={deleteClientMutation.isPending}
                  >
                    {deleteClientMutation.isPending ? "Deleting..." : "Delete client"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="size-4" />
                <span className="text-xs uppercase tracking-[0.18em]">Meeting intelligence</span>
              </div>
              <CardTitle>Recent meeting sync</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {meetingsLoading && (
                <div className="text-sm text-muted-foreground">Loading meeting activity...</div>
              )}
              {!meetingsLoading && clientMeetings.length === 0 && (
                <div className="text-sm text-muted-foreground">
                  No client-linked meetings yet. Link a meeting on the dashboard and run analysis to sync it here.
                </div>
              )}
              {clientMeetings.map((meeting) => (
                <div key={meeting.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium">{meeting.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(meeting.start_datetime).toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                      {meeting.ai_summary ? "Analyzed" : "Scheduled"}
                    </div>
                  </div>
                  {meeting.ai_summary && (
                    <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                      {meeting.ai_summary}
                    </p>
                  )}
                  {(meeting.decision_log || meeting.next_steps) && (
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                          Decisions
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                          {meeting.decision_log || "No decision log yet."}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                          Next steps
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                          {meeting.next_steps || "No next steps yet."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6">
          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <FileText className="size-4" />
                <span className="text-xs uppercase tracking-[0.18em]">Proposal editor</span>
              </div>
              <CardTitle>{editingDraftId ? "Create next version" : "Add proposal to client file"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={handleProposalSave}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Proposal title</label>
                  <Input
                    value={proposalTitle}
                    onChange={(e) => setProposalTitle(e.target.value)}
                    placeholder="Consulting proposal draft"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Proposal content</label>
                  <Textarea
                    value={proposalContent}
                    onChange={(e) => setProposalContent(e.target.value)}
                    rows={14}
                    placeholder="Paste or draft the final proposal here..."
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    disabled={
                      !proposalTitle.trim() ||
                      !proposalContent.trim() ||
                      createProposalMutation.isPending ||
                      updateProposalMutation.isPending
                    }
                  >
                    {editingDraftId
                      ? updateProposalMutation.isPending
                        ? "Saving..."
                        : "Save new version"
                      : createProposalMutation.isPending
                        ? "Saving..."
                        : "Add proposal"}
                  </Button>
                  {editingDraftId && (
                    <Button type="button" variant="outline" onClick={resetProposalForm}>
                      Cancel edit
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <FolderKanban className="size-4" />
                <span className="text-xs uppercase tracking-[0.18em]">Proposal pipeline</span>
              </div>
              <CardTitle>Saved proposals</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              {draftsLoading && (
                <div className="text-sm text-muted-foreground">Loading proposals...</div>
              )}
              {!draftsLoading && drafts.length === 0 && (
                <div className="text-sm text-muted-foreground">
                  No proposals saved for this client yet.
                </div>
              )}
              {drafts.map((draft) => {
                const isSelected = selectedProposalId === draft.id
                return (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => setSelectedProposalId(draft.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-primary/40 bg-primary/5 shadow-sm"
                        : "border-border/70 bg-background/70 hover:-translate-y-0.5 hover:border-primary/30"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{draft.title}</div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          Updated {new Date(draft.updated_at).toLocaleString()}
                        </div>
                      </div>
                      <div
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] ${proposalStatusTone(draft.status)}`}
                      >
                        {proposalStatusLabel(draft.status)}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>Version {draft.version_number}</span>
                      <span>•</span>
                      <span>{draft.version_count} saved versions</span>
                    </div>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          {selectedProposal && (
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>{selectedProposal.title}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Manage sharing, feedback, version history, and conversion from one place.
                    </p>
                  </div>
                  <div
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] ${proposalStatusTone(selectedProposal.status)}`}
                  >
                    {proposalStatusLabel(selectedProposal.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap gap-3">
                  <Button type="button" variant="outline" onClick={() => handleProposalEdit(selectedProposal)}>
                    <Pencil className="size-4" />
                    New version from current
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => shareProposalMutation.mutate(selectedProposal.id)}
                    disabled={shareProposalMutation.isPending}
                  >
                    <Link2 className="size-4" />
                    {shareProposalMutation.isPending ? "Generating link..." : "Share with client"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => convertProposalMutation.mutate(selectedProposal.id)}
                    disabled={convertProposalMutation.isPending}
                  >
                    <FolderKanban className="size-4" />
                    {convertProposalMutation.isPending ? "Converting..." : "Convert to active project"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => handleProposalDelete(selectedProposal.id)}
                    disabled={deleteProposalMutation.isPending}
                  >
                    <Trash2 className="size-4" />
                    Delete proposal
                  </Button>
                </div>

                {shareState?.draftId === selectedProposal.id && (
                  <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium">Client share link ready</div>
                        <div className="mt-1 break-all text-sm text-muted-foreground">
                          {shareState.link}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          Expires {new Date(shareState.expiresAt).toLocaleString()}
                        </div>
                      </div>
                      <Button type="button" variant="secondary" onClick={() => copyShareLink(shareState.link)}>
                        Copy link
                      </Button>
                    </div>
                  </div>
                )}

                {selectedProposal.redline_notes && (
                  <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                      Client feedback
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                      {selectedProposal.redline_notes}
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
                    <Clock3 className="size-4" />
                    Version history
                  </div>
                  <div className="mt-3 grid gap-3">
                    {versionsLoading && (
                      <div className="text-sm text-muted-foreground">Loading versions...</div>
                    )}
                    {!versionsLoading &&
                      versions.map((version) => (
                        <div key={version.id} className="rounded-xl border border-border/70 bg-card/80 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="font-medium">Version {version.version_number}</div>
                              <div className="mt-1 text-xs text-muted-foreground">
                                Saved {new Date(version.created_at).toLocaleString()}
                              </div>
                            </div>
                            <div
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] ${proposalStatusTone(version.status)}`}
                            >
                              {proposalStatusLabel(version.status)}
                            </div>
                          </div>
                          {version.approved_at && (
                            <div className="mt-3 flex items-center gap-2 text-sm text-emerald-600">
                              <CheckCircle2 className="size-4" />
                              Approved {new Date(version.approved_at).toLocaleString()}
                            </div>
                          )}
                          <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                            {version.content}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <FolderOpen className="size-4" />
                  <span className="text-xs uppercase tracking-[0.18em]">Client portal</span>
                </div>
                <CardTitle>Shared files</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                  <Input value={portalFileTitle} onChange={(e) => setPortalFileTitle(e.target.value)} placeholder="File title" />
                  <Textarea value={portalFileDescription} onChange={(e) => setPortalFileDescription(e.target.value)} rows={3} placeholder="Optional file description" />
                  <Input type="file" onChange={handlePortalFileSelected} />
                  <Button
                    type="button"
                    onClick={() => createPortalFileMutation.mutate()}
                    disabled={!portalFileTitle.trim() || !portalFileDataUrl || createPortalFileMutation.isPending}
                  >
                    {createPortalFileMutation.isPending ? "Uploading..." : "Share file"}
                  </Button>
                </div>
                <div className="grid gap-3">
                  {portalFiles.length ? portalFiles.map((file) => (
                    <div key={file.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium">{file.title}</div>
                          <div className="text-sm text-muted-foreground">{file.file_name}</div>
                          {file.description && <div className="mt-1 text-sm text-muted-foreground">{file.description}</div>}
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={() => deletePortalFileMutation.mutate(file.id)}>
                          Remove
                        </Button>
                      </div>
                    </div>
                  )) : <div className="text-sm text-muted-foreground">No files shared yet.</div>}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Clock3 className="size-4" />
                  <span className="text-xs uppercase tracking-[0.18em]">Client portal</span>
                </div>
                <CardTitle>Project updates</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                  <Input value={portalUpdateTitle} onChange={(e) => setPortalUpdateTitle(e.target.value)} placeholder="Update title" />
                  <Textarea value={portalUpdateBody} onChange={(e) => setPortalUpdateBody(e.target.value)} rows={4} placeholder="Share a clear client-facing project update." />
                  <Button
                    type="button"
                    onClick={() => createPortalUpdateMutation.mutate()}
                    disabled={!portalUpdateTitle.trim() || !portalUpdateBody.trim() || createPortalUpdateMutation.isPending}
                  >
                    {createPortalUpdateMutation.isPending ? "Posting..." : "Post update"}
                  </Button>
                </div>
                <div className="grid gap-3">
                  {portalUpdates.length ? portalUpdates.map((update) => (
                    <div key={update.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                      <div className="font-medium">{update.title}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{new Date(update.created_at).toLocaleString()}</div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{update.body}</p>
                    </div>
                  )) : <div className="text-sm text-muted-foreground">No project updates posted yet.</div>}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Sparkles className="size-4" />
                  <span className="text-xs uppercase tracking-[0.18em]">Client portal</span>
                </div>
                <CardTitle>Open items</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                  <Input value={portalOpenItemTitle} onChange={(e) => setPortalOpenItemTitle(e.target.value)} placeholder="Open item title" />
                  <Textarea value={portalOpenItemDescription} onChange={(e) => setPortalOpenItemDescription(e.target.value)} rows={3} placeholder="What needs attention?" />
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={portalOpenItemOwnerType}
                    onChange={(e) => setPortalOpenItemOwnerType(e.target.value)}
                  >
                    <option value="consultant">Consultant-owned</option>
                    <option value="client">Client-owned</option>
                  </select>
                  <Button
                    type="button"
                    onClick={() => createPortalOpenItemMutation.mutate()}
                    disabled={!portalOpenItemTitle.trim() || createPortalOpenItemMutation.isPending}
                  >
                    {createPortalOpenItemMutation.isPending ? "Saving..." : "Add open item"}
                  </Button>
                </div>
                <div className="grid gap-3">
                  {portalOpenItems.length ? portalOpenItems.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium">{item.title}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {item.owner_type === "client" ? "Client action" : "Consultant action"} · {item.status}
                          </div>
                          {item.description && <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>}
                        </div>
                        {item.status !== "completed" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => updatePortalOpenItemMutation.mutate({ itemId: item.id, status: "completed" })}
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  )) : <div className="text-sm text-muted-foreground">No open items yet.</div>}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <MessageSquare className="size-4" />
                  <span className="text-xs uppercase tracking-[0.18em]">Client portal</span>
                </div>
                <CardTitle>Messages</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3">
                  {portalMessages.length ? portalMessages.map((message) => (
                    <div key={message.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium">{message.sender_name || message.sender_role}</div>
                        <div className="text-xs text-muted-foreground">{new Date(message.created_at).toLocaleString()}</div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{message.body}</p>
                    </div>
                  )) : <div className="text-sm text-muted-foreground">No portal messages yet.</div>}
                </div>
                <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                  <Textarea value={portalMessageBody} onChange={(e) => setPortalMessageBody(e.target.value)} rows={4} placeholder="Send a client-facing message." />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => createPortalMessageMutation.mutate()}
                      disabled={!portalMessageBody.trim() || createPortalMessageMutation.isPending}
                    >
                      <SendHorizontal className="mr-2 size-4" />
                      Send message
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
