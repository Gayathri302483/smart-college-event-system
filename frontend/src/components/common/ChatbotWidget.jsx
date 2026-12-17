import { useState } from 'react';
import { Link } from 'react-router-dom';
import { analyticsService } from '../../services/analyticsService';

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am your College Event Assistant. Ask me about upcoming events, hackathons, registration steps, or certificates!',
      events: [],
    },
  ]);

  const handleSend = async (e) => {
    e.preventDefault();
    const query = input.trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text: query, events: [] }]);
    setInput('');
    setLoading(true);

    try {
      const data = await analyticsService.askChatbot(query);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: data.reply,
          events: data.has_events ? data.events : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Unable to reach the event assistant right now. Please try again.', events: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-print-none">
      {open && (
        <div className="chatbot-drawer">
          <div className="chatbot-header d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-robot fs-5" />
              <span className="fw-bold">Event Assistant</span>
            </div>
            <button type="button" className="btn-close btn-close-white" onClick={() => setOpen(false)} />
          </div>

          <div className="chatbot-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`d-flex flex-column ${msg.sender === 'user' ? 'align-items-end' : 'align-items-start'}`}>
                <div className={`chat-bubble ${msg.sender}`} style={{ whiteSpace: 'pre-line' }}>
                  {msg.text.replace(/\*\*/g, '')}
                </div>
                {msg.events?.length > 0 && (
                  <div className="mt-2 d-flex flex-column gap-2 w-100">
                    {msg.events.map((evt) => (
                      <Link
                        key={evt.id}
                        to={`/events/${evt.id}`}
                        onClick={() => setOpen(false)}
                        className="card-erp p-2 text-decoration-none d-flex align-items-center gap-2"
                      >
                        <img
                          src={evt.display_poster}
                          alt={evt.title}
                          style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 8 }}
                        />
                        <div className="min-w-0">
                          <div className="fw-bold small text-truncate" style={{ color: 'var(--text-main)' }}>
                            {evt.title}
                          </div>
                          <small className="text-muted">{evt.venue}</small>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="chat-bubble bot text-muted">
                <span className="spinner-grow spinner-grow-sm me-2" />
                Thinking...
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-2 border-top d-flex gap-2">
            <input
              type="text"
              className="form-control"
              placeholder="Ask about events, tickets..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <i className="bi bi-send-fill" />
            </button>
          </form>
        </div>
      )}

      <div className="chatbot-fab">
        <button
          type="button"
          className="chatbot-toggle-btn"
          onClick={() => setOpen((prev) => !prev)}
          title="College Event Assistant"
        >
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-chat-dots-fill'}`} />
        </button>
      </div>
    </div>
  );
}
