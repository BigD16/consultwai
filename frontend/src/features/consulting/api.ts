import axios from "axios"

const apiRoot = `${(
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "")}/api/v1/consulting`

const authHeaders = () => {
  const token = localStorage.getItem("access_token")
  return token ? { Authorization: `Bearer ${token}` } : undefined
}

type RawProposalDraft = {
  id: string
  title: string
  content: string
  client_id: string | null
  client_name?: string | null
  base_draft_id: string | null
  version_number: number
  version_count?: number
  status: string
  share_expires_at: string | null
  shared_at: string | null
  approved_at: string | null
  redline_notes: string | null
  converted_to_project_at: string | null
  created_at: string
  updated_at: string
}

function normalizeProposalDraft(draft: RawProposalDraft): ProposalDraftRecord {
  return {
    ...draft,
    client_name: draft.client_name ?? null,
    version_count: draft.version_count ?? 1,
  }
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

export async function generateWorkflowPlan(
  clientId: string,
  answers: IntakeAnswers,
): Promise<ConsultingPlanResponse> {
  const response = await axios.post<ConsultingPlanResponse>(
    `${apiRoot}/workflow/intake-plan`,
    {
      client_id: clientId,
      answers: {
        practice_name: answers.practiceName,
        contact_name: answers.contactName,
        specialty: answers.specialty,
        location: answers.location,
        num_providers: answers.numProviders,
        num_staff: answers.numStaff,
        num_exam_rooms: answers.numExamRooms,
        num_locations: answers.numLocations,
        current_ehr: answers.currentEHR,
        current_it_summary: answers.currentITSummary,
        pain_points: answers.painPoints,
        compliance_concerns: answers.complianceConcerns,
        budget: answers.budget,
        timeline: answers.timeline,
        hosting_preference: answers.hostingPreference,
        extra_notes: answers.extraNotes,
      },
    },
    { headers: authHeaders() },
  )
  return response.data
}

export async function generateWorkflowProposal(
  clientId: string,
  internalPlan: string,
  additionalGuidance?: string,
): Promise<ConsultingProposalResponse> {
  const response = await axios.post<ConsultingProposalResponse>(
    `${apiRoot}/workflow/proposal`,
    {
      client_id: clientId,
      internal_plan: internalPlan,
      additional_guidance: additionalGuidance || undefined,
    },
    { headers: authHeaders() },
  )
  return response.data
}

export async function sendWorkflowChat(payload: {
  clientId: string
  question: string
  context?: string
  stage?: string
}): Promise<ConsultingChatResponse> {
  const response = await axios.post<ConsultingChatResponse>(
    `${apiRoot}/workflow/chat`,
    {
      client_id: payload.clientId,
      question: payload.question,
      context: payload.context,
      stage: payload.stage || "planning",
    },
    { headers: authHeaders() },
  )
  return response.data
}

export type ClientRecord = {
  id: string
  name: string
  contact_name: string | null
  notes: string | null
  monthly_token_limit: number
  max_input_tokens: number
  max_output_tokens: number
  guardrail_level: string
  owner_id: string
  created_at: string
  updated_at: string
}

export type ClientTokenPolicy = {
  client_id: string
  monthly_token_limit: number
  max_input_tokens: number
  max_output_tokens: number
  guardrail_level: string
  current_month_tokens_used: number
  remaining_tokens: number
}

export type IntakeAnswers = {
  practiceName: string
  contactName: string
  specialty: string
  location: string
  numProviders: string
  numStaff: string
  numExamRooms: string
  numLocations: string
  currentEHR: string
  currentITSummary: string
  painPoints: string
  complianceConcerns: string
  budget: string
  timeline: string
  hostingPreference: string
  extraNotes: string
}

export type ConsultingPlanSection = {
  title: string
  content: string
}

export type ConsultingPlanResponse = {
  sections: ConsultingPlanSection[]
  follow_up_questions: string[]
  raw_draft: string
  token_policy: ClientTokenPolicy
}

export type ConsultingProposalResponse = {
  proposal: string
  token_policy: ClientTokenPolicy
}

export type ConsultingChatResponse = {
  response: string
  token_policy: ClientTokenPolicy
}

export type ProposalDraftRecord = {
  id: string
  title: string
  content: string
  client_id: string | null
  client_name: string | null
  base_draft_id: string | null
  version_number: number
  version_count: number
  status: string
  share_expires_at: string | null
  shared_at: string | null
  approved_at: string | null
  redline_notes: string | null
  converted_to_project_at: string | null
  created_at: string
  updated_at: string
}

export type ProposalVersionRecord = Omit<ProposalDraftRecord, "client_name" | "version_count">

export type ProposalShareRecord = {
  share_link: string
  expires_at: string
}

export type SharedProposalRecord = {
  id: string
  base_draft_id: string | null
  title: string
  content: string
  version_number: number
  status: string
  client_name: string | null
  created_at: string
  expires_at: string | null
  approved_at: string | null
  redline_notes: string | null
  consultant: {
    full_name: string | null
    company_name: string | null
    nickname: string | null
    email: string | null
    phone_number: string | null
    profile_image_data: string | null
  } | null
}

export async function saveProposalDraft(payload: {
  title: string
  content: string
  clientId: string
}) {
  const response = await axios.post<RawProposalDraft>(`${apiRoot}/proposal_drafts`, payload, {
    headers: authHeaders(),
  })
  return normalizeProposalDraft(response.data)
}

export async function fetchClients(): Promise<ClientRecord[]> {
  const response = await axios.get<ClientRecord[]>(`${apiRoot}/clients`, {
    headers: authHeaders(),
  })
  return response.data
}

export async function fetchClient(clientId: string): Promise<ClientRecord> {
  const response = await axios.get<ClientRecord>(`${apiRoot}/clients/${clientId}`, {
    headers: authHeaders(),
  })
  return response.data
}

export async function fetchClientTokenPolicy(clientId: string): Promise<ClientTokenPolicy> {
  const response = await axios.get<ClientTokenPolicy>(
    `${apiRoot}/clients/${clientId}/token-policy`,
    { headers: authHeaders() },
  )
  return response.data
}

export async function createClient(payload: {
  name: string
  contactName?: string
  notes?: string
  monthlyTokenLimit?: number
  maxInputTokens?: number
  maxOutputTokens?: number
  guardrailLevel?: string
}): Promise<ClientRecord> {
  const response = await axios.post<ClientRecord>(`${apiRoot}/clients`, payload, {
    headers: authHeaders(),
  })
  return response.data
}

export async function updateClient(
  clientId: string,
  payload: {
    name: string
    contactName?: string
    notes?: string
    monthlyTokenLimit?: number
    maxInputTokens?: number
    maxOutputTokens?: number
    guardrailLevel?: string
  },
): Promise<ClientRecord> {
  const response = await axios.put<ClientRecord>(`${apiRoot}/clients/${clientId}`, payload, {
    headers: authHeaders(),
  })
  return response.data
}

export async function deleteClient(clientId: string): Promise<void> {
  await axios.delete(`${apiRoot}/clients/${clientId}`, {
    headers: authHeaders(),
  })
}

export async function fetchProposalDrafts(clientId?: string): Promise<ProposalDraftRecord[]> {
  const response = await axios.get<RawProposalDraft[]>(`${apiRoot}/proposal_drafts`, {
    headers: authHeaders(),
    params: clientId ? { client_id: clientId } : undefined,
  })
  return response.data.map(normalizeProposalDraft)
}

export async function updateProposalDraft(
  draftId: string,
  payload: {
    title: string
    content: string
    clientId: string
  },
): Promise<ProposalDraftRecord> {
  const response = await axios.put<RawProposalDraft>(
    `${apiRoot}/proposal_drafts/${draftId}`,
    payload,
    { headers: authHeaders() },
  )
  return normalizeProposalDraft(response.data)
}

export async function deleteProposalDraft(draftId: string): Promise<void> {
  await axios.delete(`${apiRoot}/proposal_drafts/${draftId}`, {
    headers: authHeaders(),
  })
}

export async function fetchProposalVersions(draftId: string): Promise<ProposalVersionRecord[]> {
  const response = await axios.get<ProposalVersionRecord[]>(
    `${apiRoot}/proposal_drafts/${draftId}/versions`,
    { headers: authHeaders() },
  )
  return response.data
}

export async function shareProposalDraft(draftId: string): Promise<ProposalShareRecord> {
  const response = await axios.post<ProposalShareRecord>(
    `${apiRoot}/proposal_drafts/${draftId}/share`,
    {},
    { headers: authHeaders() },
  )
  return response.data
}

export async function convertProposalDraft(draftId: string): Promise<ProposalDraftRecord> {
  const response = await axios.post<RawProposalDraft>(
    `${apiRoot}/proposal_drafts/${draftId}/convert`,
    {},
    { headers: authHeaders() },
  )
  return normalizeProposalDraft(response.data)
}

export async function fetchSharedProposal(token: string): Promise<SharedProposalRecord> {
  const response = await axios.get<SharedProposalRecord>(`${apiRoot}/shared_proposals/${token}`)
  return response.data
}

export async function submitSharedProposalFeedback(
  token: string,
  payload: { approved: boolean; redline_notes?: string },
): Promise<SharedProposalRecord> {
  const response = await axios.post<SharedProposalRecord>(
    `${apiRoot}/shared_proposals/${token}/feedback`,
    payload,
  )
  return response.data
}
