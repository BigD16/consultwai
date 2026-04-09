import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import {
  BellRing,
  CheckCircle2,
  Clock3,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Phone,
} from "lucide-react"
import { useMemo, useState } from "react"

import { UsersService } from "@/client"
import { ProfileAvatar } from "@/components/Common/ProfileAvatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  createPortalMessage,
  downloadPortalFile,
  fetchPortalFiles,
  fetchPortalMessages,
  fetchPortalOpenItems,
  fetchPortalOverview,
  fetchPortalPendingApprovals,
  fetchPortalProposal,
  fetchPortalProposals,
  type PortalSharedProposal,
  fetchPortalUpdates,
  submitPortalProposalFeedback,
  updatePortalOpenItem,
} from "@/features/portal/api"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"

export const Route = createFileRoute("/portal")({
  component: PortalPage,
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({ to: "/login" })
    }
    const currentUser = await UsersService.readUserMe()
    if (currentUser.account_type !== "client") {
      throw redirect({ to: "/dashboard" })
    }
  },
  head: () => ({
    meta: [{ title: "Client Portal - ConsultWAI" }],
  }),
})

function PortalPage() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null)
  const [proposalFeedback, setProposalFeedback] = useState("")
  const [messageDraft, setMessageDraft] = useState("")

  const { data: overview } = useQuery({ queryKey: ["portal-overview"], queryFn: fetchPortalOverview })
  const { data: proposals = [] } = useQuery({ queryKey: ["portal-proposals"], queryFn: fetchPortalProposals })
  const { data: approvals = [] } = useQuery({ queryKey: ["portal-approvals"], queryFn: fetchPortalPendingApprovals })
  const { data: files = [] } = useQuery({ queryKey: ["portal-files"], queryFn: fetchPortalFiles })
  const { data: updates = [] } = useQuery({ queryKey: ["portal-updates"], queryFn: fetchPortalUpdates })
  const { data: openItems = [] } = useQuery({ queryKey: ["portal-open-items"], queryFn: fetchPortalOpenItems })
  const { data: messages = [] } = useQuery({ queryKey: ["portal-messages"], queryFn: fetchPortalMessages })

  const proposalId = selectedProposalId ?? approvals[0]?.id ?? proposals[0]?.id ?? null

  const { data: selectedProposal } = useQuery({
    queryKey: ["portal-proposal", proposalId],
    queryFn: () => fetchPortalProposal(proposalId as string),
    enabled: Boolean(proposalId),
  })

  const feedbackMutation = useMutation({
    mutationFn: (payload: { approved: boolean; redline_notes?: string }) =>
      submitPortalProposalFeedback(proposalId as string, payload),
    onSuccess: (result) => {
      setProposalFeedback(result.redline_notes ?? "")
      queryClient.invalidateQueries({ queryKey: ["portal-proposals"] })
      queryClient.invalidateQueries({ queryKey: ["portal-approvals"] })
      queryClient.invalidateQueries({ queryKey: ["portal-proposal", proposalId] })
      queryClient.invalidateQueries({ queryKey: ["portal-overview"] })
    },
  })

  const messageMutation = useMutation({
    mutationFn: () => createPortalMessage(messageDraft.trim()),
    onSuccess: () => {
      setMessageDraft("")
      queryClient.invalidateQueries({ queryKey: ["portal-messages"] })
      queryClient.invalidateQueries({ queryKey: ["portal-overview"] })
    },
  })

  const itemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: string }) => updatePortalOpenItem(itemId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal-open-items"] })
      queryClient.invalidateQueries({ queryKey: ["portal-overview"] })
    },
  })

  const dashboardStats = useMemo(
    () => [
      { label: "Pending approvals", value: overview?.pending_approvals ?? 0, icon: BellRing },
      { label: "Shared files", value: overview?.shared_files ?? 0, icon: FolderOpen },
      { label: "Open items", value: overview?.active_open_items ?? 0, icon: Clock3 },
      { label: "Unread messages", value: overview?.unread_messages ?? 0, icon: MessageSquare },
    ],
    [overview],
  )

  const handleFileDownload = async (fileId: string) => {
    const file = await downloadPortalFile(fileId)
    const bytes = Uint8Array.from(atob(file.data_base64), (c) => c.charCodeAt(0))
    const blob = new Blob([bytes], { type: file.mime_type })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = file.file_name
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-background px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-primary">Client portal</p>
            <h1 className="text-3xl font-semibold">{overview?.client_name || "Your workspace"}</h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Access shared proposals, approvals, files, updates, open items, and messages in one secure workspace.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={logout}>
            Sign out
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {dashboardStats.map((item) => (
            <Card key={item.label} className="border-border/70 bg-card/90 shadow-sm">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{item.label}</div>
                  <div className="mt-2 text-2xl font-semibold">{item.value}</div>
                </div>
                <item.icon className="size-5 text-primary" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="home" className="grid gap-6">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-2 rounded-xl border border-border/70 bg-card/80 p-2">
            <TabsTrigger value="home"><LayoutDashboard className="mr-2 size-4" />Home</TabsTrigger>
            <TabsTrigger value="proposals"><FileText className="mr-2 size-4" />Proposals</TabsTrigger>
            <TabsTrigger value="approvals"><CheckCircle2 className="mr-2 size-4" />Approvals</TabsTrigger>
            <TabsTrigger value="files"><FolderOpen className="mr-2 size-4" />Files</TabsTrigger>
            <TabsTrigger value="updates"><Clock3 className="mr-2 size-4" />Project updates</TabsTrigger>
            <TabsTrigger value="open-items"><BellRing className="mr-2 size-4" />Open items</TabsTrigger>
            <TabsTrigger value="messages"><MessageSquare className="mr-2 size-4" />Messages</TabsTrigger>
          </TabsList>

          <TabsContent value="home" className="mt-0 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Latest project updates</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {updates.length ? updates.slice(0, 4).map((update) => (
                  <div key={update.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="text-sm font-medium">{update.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{new Date(update.created_at).toLocaleString()}</div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{update.body}</p>
                  </div>
                )) : <EmptyState text="No project updates have been shared yet." />}
              </CardContent>
            </Card>
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Awaiting attention</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {approvals.length ? approvals.map((proposal) => (
                  <button
                    key={proposal.id}
                    type="button"
                    onClick={() => setSelectedProposalId(proposal.id)}
                    className="rounded-2xl border border-border/70 bg-background/70 p-4 text-left transition hover:border-primary/30"
                  >
                    <div className="font-medium">{proposal.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">Version {proposal.version_number}</div>
                  </button>
                )) : <EmptyState text="No pending approvals right now." />}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="proposals" className="mt-0 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Shared proposals</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {proposals.length ? proposals.map((proposal) => (
                  <button
                    key={proposal.id}
                    type="button"
                    onClick={() => setSelectedProposalId(proposal.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      proposalId === proposal.id ? "border-primary/40 bg-primary/5" : "border-border/70 bg-background/70 hover:border-primary/30"
                    }`}
                  >
                    <div className="font-medium">{proposal.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Version {proposal.version_number} · {proposal.status.replace(/_/g, " ")}
                    </div>
                  </button>
                )) : <EmptyState text="No proposals have been shared yet." />}
              </CardContent>
            </Card>
            <ProposalDetailCard
              proposal={selectedProposal}
              proposalFeedback={proposalFeedback}
              setProposalFeedback={setProposalFeedback}
              feedbackMutation={feedbackMutation}
            />
          </TabsContent>

          <TabsContent value="approvals" className="mt-0">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Pending approvals</CardTitle></CardHeader>
              <CardContent className="grid gap-4">
                {approvals.length ? approvals.map((proposal) => (
                  <div key={proposal.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium">{proposal.title}</div>
                        <div className="mt-1 text-xs text-muted-foreground">Version {proposal.version_number}</div>
                      </div>
                      <Button type="button" variant="outline" onClick={() => setSelectedProposalId(proposal.id)}>
                        Review
                      </Button>
                    </div>
                  </div>
                )) : <EmptyState text="Nothing is waiting on your approval." />}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="files" className="mt-0">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Shared files</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {files.length ? files.map((file) => (
                  <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div>
                      <div className="font-medium">{file.title}</div>
                      <div className="text-sm text-muted-foreground">{file.file_name}</div>
                      {file.description && <div className="mt-1 text-sm text-muted-foreground">{file.description}</div>}
                    </div>
                    <Button type="button" variant="outline" onClick={() => handleFileDownload(file.id)}>
                      Download
                    </Button>
                  </div>
                )) : <EmptyState text="No files have been shared yet." />}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="updates" className="mt-0">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Project updates</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {updates.length ? updates.map((update) => (
                  <div key={update.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-medium">{update.title}</div>
                      <div className="text-xs text-muted-foreground">{new Date(update.created_at).toLocaleString()}</div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{update.body}</p>
                  </div>
                )) : <EmptyState text="No project updates yet." />}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="open-items" className="mt-0">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Open items</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {openItems.length ? openItems.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{item.title}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {item.owner_type === "client" ? "Client action" : "Consultant action"} · {item.status.replace(/_/g, " ")}
                          </div>
                        {item.description && <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>}
                      </div>
                      {item.owner_type === "client" && item.status !== "completed" ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => itemMutation.mutate({ itemId: item.id, status: "completed" })}
                          disabled={itemMutation.isPending}
                        >
                          Mark complete
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )) : <EmptyState text="No open items right now." />}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="messages" className="mt-0">
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader><CardTitle>Messages</CardTitle></CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3">
                  {messages.length ? messages.map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-2xl border p-4 ${
                        message.sender_role === "client"
                          ? "border-primary/20 bg-primary/5"
                          : "border-border/70 bg-background/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium">{message.sender_name || (message.sender_role === "client" ? "You" : "Consultant")}</div>
                        <div className="text-xs text-muted-foreground">{new Date(message.created_at).toLocaleString()}</div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{message.body}</p>
                    </div>
                  )) : <EmptyState text="No messages yet." />}
                </div>
                <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
                  <Textarea
                    rows={5}
                    value={messageDraft}
                    onChange={(event) => setMessageDraft(event.target.value)}
                    placeholder="Send a secure message to your consultant."
                  />
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => messageMutation.mutate()} disabled={!messageDraft.trim() || messageMutation.isPending}>
                      Send message
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function ProposalDetailCard({
  proposal,
  proposalFeedback,
  setProposalFeedback,
  feedbackMutation,
}: {
  proposal: PortalSharedProposal | undefined
  proposalFeedback: string
  setProposalFeedback: (value: string) => void
  feedbackMutation: ReturnType<typeof useMutation<PortalSharedProposal, Error, { approved: boolean; redline_notes?: string }>>
}) {
  if (!proposal) {
    return (
      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardContent className="pt-6">
          <EmptyState text="Select a proposal to review." />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border/70 bg-card/90 shadow-sm">
      <CardHeader>
        <CardTitle>{proposal.title}</CardTitle>
        <div className="text-sm text-muted-foreground">Version {proposal.version_number}</div>
      </CardHeader>
      <CardContent className="grid gap-5">
        {proposal.consultant && (
          <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <ProfileAvatar
                fullName={proposal.consultant.full_name}
                nickname={proposal.consultant.nickname}
                imageData={proposal.consultant.profile_image_data}
                className="size-16 border border-border/70"
                fallbackClassName="bg-primary/10 text-primary"
              />
              <div className="grid gap-1">
                <div className="font-medium">{proposal.consultant.full_name || proposal.consultant.nickname || "Consultant"}</div>
                {proposal.consultant.company_name && <div className="text-sm text-muted-foreground">{proposal.consultant.company_name}</div>}
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  {proposal.consultant.email && <div className="flex items-center gap-2"><Mail className="size-4 text-primary" />{proposal.consultant.email}</div>}
                  {proposal.consultant.phone_number && <div className="flex items-center gap-2"><Phone className="size-4 text-primary" />{proposal.consultant.phone_number}</div>}
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{proposal.content}</div>
        <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4">
          <div className="text-sm font-medium">Approval feedback</div>
          <Textarea
            rows={6}
            value={proposalFeedback}
            onChange={(event) => setProposalFeedback(event.target.value)}
            placeholder="Add requested changes, concerns, or approval notes."
          />
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={() => feedbackMutation.mutate({ approved: true, redline_notes: proposalFeedback.trim() || undefined })}
              disabled={feedbackMutation.isPending}
            >
              Approve proposal
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => feedbackMutation.mutate({ approved: false, redline_notes: proposalFeedback.trim() })}
              disabled={feedbackMutation.isPending || !proposalFeedback.trim()}
            >
              Request changes
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">{text}</div>
}
