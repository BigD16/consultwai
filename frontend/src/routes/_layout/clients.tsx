import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { Building2, FileText, Plus } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createClient, fetchClients, fetchProposalDrafts } from "@/features/consulting/api"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/clients")({
  component: ClientsPage,
  head: () => ({
    meta: [
      {
        title: "Clients - ConsultWAI",
      },
    ],
  }),
})

function ClientsPage() {
  const { user } = useAuth()
  const canManageTokenPolicy = Boolean(user?.is_superuser)
  const queryClient = useQueryClient()
  const [name, setName] = useState("")
  const [contactName, setContactName] = useState("")
  const [notes, setNotes] = useState("")
  const [monthlyTokenLimit, setMonthlyTokenLimit] = useState("120000")
  const [maxInputTokens, setMaxInputTokens] = useState("6000")
  const [maxOutputTokens, setMaxOutputTokens] = useState("1800")

  const { data: clients = [] } = useQuery({
    queryKey: ["consulting-clients"],
    queryFn: fetchClients,
  })

  const { data: drafts = [] } = useQuery({
    queryKey: ["consulting-proposal-drafts"],
    queryFn: () => fetchProposalDrafts(),
  })

  const createClientMutation = useMutation({
    mutationFn: createClient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["consulting-clients"] })
      setName("")
      setContactName("")
      setNotes("")
      setMonthlyTokenLimit("120000")
      setMaxInputTokens("6000")
      setMaxOutputTokens("1800")
    },
  })

  const draftsByClient = useMemo(() => {
    const map = new Map<string, typeof drafts>()
    for (const draft of drafts) {
      if (!draft.client_id) continue
      if (!map.has(draft.client_id)) {
        map.set(draft.client_id, [])
      }
      map.get(draft.client_id)?.push(draft)
    }
    return map
  }, [drafts])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    createClientMutation.mutate({
      name: name.trim(),
      contactName: contactName.trim() || undefined,
      notes: notes.trim() || undefined,
      ...(canManageTokenPolicy
        ? {
            monthlyTokenLimit: Number(monthlyTokenLimit) || 120000,
            maxInputTokens: Number(maxInputTokens) || 6000,
            maxOutputTokens: Number(maxOutputTokens) || 1800,
          }
        : {}),
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <Plus className="size-4" />
            <span className="text-xs uppercase tracking-[0.18em]">New Client</span>
          </div>
          <CardTitle>Add a client record</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={handleSubmit}>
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
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} />
            </div>
            {canManageTokenPolicy ? (
              <div className="grid gap-2 md:grid-cols-3">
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
              <div className="rounded-xl border border-border/70 bg-background/70 p-3 text-sm text-muted-foreground">
                Token policy is assigned by a superuser after the client record is created.
              </div>
            )}
            <Button type="submit" disabled={createClientMutation.isPending}>
              {createClientMutation.isPending ? "Saving..." : "Create client"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-primary">Client Workspace</p>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-muted-foreground">
            Saved final proposals are grouped under each client here.
          </p>
        </div>

        {clients.length === 0 && (
          <Card className="border-dashed border-border/70 bg-card/80">
            <CardContent className="pt-6 text-muted-foreground">
              No clients yet. Create one first, then save final proposals from the consulting proposal builder.
            </CardContent>
          </Card>
        )}

        {clients.map((client) => {
          const clientDrafts = draftsByClient.get(client.id) ?? []
          return (
            <Card key={client.id} className="border-border/70 bg-card/90 shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-primary">
                      <Building2 className="size-4" />
                      <span className="text-xs uppercase tracking-[0.18em]">Client</span>
                    </div>
                    <CardTitle>{client.name}</CardTitle>
                    <div className="text-sm text-muted-foreground">
                      {client.contact_name || "No primary contact saved"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {client.monthly_token_limit.toLocaleString()} monthly tokens · input max{" "}
                      {client.max_input_tokens.toLocaleString()} · output max{" "}
                      {client.max_output_tokens.toLocaleString()}
                    </div>
                    {client.notes && (
                      <div className="text-sm text-muted-foreground">{client.notes}</div>
                    )}
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/client/$clientId"
                      params={{ clientId: client.id }}
                    >
                      Open file
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                {clientDrafts.length === 0 ? (
                  <div className="text-sm text-muted-foreground">
                    No saved final proposals yet.
                  </div>
                ) : (
                  clientDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="rounded-xl border border-border/70 bg-background/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-primary">
                            <FileText className="size-4" />
                            <span className="font-medium">{draft.title}</span>
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Saved {new Date(draft.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">
                        {draft.content}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
