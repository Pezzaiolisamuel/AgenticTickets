import { useEffect, useRef, useState } from 'react'

const STATIC_REPLY = 'AI in build'

function App() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const messagesEndRef = useRef(null)

  const hasStartedChat = messages.length > 0

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = (event) => {
    event.preventDefault()

    const trimmedInput = input.trim()
    if (!trimmedInput) {
      return
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: `${Date.now()}-user`,
        role: 'user',
        text: trimmedInput,
      },
      {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        text: STATIC_REPLY,
      },
    ])
    setInput('')
  }

  return (
    <main className={`app-shell${hasStartedChat ? ' app-shell-chat' : ''}`}>
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      {!hasStartedChat ? (
        <section className="hero-panel">
          <span className="hero-badge">Workflow Portfolio AI</span>
          <h1>Ask anything about your workflows.</h1>
          <p>
            Start with a question. This landing page will turn into a chat once
            the first message is sent.
          </p>

          <form className="composer composer-hero" onSubmit={handleSubmit}>
            <textarea
              className="composer-input"
              rows="1"
              placeholder="Type your question here..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button className="composer-button" type="submit">
              Send
            </button>
          </form>
        </section>
      ) : (
        <section className="chat-layout">
          <header className="chat-header">
            <div>
              <span className="hero-badge">Workflow Portfolio AI</span>
              <h1>Conversation</h1>
            </div>
            <p>
              Backend replies can plug in here later. For now, each message gets
              a placeholder response.
            </p>
          </header>

          <div className="message-list">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`message-bubble message-${message.role}`}
              >
                <span className="message-role">
                  {message.role === 'user' ? 'You' : 'Assistant'}
                </span>
                <p>{message.text}</p>
              </article>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form className="composer composer-chat" onSubmit={handleSubmit}>
            <textarea
              className="composer-input"
              rows="1"
              placeholder="Ask a follow-up question..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button className="composer-button" type="submit">
              Send
            </button>
          </form>
        </section>
      )}
    </main>
  )
}

export default App
