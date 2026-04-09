import { useMutation, useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Building2, CheckCircle2, FileText, Mail, MessageSquareQuote, Phone } from "lucide-react"
import { useEffect, useState } from "react"

import { ProfileAvatar } from "@/components/Common/ProfileAvatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import {
  fetchSharedProposal,
  submitSharedProposalFeedback,
} from "@/features/consulting/api"

export const Route = createFileRoute("/proposal/$token")({
  component: SharedProposalPage,
  head: () => ({
    meta: [
      {
        title: "Shared Proposal - ConsultWAI",
      },
    ],
  }),
})

function SharedProposalPage() {
  const { token } = Route.useParams()
  const [redlineNotes, setRedlineNotes] = useState("")

  const { data: proposal, isLoading, isError, refetch } = useQuery({
    queryKey: ["shared-proposal", token],
    queryFn: () => fetchSharedProposal(token),
  })

  const feedbackMutation = useMutation({
    mutationFn: (payload: { approved: boolean; redline_notes?: string }) =>
      submitSharedProposalFeedback(token, payload),
    onSuccess: (result) => {
      setRedlineNotes(result.redline_notes ?? "")
      refetch()
    },
  })

  useEffect(() => {
    if (!proposal?.redline_notes) {
      return
    }
    setRedlineNotes(proposal.redline_notes)
  }, [proposal])

  if (isLoading) {
    return <div className="min-h-screen bg-background px-6 py-16 text-muted-foreground">Loading proposal...</div>
  }

  if (isError || !proposal) {
    return (
      <div className="min-h-screen bg-background px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardContent className="pt-6 text-center text-muted-foreground">
              This proposal link is invalid or has expired.
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background px-6 py-16">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="grid gap-6">
          {proposal.consultant && (
            <Card className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Building2 className="size-4" />
                  <span className="text-xs uppercase tracking-[0.18em]">Consultant</span>
                </div>
                <CardTitle>Your point of contact</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <ProfileAvatar
                  fullName={proposal.consultant.full_name}
                  nickname={proposal.consultant.nickname}
                  imageData={proposal.consultant.profile_image_data}
                  className="size-20 border border-border/70"
                  fallbackClassName="bg-primary/10 text-primary text-lg"
                />
                <div className="grid gap-2">
                  <div>
                    <div className="text-xl font-semibold">
                      {proposal.consultant.full_name || proposal.consultant.nickname || "Consultant"}
                    </div>
                    {proposal.consultant.nickname && proposal.consultant.full_name && (
                      <div className="text-sm text-muted-foreground">{proposal.consultant.nickname}</div>
                    )}
                    {proposal.consultant.company_name && (
                      <div className="text-sm text-muted-foreground">{proposal.consultant.company_name}</div>
                    )}
                  </div>
                  <div className="grid gap-2 text-sm text-muted-foreground">
                    {proposal.consultant.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="size-4 text-primary" />
                        <span>{proposal.consultant.email}</span>
                      </div>
                    )}
                    {proposal.consultant.phone_number && (
                      <div className="flex items-center gap-2">
                        <Phone className="size-4 text-primary" />
                        <span>{proposal.consultant.phone_number}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="border-border/70 bg-card/90 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <FileText className="size-4" />
                <span className="text-xs uppercase tracking-[0.18em]">Shared proposal</span>
              </div>
              <CardTitle>{proposal.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {proposal.client_name ? `Prepared for ${proposal.client_name}. ` : ""}
                Version {proposal.version_number}
              </p>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                {proposal.content}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border/70 bg-card/90 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary">
              <MessageSquareQuote className="size-4" />
              <span className="text-xs uppercase tracking-[0.18em]">Feedback</span>
            </div>
            <CardTitle>Approve or request changes</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {proposal.approved_at && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-600">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="size-4" />
                  Approved
                </div>
                <div className="mt-1">
                  {new Date(proposal.approved_at).toLocaleString()}
                </div>
              </div>
            )}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Redline notes</label>
              <Textarea
                rows={10}
                value={redlineNotes}
                onChange={(event) => setRedlineNotes(event.target.value)}
                placeholder="Add requested changes, concerns, or feedback here."
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() =>
                  feedbackMutation.mutate({
                    approved: true,
                    redline_notes: redlineNotes.trim() || undefined,
                  })
                }
                disabled={feedbackMutation.isPending}
              >
                {feedbackMutation.isPending ? "Submitting..." : "Approve proposal"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  feedbackMutation.mutate({
                    approved: false,
                    redline_notes: redlineNotes.trim(),
                  })
                }
                disabled={feedbackMutation.isPending || !redlineNotes.trim()}
              >
                Request changes
              </Button>
            </div>
            {proposal.expires_at && (
              <p className="text-xs text-muted-foreground">
                Link expires {new Date(proposal.expires_at).toLocaleString()}.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
