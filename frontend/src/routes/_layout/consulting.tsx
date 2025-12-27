import { createFileRoute } from "@tanstack/react-router"

import ConsultingApp from "@/features/consulting/ConsultingApp"

export const Route = createFileRoute("/_layout/consulting")({
  component: ConsultingPage,
  head: () => ({
    meta: [
      {
        title: "Consulting Agent",
      },
    ],
  }),
})

function ConsultingPage() {
  return <ConsultingApp />
}

export default ConsultingPage
