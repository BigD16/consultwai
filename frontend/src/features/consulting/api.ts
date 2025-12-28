import axios from "axios"

const apiRoot = `${(
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "")}/api/v1/consulting`

const authHeaders = () => {
  const token = localStorage.getItem("access_token")
  return token ? { Authorization: `Bearer ${token}` } : undefined
}

export async function sendChat(prompt: string): Promise<string> {
  const response = await axios.post<{ response: string }>(
    `${apiRoot}/chat`,
    { prompt },
    { headers: authHeaders() },
  )
  return response.data.response
}

export async function requestIntakeDraft(prompt: string): Promise<string> {
  const response = await axios.post<{ draft: string }>(
    `${apiRoot}/intake_draft`,
    { prompt },
    { headers: authHeaders() },
  )
  return response.data.draft
}

export async function requestProposal(intakeSummary: string): Promise<string> {
  const response = await axios.post<{ proposal: string }>(
    `${apiRoot}/generate_proposal`,
    { intakeSummary },
    { headers: authHeaders() },
  )
  return response.data.proposal
}

export async function saveProposalDraft(payload: { title: string; content: string }) {
  const response = await axios.post<{
    id: string
    title: string
    content: string
    created_at: string
  }>(`${apiRoot}/proposal_drafts`, payload, { headers: authHeaders() })
  return response.data
}
