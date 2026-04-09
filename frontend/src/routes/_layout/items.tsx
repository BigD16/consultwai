import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Search } from "lucide-react"
import { Suspense } from "react"

import { ItemsService } from "@/client"
import { DataTable } from "@/components/Common/DataTable"
import AddItem from "@/components/Items/AddItem"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { columns } from "@/components/Items/columns"
import PendingItems from "@/components/Pending/PendingItems"

function getItemsQueryOptions() {
  return {
    queryFn: () => ItemsService.readItems({ skip: 0, limit: 100 }),
    queryKey: ["items"],
  }
}

export const Route = createFileRoute("/_layout/items")({
  component: Items,
  head: () => ({
    meta: [
      {
        title: "Items - ConsultWAI",
      },
    ],
  }),
})

function ItemsTableContent() {
  const { data: items } = useSuspenseQuery(getItemsQueryOptions())

  if (items.data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="mb-4 rounded-full border border-border/70 bg-background/80 p-4">
          <Search className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="text-base font-semibold">You don't have any items yet</div>
        <p className="text-muted-foreground">Add a new item to get started</p>
      </div>
    )
  }

  return <DataTable columns={columns} data={items.data} />
}

function ItemsTable() {
  return (
    <Suspense fallback={<PendingItems />}>
      <ItemsTableContent />
    </Suspense>
  )
}

function Items() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-primary">Workspace</p>
        <h1 className="text-2xl font-semibold">Items</h1>
        <p className="text-muted-foreground">Create and manage your items.</p>
      </div>

      <Card className="border-border/70 bg-card/90 shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
            <p className="text-xs uppercase tracking-[0.18em] text-primary">Items</p>
            <CardTitle>Library</CardTitle>
            <p className="text-sm text-muted-foreground">
              Active records and quick edits in one place.
            </p>
        </div>
        <AddItem />
        </CardHeader>
        <CardContent>
          <ItemsTable />
        </CardContent>
      </Card>
    </div>
  )
}
