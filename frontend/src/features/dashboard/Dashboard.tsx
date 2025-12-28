import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
  createMeeting,
  createTodo,
  deleteMeeting,
  deleteTodo,
  fetchMeetings,
  fetchTodos,
  Meeting,
  MeetingPayload,
  updateMeeting,
  updateTodo,
  type TodoPayload,
} from "./api"
import "./dashboard.css"

type MeetingFormState = Partial<MeetingPayload>

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
}

function formatISO(dt: Date) {
  return dt.toISOString()
}

function toLocalDateInput(dt?: string) {
  if (!dt) return ""
  const d = new Date(dt)
  const pad = (n: number) => n.toString().padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`
}

export function Dashboard() {
  const queryClient = useQueryClient()
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()))
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null)
  const [meetingForm, setMeetingForm] = useState<MeetingFormState>({})
  const [todoInput, setTodoInput] = useState("")

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)

  const { data: meetings = [], isLoading: meetingsLoading } = useQuery({
    queryKey: ["meetings", monthStart.toISOString(), monthEnd.toISOString()],
    queryFn: () => fetchMeetings(formatISO(monthStart), formatISO(monthEnd)),
  })

  const { data: todos = [] } = useQuery({
    queryKey: ["todos"],
    queryFn: () => fetchTodos(),
  })

  const meetingMutation = useMutation({
    mutationFn: async () => {
      if (editingMeeting) {
        return updateMeeting(editingMeeting.id, meetingForm as MeetingPayload)
      }
      return createMeeting(meetingForm as MeetingPayload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] })
      setEditingMeeting(null)
      setSelectedDate(null)
      setMeetingForm({})
    },
  })

  const deleteMeetingMutation = useMutation({
    mutationFn: deleteMeeting,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meetings"] }),
  })

  const todoMutation = useMutation({
    mutationFn: (payload: { id?: string; data: Partial<TodoPayload> }) => {
      if (payload.id) {
        return updateTodo(payload.id, payload.data)
      }
      return createTodo(payload.data as TodoPayload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
      setTodoInput("")
    },
  })

  const deleteTodoMutation = useMutation({
    mutationFn: deleteTodo,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
  })

  const openCreate = (date: Date) => {
    const start = new Date(date)
    start.setHours(9, 0, 0, 0)
    const end = new Date(start)
    end.setHours(start.getHours() + 1)
    setMeetingForm({
      title: "",
      start_datetime: start.toISOString(),
      end_datetime: end.toISOString(),
    })
    setSelectedDate(date)
    setEditingMeeting(null)
  }

  const openEdit = (meeting: Meeting) => {
    setEditingMeeting(meeting)
    setMeetingForm({
      title: meeting.title,
      description: meeting.description || "",
      location: meeting.location || "",
      start_datetime: meeting.start_datetime,
      end_datetime: meeting.end_datetime,
    })
    setSelectedDate(new Date(meeting.start_datetime))
  }

  const days = useMemo(() => {
    const startDay = new Date(monthStart)
    startDay.setDate(1 - startDay.getDay())
    const result: Date[] = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDay)
      d.setDate(startDay.getDate() + i)
      result.push(d)
    }
    return result
  }, [monthStart])

  const meetingsByDay = useMemo(() => {
    const map = new Map<string, Meeting[]>()
    meetings.forEach((m) => {
      const key = new Date(m.start_datetime).toDateString()
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(m)
    })
    return map
  }, [meetings])

  const handleMeetingChange = (field: keyof MeetingPayload, value: string) => {
    setMeetingForm((prev) => ({ ...prev, [field]: value }))
  }

  const onSubmitMeeting = (e: React.FormEvent) => {
    e.preventDefault()
    if (!meetingForm.title || !meetingForm.start_datetime || !meetingForm.end_datetime) return
    meetingMutation.mutate()
  }

  const addQuickTodo = () => {
    if (!todoInput.trim()) return
    todoMutation.mutate({ data: { title: todoInput.trim() } })
  }

  const monthLabel = monthStart.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })

  return (
    <div className="relative">
      <div className="dashboard-bg" aria-hidden />
      <div className="flex items-center justify-between pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-primary">
            ConsultWAI Dashboard
          </p>
          <h1 className="text-2xl font-semibold text-foreground">Schedule & Tasks</h1>
          <p className="text-muted-foreground">
            Keep meetings and todos in sync with your workspace.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={() =>
              setCurrentMonth(
                new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1),
              )
            }
          >
            ← Prev
          </Button>
          <div className="rounded-full border border-border/80 bg-card/80 px-4 py-2 text-sm shadow-sm">
            {monthLabel}
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              setCurrentMonth(
                new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1),
              )
            }
          >
            Next →
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="glass-card p-4">
          <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="px-2 py-1 text-center">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => {
              const isCurrentMonth = day.getMonth() === monthStart.getMonth()
              const dayMeetings = meetingsByDay.get(day.toDateString()) || []
              const isToday =
                day.toDateString() === new Date().toDateString()
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => openCreate(day)}
                  className={cn(
                    "calendar-cell",
                    !isCurrentMonth && "muted",
                    isToday && "today",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{day.getDate()}</span>
                    {isToday && <span className="today-dot" aria-hidden />}
                  </div>
                  <div className="mt-2 space-y-1">
                    {dayMeetings.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          openEdit(m)
                        }}
                        className="meeting-pill"
                      >
                        <div className="truncate text-xs font-semibold">{m.title}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {new Date(m.start_datetime).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    ))}
                    {dayMeetings.length > 3 && (
                      <div className="text-[11px] text-muted-foreground">
                        +{dayMeetings.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
          {meetingsLoading && (
            <div className="mt-4 text-sm text-muted-foreground">Loading meetings…</div>
          )}
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold">To-Do</h2>
              <p className="text-muted-foreground text-sm">
                Quick tasks and follow-ups.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Add a new task…"
              value={todoInput}
              onChange={(e) => setTodoInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addQuickTodo()}
            />
            <Button onClick={addQuickTodo} disabled={todoMutation.isPending}>
              Add
            </Button>
          </div>
          <div className="mt-4 space-y-2">
            {todos.length === 0 && (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            )}
            {todos.map((todo) => (
              <div key={todo.id} className="todo-row">
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={todo.completed}
                    onCheckedChange={(checked) =>
                      todoMutation.mutate({
                        id: todo.id,
                        data: { completed: Boolean(checked) },
                      })
                    }
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "font-medium",
                          todo.completed && "text-muted-foreground line-through",
                        )}
                      >
                        {todo.title}
                      </span>
                      <button
                        className="text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => deleteTodoMutation.mutate(todo.id)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                    {todo.notes && (
                      <div className="text-xs text-muted-foreground">{todo.notes}</div>
                    )}
                    {todo.due_datetime && (
                      <div className="text-[11px] text-primary mt-1">
                        Due {new Date(todo.due_datetime).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(selectedDate)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDate(null)
            setEditingMeeting(null)
            setMeetingForm({})
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingMeeting ? "Edit meeting" : "Create meeting"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmitMeeting} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                value={meetingForm.title || ""}
                onChange={(e) => handleMeetingChange("title", e.target.value)}
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="start">Start</Label>
                <Input
                  id="start"
                  type="datetime-local"
                  required
                  value={toLocalDateInput(meetingForm.start_datetime)}
                  onChange={(e) => handleMeetingChange("start_datetime", new Date(e.target.value).toISOString())}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="end">End</Label>
                <Input
                  id="end"
                  type="datetime-local"
                  required
                  value={toLocalDateInput(meetingForm.end_datetime)}
                  onChange={(e) => handleMeetingChange("end_datetime", new Date(e.target.value).toISOString())}
                />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="Location"
                  value={meetingForm.location || ""}
                  onChange={(e) => handleMeetingChange("location", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Notes or agenda"
                  value={meetingForm.description || ""}
                  onChange={(e) => handleMeetingChange("description", e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              {editingMeeting && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => {
                    if (!editingMeeting) return
                    deleteMeetingMutation.mutate(editingMeeting.id, {
                      onSuccess: () => {
                        setEditingMeeting(null)
                        setSelectedDate(null)
                      },
                    })
                  }}
                >
                  Delete
                </Button>
              )}
              <Button
                type="submit"
                disabled={meetingMutation.isPending}
              >
                {meetingMutation.isPending ? "Saving…" : "Save meeting"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
