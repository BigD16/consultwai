import { useState } from "react"

import { sendChat } from "../api"

type Message = {
  sender: "user" | "agent"
  text: string
}

function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)

  const sendMessage = async () => {
    if (!input.trim() || sending) return

    const prompt = input
    setMessages((prev) => [...prev, { sender: "user", text: prompt }])
    setInput("")
    setSending(true)

    try {
      const response = await sendChat(prompt)
      setMessages((prev) => [...prev, { sender: "agent", text: response }])
    } catch (error) {
      console.error(error)
      setMessages((prev) => [
        ...prev,
        { sender: "agent", text: "Error reaching the agent service." },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Live collaboration</div>
          <h1>Consulting agent chat</h1>
          <p className="muted">
            Ask clarifying questions mid-call or request quick drafts while you keep the
            conversation moving.
          </p>
        </div>
      </div>

      <div className="card chat-card">
        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="muted">No messages yet. Ask something to start.</div>
          )}
          {messages.map((msg, i) => (
            <div key={`${msg.sender}-${i}`} className={`chat-message ${msg.sender}`}>
              <div className="chat-label">{msg.sender === "user" ? "You" : "Agent"}</div>
              <div className="chat-bubble">{msg.text}</div>
            </div>
          ))}
        </div>

        <div className="chat-input">
          <input
            placeholder="Ask the agent for follow-up questions, summaries, or gear lists..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button className="btn primary" type="button" onClick={sendMessage} disabled={sending}>
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ChatWindow
