import axios from "axios"

const apiRoot = `${(
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "")}/api/v1/agenda`

const authHeaders = () => {
  const token = localStorage.getItem("access_token")
  return token ? { Authorization: `Bearer ${token}` } : undefined
}

export type MeetingPayload = {
  title: string
  description?: string
  location?: string
  start_datetime: string
  end_datetime: string
}

export type Meeting = MeetingPayload & {
  id: string
  owner_id: string
  created_at: string
  updated_at: string
}

export type TodoPayload = {
  title: string
  notes?: string
  due_datetime?: string | null
  priority?: number | null
  completed?: boolean
}

export type Todo = TodoPayload & {
  id: string
  owner_id: string
  created_at: string
  updated_at: string
  completed: boolean
}

export async function fetchMeetings(start: string, end: string): Promise<Meeting[]> {
  const response = await axios.get<Meeting[]>(`${apiRoot}/meetings`, {
    params: { start, end },
    headers: authHeaders(),
  })
  return response.data
}

export async function createMeeting(payload: MeetingPayload): Promise<Meeting> {
  const response = await axios.post<Meeting>(`${apiRoot}/meetings`, payload, {
    headers: authHeaders(),
  })
  return response.data
}

export async function updateMeeting(
  id: string,
  payload: Partial<MeetingPayload>,
): Promise<Meeting> {
  const response = await axios.patch<Meeting>(`${apiRoot}/meetings/${id}`, payload, {
    headers: authHeaders(),
  })
  return response.data
}

export async function deleteMeeting(id: string): Promise<void> {
  await axios.delete(`${apiRoot}/meetings/${id}`, { headers: authHeaders() })
}

export async function fetchTodos(completed?: boolean): Promise<Todo[]> {
  const response = await axios.get<Todo[]>(`${apiRoot}/todos`, {
    params: completed === undefined ? undefined : { completed },
    headers: authHeaders(),
  })
  return response.data
}

export async function createTodo(payload: TodoPayload): Promise<Todo> {
  const response = await axios.post<Todo>(`${apiRoot}/todos`, payload, { headers: authHeaders() })
  return response.data
}

export async function updateTodo(id: string, payload: Partial<TodoPayload>): Promise<Todo> {
  const response = await axios.patch<Todo>(`${apiRoot}/todos/${id}`, payload, {
    headers: authHeaders(),
  })
  return response.data
}

export async function deleteTodo(id: string): Promise<void> {
  await axios.delete(`${apiRoot}/todos/${id}`, { headers: authHeaders() })
}
