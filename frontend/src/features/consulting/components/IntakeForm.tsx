import { type ChangeEvent, type FormEvent, useState } from "react"

import { requestIntakeDraft } from "../api"

type IntakeFormState = {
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

const emptyForm: IntakeFormState = {
  practiceName: "",
  contactName: "",
  specialty: "",
  location: "",
  numProviders: "",
  numStaff: "",
  numExamRooms: "",
  numLocations: "",
  currentEHR: "",
  currentITSummary: "",
  painPoints: "",
  complianceConcerns: "",
  budget: "",
  timeline: "",
  hostingPreference: "",
  extraNotes: "",
}

function IntakeForm() {
  const [form, setForm] = useState<IntakeFormState>(emptyForm)
  const [loading, setLoading] = useState(false)
  const [proposal, setProposal] = useState("")
  const [error, setError] = useState("")

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setProposal("")
    setError("")
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setProposal("")

    const prompt = `
I have a new client for my IT consulting company. They own a medical practice and here are their details:

Practice Name: ${form.practiceName}
Contact Name: ${form.contactName}
Specialty / Type of Practice: ${form.specialty}
Location: ${form.location}
Number of Providers (doctors/NPs/PA): ${form.numProviders}
Total Staff (front desk, nurses, billing, etc.): ${form.numStaff}
Number of Exam Rooms: ${form.numExamRooms}
Number of Locations: ${form.numLocations}

Current EHR/EMR System: ${form.currentEHR}
Current IT Environment Summary: ${form.currentITSummary}

Current Pain Points / Problems:
${form.painPoints}

Compliance & Security Concerns:
${form.complianceConcerns}

Approximate Budget: ${form.budget}
Desired Timeline: ${form.timeline}
Hosting Preference (on-prem / cloud / hybrid): ${form.hostingPreference}

Additional Notes:
${form.extraNotes}

Using this information, please:
1. Summarize the client's needs in your own words.
2. Propose a high-level IT architecture for this practice (network, workstations, servers/cloud, Wi-Fi, backup, security).
3. Provide an in-depth infrastructure breakdown covering routers, switches, VoIP phones, mice, laptops, accountant and management workstations, patient room workstations, high-resolution computers, printer/scanner units, tablets, security cameras, microphones, network attached storage, next-generation firewalls, keyboards, countertop terminals, ID makers, electronic signature pads, and standalone security pods wherever relevant.
4. Provide a budgetary price breakdown with estimated quantity, unit cost, and extended cost using realistic market pricing, and clearly note assumptions if exact counts are still unknown.
5. Call out HIPAA-related considerations that I should explicitly discuss with them.
6. Suggest 5-10 follow-up questions I should ask the client to refine the design further.

Write this as if you are preparing an internal planning note for me (the IT consultant), not for the client directly.
`

    try {
      const draft = await requestIntakeDraft(prompt)
      setProposal(draft)
    } catch (err) {
      console.error(err)
      setError("Something went wrong talking to the agent. Check the backend.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Client discovery</div>
          <p className="muted">
            Guide the call, keep the story organized, and let the agent turn it into an
            architecture draft with follow-up prompts.
          </p>
        </div>
        <div className="header-actions">
          <div className="pill soft">Live note-taking</div>
          <button className="btn ghost" type="button" onClick={resetForm}>
            Clear form
          </button>
        </div>
      </div>

      <div className="two-column">
        <form className="card form-card" onSubmit={handleSubmit}>
          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Practice basics</div>
            </div>
            <span className="muted">Lead-in questions for the opening minutes.</span>
          </div>
            <div className="grid two-col">
              <div className="field">
                <label>Practice name</label>
                <input
                  name="practiceName"
                  value={form.practiceName}
                  onChange={handleChange}
                  placeholder="Sunrise Family Medicine"
                />
              </div>
              <div className="field">
                <label>Primary contact</label>
                <input
                  name="contactName"
                  value={form.contactName}
                  onChange={handleChange}
                  placeholder="Dr. Smith or practice manager"
                />
              </div>
              <div className="field">
                <label>Specialty / type</label>
                <input
                  name="specialty"
                  value={form.specialty}
                  onChange={handleChange}
                  placeholder="Family medicine, pediatrics, dermatology..."
                />
              </div>
              <div className="field">
                <label>Location</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="City, state"
                />
              </div>
              <div className="field">
                <label>Number of locations</label>
                <input
                  name="numLocations"
                  value={form.numLocations}
                  onChange={handleChange}
                  placeholder="1, 2, 3..."
                />
              </div>
            </div>
          </div>

          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Scale of the footprint</div>
            </div>
            <span className="muted">Helps size network, endpoints, and licensing.</span>
          </div>
            <div className="grid three-col">
              <div className="field">
                <label>Providers</label>
                <input
                  name="numProviders"
                  value={form.numProviders}
                  onChange={handleChange}
                  placeholder="Doctors / NPs / PAs"
                />
              </div>
              <div className="field">
                <label>Total staff</label>
                <input
                  name="numStaff"
                  value={form.numStaff}
                  onChange={handleChange}
                  placeholder="Front desk, billing, nurses"
                />
              </div>
              <div className="field">
                <label>Exam rooms</label>
                <input
                  name="numExamRooms"
                  value={form.numExamRooms}
                  onChange={handleChange}
                  placeholder="8, 12, 20..."
                />
              </div>
            </div>
          </div>

          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Systems + story</div>
            </div>
            <span className="muted">Keep it conversational, not a checklist.</span>
          </div>
            <div className="field">
              <label>Current EHR / EMR</label>
              <input
                name="currentEHR"
                value={form.currentEHR}
                onChange={handleChange}
                placeholder="Epic, Athenahealth, eClinicalWorks, unsure..."
              />
            </div>
            <div className="field">
              <label>Current IT environment summary</label>
              <textarea
                name="currentITSummary"
                value={form.currentITSummary}
                onChange={handleChange}
                placeholder="On-prem server? Cloud EMR only? Aging switches? Any managed services?"
              />
            </div>
          </div>

          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Pain + compliance</div>
            </div>
            <span className="muted">Note what worries them most.</span>
          </div>
            <div className="grid two-col">
              <div className="field">
                <label>Pain points</label>
                <textarea
                  name="painPoints"
                  value={form.painPoints}
                  onChange={handleChange}
                  placeholder="Unreliable Wi-Fi? Slow EHR? Hardware refresh overdue? No MFA?"
                />
              </div>
              <div className="field">
                <label>Compliance concerns</label>
                <textarea
                  name="complianceConcerns"
                  value={form.complianceConcerns}
                  onChange={handleChange}
                  placeholder="HIPAA gaps, audit trails, BYOD, access controls..."
                />
              </div>
            </div>
          </div>

          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Budget + timing</div>
            </div>
            <span className="muted">Anchors proposal scope and phasing.</span>
          </div>
            <div className="grid three-col">
              <div className="field">
                <label>Budget</label>
                <input
                  name="budget"
                  value={form.budget}
                  onChange={handleChange}
                  placeholder="$50k capex? $5k/mo? Range is fine."
                />
              </div>
              <div className="field">
                <label>Timeline</label>
                <input
                  name="timeline"
                  value={form.timeline}
                  onChange={handleChange}
                  placeholder="Go-live target, phasing preferences"
                />
              </div>
              <div className="field">
                <label>Hosting preference</label>
                <input
                  name="hostingPreference"
                  value={form.hostingPreference}
                  onChange={handleChange}
                  placeholder="On-prem, cloud, hybrid?"
                />
              </div>
            </div>
          </div>

          <div className="section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Extras</div>
            </div>
            <span className="muted">Parking lot items, politics, or context.</span>
          </div>
            <textarea
              name="extraNotes"
              className="input-area"
              value={form.extraNotes}
              onChange={handleChange}
              placeholder="M&A, provider onboarding backlog, growth targets..."
            />
          </div>

          <div className="form-footer">
            <div className="muted">
              The agent will return an internal planning draft you can refine before sending.
            </div>
            <div className="button-row">
              <button className="btn ghost" type="button" onClick={resetForm}>
                Reset
              </button>
              <button className="btn primary" type="submit" disabled={loading}>
                {loading ? "Working..." : "Generate draft"}
              </button>
            </div>
          </div>
          {error && <div className="error">{error}</div>}
        </form>

        <div className="card info-card">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Internal output</div>
            </div>
            <span className="muted">Review before client-facing use.</span>
          </div>

          <div className="divider" />
          {proposal ? (
            <pre>{proposal}</pre>
          ) : (
            <div className="muted">
              The response will appear here. Keep capturing notes while it generates.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default IntakeForm
