import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Copy, MailPlus, RotateCcw, ShieldBan } from "lucide-react"
import { Suspense, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { type UserPublic, UsersService } from "@/client"
import AddUser from "@/components/Admin/AddUser"
import { columns, type UserTableData } from "@/components/Admin/columns"
import { DataTable } from "@/components/Common/DataTable"
import PendingUsers from "@/components/Pending/PendingUsers"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { authApi, type InviteClientResponse, type InviteRecord } from "@/features/auth/api"
import { fetchClients } from "@/features/consulting/api"
import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"

function getUsersQueryOptions() {
  return {
    queryFn: () => UsersService.readUsers({ skip: 0, limit: 100 }),
    queryKey: ["users"],
  }
}

function getInvitesQueryOptions() {
  return {
    queryFn: () => authApi.listInvites(),
    queryKey: ["client-invites"],
  }
}

const inviteSchema = z.object({
  email: z.email("Invalid email address"),
  full_name: z.string().max(255).optional(),
  company_name: z.string().max(255).optional(),
  client_id: z.string().min(1, "Select a client record"),
})

type InviteFormData = z.infer<typeof inviteSchema>

export const Route = createFileRoute("/_layout/admin")({
  component: Admin,
  head: () => ({
    meta: [
      {
        title: "Admin - ConsultWAI",
      },
    ],
  }),
})

function UsersTableContent() {
  const { user: currentUser } = useAuth()
  const { data: users } = useSuspenseQuery(getUsersQueryOptions())

  const tableData: UserTableData[] = users.data.map((user: UserPublic) => ({
    ...user,
    isCurrentUser: currentUser?.id === user.id,
  }))

  return <DataTable columns={columns} data={tableData} />
}

function UsersTable() {
  return (
    <Suspense fallback={<PendingUsers />}>
      <UsersTableContent />
    </Suspense>
  )
}

function formatDate(value: string | null) {
  if (!value) return "Pending"
  return new Date(value).toLocaleString()
}

function InviteManager() {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const [latestInvite, setLatestInvite] = useState<InviteClientResponse | null>(null)
  const { data: invites } = useQuery(getInvitesQueryOptions())
  const { data: clients = [] } = useQuery({
    queryKey: ["consulting-clients"],
    queryFn: fetchClients,
  })

  const form = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      full_name: "",
      company_name: "",
      client_id: "",
    },
  })

  const refreshInvites = () =>
    queryClient.invalidateQueries({ queryKey: ["client-invites"] })

  const inviteMutation = useMutation({
    mutationFn: (payload: InviteFormData) => authApi.inviteClient(payload),
    onSuccess: (response) => {
      setLatestInvite(response)
      showSuccessToast("Invite created")
      form.reset()
      refreshInvites()
    },
    onError: (error: Error) => showErrorToast(error.message),
  })

  const revokeMutation = useMutation({
    mutationFn: (inviteId: string) => authApi.revokeInvite(inviteId),
    onSuccess: () => {
      showSuccessToast("Invite revoked")
      refreshInvites()
    },
    onError: (error: Error) => showErrorToast(error.message),
  })

  const resendMutation = useMutation({
    mutationFn: (inviteId: string) => authApi.resendInvite(inviteId),
    onSuccess: (response) => {
      setLatestInvite(response)
      showSuccessToast("Invite resent")
      refreshInvites()
    },
    onError: (error: Error) => showErrorToast(error.message),
  })

  const copyInviteLink = async (link: string | null) => {
    if (!link) return
    await navigator.clipboard.writeText(link)
    showSuccessToast("Invite link copied")
  }

  return (
    <div className="grid gap-4">
      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardHeader>
          <CardTitle>Invite clients</CardTitle>
          <p className="text-sm text-muted-foreground">
            Send a secure one-time activation link. Existing pending invites for the same email are revoked automatically.
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((data) => inviteMutation.mutate(data))}
              className="grid gap-4 md:grid-cols-3"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="client@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="full_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Client contact" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="company_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <FormControl>
                      <Input placeholder="Company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="client_id"
                render={({ field }) => (
                  <FormItem className="md:col-span-3">
                    <FormLabel>Linked client record</FormLabel>
                    <FormControl>
                      <select
                        {...field}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="">Select a client record</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="md:col-span-3">
                <LoadingButton type="submit" loading={inviteMutation.isPending}>
                  <MailPlus className="mr-2 size-4" />
                  Send invite
                </LoadingButton>
              </div>
            </form>
          </Form>

          {latestInvite && (
            <Alert className="mt-4">
              <AlertTitle>Latest invite</AlertTitle>
              <AlertDescription className="gap-3">
                <p>{latestInvite.invite.email}</p>
                <div className="flex flex-col gap-2">
                  <Input value={latestInvite.invite_link ?? ""} readOnly />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyInviteLink(latestInvite.invite_link)}
                    >
                      <Copy className="mr-2 size-4" />
                      Copy link
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {latestInvite.email_sent ? "Invite email sent." : "Email is disabled, using local invite link output."}
                    </span>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardHeader>
          <CardTitle>Client invites</CardTitle>
          <p className="text-sm text-muted-foreground">
            Track pending, used, and revoked invitations.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3">
          {invites?.data?.length ? invites.data.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              onCopy={copyInviteLink}
              onRevoke={() => revokeMutation.mutate(invite.id)}
              onResend={() => resendMutation.mutate(invite.id)}
              latestInvite={latestInvite}
              pendingAction={revokeMutation.isPending || resendMutation.isPending}
            />
          )) : (
            <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
              No client invites yet.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function InviteRow({
  invite,
  onCopy,
  onRevoke,
  onResend,
  latestInvite,
  pendingAction,
}: {
  invite: InviteRecord
  onCopy: (link: string | null) => void
  onRevoke: () => void
  onResend: () => void
  latestInvite: InviteClientResponse | null
  pendingAction: boolean
}) {
  const status = invite.used_at
    ? "Used"
    : invite.revoked_at
      ? "Revoked"
      : new Date(invite.expires_at).getTime() <= Date.now()
        ? "Expired"
        : "Pending"

  const currentInviteLink =
    latestInvite?.invite.id === invite.id ? latestInvite.invite_link : null

  return (
    <div className="rounded-2xl border border-border/70 bg-background/60 px-4 py-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <div className="font-medium">{invite.email}</div>
          <div className="text-sm text-muted-foreground">
            {[invite.full_name, invite.company_name].filter(Boolean).join(" · ") || "No metadata"}
          </div>
          <div className="text-xs text-muted-foreground">
            Created {formatDate(invite.created_at)}. Expires {formatDate(invite.expires_at)}.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-border/70 px-2.5 py-1 text-xs text-muted-foreground">
            {status}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResend}
            disabled={pendingAction}
          >
            <RotateCcw className="mr-2 size-4" />
            Resend
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRevoke}
            disabled={pendingAction || status !== "Pending"}
          >
            <ShieldBan className="mr-2 size-4" />
            Revoke
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCopy(currentInviteLink)}
            disabled={!currentInviteLink}
          >
            <Copy className="mr-2 size-4" />
            Copy link
          </Button>
        </div>
      </div>
    </div>
  )
}

function Admin() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-primary">Workspace</p>
        <h1 className="text-2xl font-semibold">Admin</h1>
        <p className="text-muted-foreground">
          Manage user accounts, invitations, and access controls.
        </p>
      </div>

      <InviteManager />

      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Users</CardTitle>
            <p className="text-sm text-muted-foreground">
              Access, status, and account controls.
            </p>
          </div>
          <AddUser />
        </CardHeader>
        <CardContent>
          <UsersTable />
        </CardContent>
      </Card>
    </div>
  )
}
