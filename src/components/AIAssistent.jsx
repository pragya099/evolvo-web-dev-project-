
function AIAssistant() {
  return (
    <section className="ai-page">
      <div className="ai-header">
        <span className="ai-label">EVOLVO INTELLIGENCE</span>
        <h1>Your Personal Shopping Assistant</h1>
        <p>
          Find products that match your needs, preferences, and budget.
        </p>
      </div>

      <div className="ai-chat-container">
        <div className="ai-message assistant-message">
          <p>
            Hello! I'm your EVOLVO shopping assistant.
            What are you looking for today?
          </p>
        </div>

        <div className="ai-suggestions">
          <button>Suggest study essentials</button>
          <button>Find products under ₹1000</button>
          <button>Recommend sustainable products</button>
        </div>

        <form className="ai-input-form">
          <input
            type="text"
            placeholder="Ask me anything about products..."
          />
          <button type="submit">Send</button>
        </form>
      </div>
    </section>
  )
}

export default AIAssistant
