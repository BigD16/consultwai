import { createFileRoute } from "@tanstack/react-router"

import { Dashboard } from "@/features/dashboard/Dashboard"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/_layout/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      {
        title: "Dashboard - ConsultWAI",
      },
    ],
  }),
})

function DashboardPage() {
  useAuth()
  return <Dashboard />
}
