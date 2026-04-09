import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion, useReducedMotion } from "framer-motion"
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
import { fetchClients } from "@/features/consulting/api"
import {
  analyzeMeeting,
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

function buildMeetingPayload(meetingForm: MeetingFormState): MeetingPayload {
  return {
    title: meetingForm.title || "",
    description: meetingForm.description || undefined,
    location: meetingForm.location || undefined,
    start_datetime: meetingForm.start_datetime || "",
    end_datetime: meetingForm.end_datetime || "",
    client_id: meetingForm.client_id || undefined,
    transcript: meetingForm.transcript || undefined,
    ai_summary: meetingForm.ai_summary || undefined,
    decision_log: meetingForm.decision_log || undefined,
    next_steps: meetingForm.next_steps || undefined,
  }
}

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
  const reduceMotion = useReducedMotion()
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

  const { data: clients = [] } = useQuery({
    queryKey: ["consulting-clients"],
    queryFn: fetchClients,
  })

  const meetingMutation = useMutation({
    mutationFn: async () => {
      if (editingMeeting) {
        return updateMeeting(editingMeeting.id, buildMeetingPayload(meetingForm))
      }
      return createMeeting(buildMeetingPayload(meetingForm))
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

  const analyzeMeetingMutation = useMutation({
    mutationFn: (meetingId: string) =>
      analyzeMeeting(meetingId, { sync_to_client_file: true, create_todos: true }),
    onSuccess: async (result) => {
      setEditingMeeting(result.meeting)
      setMeetingForm({
        title: result.meeting.title,
        description: result.meeting.description || "",
        location: result.meeting.location || "",
        start_datetime: result.meeting.start_datetime,
        end_datetime: result.meeting.end_datetime,
        client_id: result.meeting.client_id || "",
        transcript: result.meeting.transcript || "",
        ai_summary: result.meeting.ai_summary || "",
        decision_log: result.meeting.decision_log || "",
        next_steps: result.meeting.next_steps || "",
      })
      await queryClient.invalidateQueries({ queryKey: ["meetings"] })
      await queryClient.invalidateQueries({ queryKey: ["todos"] })
      await queryClient.invalidateQueries({ queryKey: ["consulting-client"] })
      await queryClient.invalidateQueries({ queryKey: ["consulting-clients"] })
    },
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
      client_id: "",
      transcript: "",
      ai_summary: "",
      decision_log: "",
      next_steps: "",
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
      client_id: meeting.client_id || "",
      transcript: meeting.transcript || "",
      ai_summary: meeting.ai_summary || "",
      decision_log: meeting.decision_log || "",
      next_steps: meeting.next_steps || "",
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

  const recentAnalyses = useMemo(
    () =>
      [...meetings]
        .filter((meeting) => meeting.ai_summary || meeting.next_steps || meeting.decision_log)
        .sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
        )
        .slice(0, 3),
    [meetings],
  )

  const reveal = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
      }

  return (
    <div className="dashboard-shell">
      <div className="dashboard-bg" aria-hidden />
      <motion.div className="dashboard-header dashboard-hero" {...reveal}>
        <div className="dashboard-header__copy">
          <p className="dashboard-eyebrow">ConsultWAI Dashboard</p>
          <h1 className="dashboard-title">Schedule & Tasks</h1>
          <p className="dashboard-subtitle">Calendar, follow-ups, and meeting intelligence.</p>
        </div>
        <div className="dashboard-month-nav">
          <Button
            variant="secondary"
            className="dashboard-month-nav__button"
            onClick={() =>
              setCurrentMonth(
                new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1),
              )
            }
          >
            ← Prev
          </Button>
          <div className="dashboard-month-pill">
            {monthLabel}
          </div>
          <Button
            variant="secondary"
            className="dashboard-month-nav__button"
            onClick={() =>
              setCurrentMonth(
                new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1),
              )
            }
          >
            Next →
          </Button>
        </div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <motion.div
          className="dashboard-card dashboard-panel dashboard-calendar-panel dashboard-surface"
          {...reveal}
        >
          <div className="dashboard-panel__header">
            <div className="dashboard-eyebrow">Calendar</div>
          </div>
          <div className="dashboard-weekdays">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="dashboard-weekdays__label">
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
                  <div className="calendar-cell__header">
                    <span className="calendar-cell__day">{day.getDate()}</span>
                    {isToday && <span className="today-dot" aria-hidden />}
                  </div>
                  <div className="calendar-cell__meetings">
                    {dayMeetings.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          openEdit(m)
                        }}
                        className="meeting-pill"
                      >
                        <div className="meeting-pill__title">{m.title}</div>
                        <div className="meeting-pill__time">
                          {new Date(m.start_datetime).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    ))}
                    {dayMeetings.length > 3 && (
                      <div className="calendar-cell__more">
                        +{dayMeetings.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
          {meetingsLoading && (
            <div className="dashboard-loading">Loading meetings…</div>
          )}
        </motion.div>

        <motion.div className="grid gap-6" {...reveal} transition={{ duration: 0.46, delay: reduceMotion ? 0 : 0.08 }}>
          <div className="dashboard-card dashboard-panel dashboard-todo-panel dashboard-surface">
            <div className="dashboard-panel__header">
              <div className="dashboard-eyebrow">Task list</div>
            </div>
            <div className="dashboard-todo-entry">
              <Input
                className="dashboard-input"
                placeholder="Add a new task…"
                value={todoInput}
                onChange={(e) => setTodoInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addQuickTodo()}
              />
              <Button
                className="dashboard-action-button"
                onClick={addQuickTodo}
                disabled={todoMutation.isPending}
              >
                Add
              </Button>
            </div>
            <div className="dashboard-todo-list">
              {todos.length === 0 && (
                <p className="dashboard-empty">No tasks yet.</p>
              )}
              {todos.map((todo) => (
                <div key={todo.id} className="todo-row">
                  <div className="todo-row__body">
                    <Checkbox
                      checked={todo.completed}
                      onCheckedChange={(checked) =>
                        todoMutation.mutate({
                          id: todo.id,
                          data: { completed: Boolean(checked) },
                        })
                      }
                    />
                    <div className="todo-row__content">
                      <div className="todo-row__top">
                        <span
                          className={cn(
                            "todo-row__title",
                            todo.completed && "todo-row__title--completed",
                          )}
                        >
                          {todo.title}
                        </span>
                        <button
                          className="todo-row__delete"
                          onClick={() => deleteTodoMutation.mutate(todo.id)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                      {todo.notes && (
                        <div className="todo-row__notes">{todo.notes}</div>
                      )}
                      {todo.due_datetime && (
                        <div className="todo-row__due">
                          Due {new Date(todo.due_datetime).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="dashboard-card dashboard-panel dashboard-surface">
            <div className="dashboard-panel__header">
              <div className="dashboard-eyebrow">Meeting intelligence</div>
            </div>
            <div className="grid gap-3">
              {recentAnalyses.length === 0 && (
                <p className="dashboard-empty">No analyses yet.</p>
              )}
              {recentAnalyses.map((meeting) => (
                <button
                  key={meeting.id}
                  type="button"
                  onClick={() => openEdit(meeting)}
                  className="rounded-2xl border border-border/70 bg-background/70 p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-foreground">{meeting.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(meeting.updated_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                      Synced
                    </div>
                  </div>
                  {meeting.ai_summary && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      {meeting.ai_summary}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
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
        <DialogContent className="max-w-3xl dashboard-dialog">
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
                <Label htmlFor="client">Client</Label>
                <select
                  id="client"
                  value={meetingForm.client_id || ""}
                  onChange={(e) => handleMeetingChange("client_id", e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background"
                >
                  <option value="">No linked client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>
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
            <div className="space-y-1">
              <Label htmlFor="transcript">Transcript or detailed notes</Label>
              <Textarea
                id="transcript"
                placeholder="Paste the meeting transcript, voice capture, or structured notes here."
                value={meetingForm.transcript || ""}
                onChange={(e) => handleMeetingChange("transcript", e.target.value)}
                rows={8}
              />
            </div>
            {(meetingForm.ai_summary || meetingForm.decision_log || meetingForm.next_steps) && (
              <div className="grid gap-3 rounded-2xl border border-border/70 bg-background/70 p-4 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                    Summary
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {meetingForm.ai_summary || "No summary yet."}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                    Decisions
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {meetingForm.decision_log || "No decisions captured."}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
                    Next steps
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {meetingForm.next_steps || "No next steps captured."}
                  </p>
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              {editingMeeting && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => analyzeMeetingMutation.mutate(editingMeeting.id)}
                  disabled={
                    analyzeMeetingMutation.isPending ||
                    !(meetingForm.transcript || meetingForm.description)
                  }
                >
                  {analyzeMeetingMutation.isPending ? "Analyzing…" : "Analyze meeting"}
                </Button>
              )}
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
