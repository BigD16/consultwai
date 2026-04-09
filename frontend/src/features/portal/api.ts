import axios from "axios"

const portalRoot = `${(import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "")}/api/v1/portal`

const authHeaders = () => {
  const token = localStorage.getItem("access_token")
  return token ? { Authorization: `Bearer ${token}` } : undefined
}

export type PortalOverview = {
  client_id: string
  client_name: string
  pending_approvals: number
  shared_files: number
  active_open_items: number
  unread_messages: number
  recent_updates: number
}

export type PortalProposal = {
  id: string
  title: string
  content: string
  version_number: number
  version_count: number
  status: string
  created_at: string
  updated_at: string
}

export type PortalConsultant = {
  full_name: string | null
  company_name: string | null
  nickname: string | null
  email: string | null
  phone_number: string | null
  profile_image_data: string | null
}

export type PortalSharedProposal = {
  id: string
  title: string
  content: string
  version_number: number
  status: string
  client_name: string | null
  created_at: string
  expires_at: string | null
  approved_at: string | null
  redline_notes: string | null
  consultant: PortalConsultant | null
}

export type PortalFile = {
  id: string
  client_id: string
  owner_id: string
  title: string
  description: string | null
  file_name: string
  mime_type: string
  size_bytes: number
  created_at: string
  updated_at: string
}

export type PortalUpdate = {
  id: string
  client_id: string
  owner_id: string
  title: string
  body: string
  category: string
  created_at: string
}

export type PortalOpenItem = {
  id: string
  client_id: string
  owner_id: string
  title: string
  description: string | null
  status: string
  owner_type: string
  due_datetime: string | null
  created_at: string
  updated_at: string
}

export type PortalMessage = {
  id: string
  client_id: string
  owner_id: string
  sender_user_id: string
  sender_role: string
  sender_name: string | null
  body: string
  is_read: boolean
  created_at: string
}

export async function fetchPortalOverview() {
  const response = await axios.get<PortalOverview>(`${portalRoot}/overview`, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalProposals() {
  const response = await axios.get<PortalProposal[]>(`${portalRoot}/proposals`, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalPendingApprovals() {
  const response = await axios.get<PortalProposal[]>(`${portalRoot}/proposals/pending`, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalProposal(draftId: string) {
  const response = await axios.get<PortalSharedProposal>(`${portalRoot}/proposals/${draftId}`, { headers: authHeaders() })
  return response.data
}

export async function submitPortalProposalFeedback(draftId: string, payload: { approved: boolean; redline_notes?: string }) {
  const response = await axios.post<PortalSharedProposal>(`${portalRoot}/proposals/${draftId}/feedback`, payload, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalFiles() {
  const response = await axios.get<PortalFile[]>(`${portalRoot}/files`, { headers: authHeaders() })
  return response.data
}

export async function downloadPortalFile(fileId: string) {
  const response = await axios.get<{ file_name: string; mime_type: string; data_base64: string }>(`${portalRoot}/files/${fileId}/download`, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalUpdates() {
  const response = await axios.get<PortalUpdate[]>(`${portalRoot}/updates`, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalOpenItems() {
  const response = await axios.get<PortalOpenItem[]>(`${portalRoot}/open-items`, { headers: authHeaders() })
  return response.data
}

export async function updatePortalOpenItem(itemId: string, payload: { status?: string }) {
  const response = await axios.patch<PortalOpenItem>(`${portalRoot}/open-items/${itemId}`, payload, { headers: authHeaders() })
  return response.data
}

export async function fetchPortalMessages() {
  const response = await axios.get<PortalMessage[]>(`${portalRoot}/messages`, { headers: authHeaders() })
  return response.data
}

export async function createPortalMessage(body: string) {
  const response = await axios.post<PortalMessage>(`${portalRoot}/messages`, { body }, { headers: authHeaders() })
  return response.data
}

export async function fetchConsultantPortalFiles(clientId: string) {
  const response = await axios.get<PortalFile[]>(`${portalRoot}/clients/${clientId}/files`, { headers: authHeaders() })
  return response.data
}

export async function createConsultantPortalFile(clientId: string, payload: { title: string; description?: string; file_name: string; file_data_url: string }) {
  const response = await axios.post<PortalFile>(`${portalRoot}/clients/${clientId}/files`, payload, { headers: authHeaders() })
  return response.data
}

export async function deleteConsultantPortalFile(clientId: string, fileId: string) {
  await axios.delete(`${portalRoot}/clients/${clientId}/files/${fileId}`, { headers: authHeaders() })
}

export async function fetchConsultantPortalUpdates(clientId: string) {
  const response = await axios.get<PortalUpdate[]>(`${portalRoot}/clients/${clientId}/updates`, { headers: authHeaders() })
  return response.data
}

export async function createConsultantPortalUpdate(clientId: string, payload: { title: string; body: string; category?: string }) {
  const response = await axios.post<PortalUpdate>(`${portalRoot}/clients/${clientId}/updates`, payload, { headers: authHeaders() })
  return response.data
}

export async function fetchConsultantPortalOpenItems(clientId: string) {
  const response = await axios.get<PortalOpenItem[]>(`${portalRoot}/clients/${clientId}/open-items`, { headers: authHeaders() })
  return response.data
}

export async function createConsultantPortalOpenItem(clientId: string, payload: {
  title: string
  description?: string
  status?: string
  owner_type?: string
  due_datetime?: string | null
}) {
  const response = await axios.post<PortalOpenItem>(`${portalRoot}/clients/${clientId}/open-items`, payload, { headers: authHeaders() })
  return response.data
}

export async function updateConsultantPortalOpenItem(clientId: string, itemId: string, payload: {
  title?: string
  description?: string
  status?: string
  owner_type?: string
  due_datetime?: string | null
}) {
  const response = await axios.patch<PortalOpenItem>(`${portalRoot}/clients/${clientId}/open-items/${itemId}`, payload, { headers: authHeaders() })
  return response.data
}

export async function fetchConsultantPortalMessages(clientId: string) {
  const response = await axios.get<PortalMessage[]>(`${portalRoot}/clients/${clientId}/messages`, { headers: authHeaders() })
  return response.data
}

export async function createConsultantPortalMessage(clientId: string, body: string) {
  const response = await axios.post<PortalMessage>(`${portalRoot}/clients/${clientId}/messages`, { body }, { headers: authHeaders() })
  return response.data
}
