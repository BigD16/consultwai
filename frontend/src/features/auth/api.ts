const API_BASE = import.meta.env.VITE_API_URL ?? ""

type RequestOptions = {
  method?: "GET" | "POST"
  body?: unknown
  auth?: boolean
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  if (options.auth) {
    const token = localStorage.getItem("access_token")
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const contentType = response.headers.get("content-type") ?? ""
  const payload = contentType.includes("application/json")
    ? await response.json()
    : null

  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? String(payload.detail)
        : "Something went wrong."
    throw new Error(detail)
  }

  return payload as T
}

export type AuthToken = {
  access_token: string
  token_type: string
}

export type AcceptInviteResponse = {
  email: string
  full_name: string | null
  company_name: string | null
  client_id?: string | null
  expires_at: string
}

export type InviteRecord = {
  id: string
  email: string
  full_name: string | null
  company_name: string | null
  client_id?: string | null
  expires_at: string
  used_at: string | null
  revoked_at: string | null
  invited_by_id: string
  created_at: string
}

export type InviteClientResponse = {
  invite: InviteRecord
  invite_link: string | null
  email_sent: boolean
}

export type InviteListResponse = {
  data: InviteRecord[]
  count: number
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    request<AuthToken>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
    }),
  acceptInvite: (token: string) =>
    request<AcceptInviteResponse>("/api/v1/auth/accept-invite", {
      method: "POST",
      body: { token },
    }),
  setPassword: (payload: {
    token: string
    new_password: string
    full_name?: string
  }) =>
    request<AuthToken & { message: string }>("/api/v1/auth/set-password", {
      method: "POST",
      body: payload,
    }),
  inviteClient: (payload: {
    email: string
    full_name?: string
    company_name?: string
    client_id?: string
  }) =>
    request<InviteClientResponse>("/api/v1/admin/invite-client", {
      method: "POST",
      body: payload,
      auth: true,
    }),
  listInvites: () =>
    request<InviteListResponse>("/api/v1/admin/invites", {
      auth: true,
    }),
  revokeInvite: (inviteId: string) =>
    request<{ message: string }>(`/api/v1/admin/invite-client/${inviteId}/revoke`, {
      method: "POST",
      auth: true,
    }),
  resendInvite: (inviteId: string) =>
    request<InviteClientResponse>(`/api/v1/admin/invite-client/${inviteId}/resend`, {
      method: "POST",
      auth: true,
    }),
}
