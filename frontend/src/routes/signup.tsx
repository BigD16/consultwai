import { createFileRoute, Link as RouterLink, redirect } from "@tanstack/react-router"

import { AuthLayout } from "@/components/Common/AuthLayout"
import { isLoggedIn } from "@/hooks/useAuth"

export const Route = createFileRoute("/signup")({
  component: InviteOnlySignup,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/dashboard",
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Invite Only - ConsultWAI",
      },
    ],
  }),
})

function InviteOnlySignup() {
  return (
    <AuthLayout>
      <div className="flex flex-col gap-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">
            ConsultWAI Access
          </p>
          <h1 className="text-2xl font-semibold">Client access is invite only</h1>
          <p className="text-muted-foreground text-sm">
            Accounts are activated from a secure invitation link sent by your ConsultWAI administrator.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-muted/20 px-4 py-5 text-left text-sm text-muted-foreground">
          If you were invited, open the link from your email to set your password and activate your account.
        </div>

        <RouterLink
          to="/login"
          className="font-medium text-primary underline underline-offset-4"
        >
          Back to login
        </RouterLink>
      </div>
    </AuthLayout>
  )
}

export default InviteOnlySignup
