import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bot, Send, Sparkles } from 'lucide-react';

const roles = {
  student: {
    title: 'Student',
    intro: 'Ask me to compare hostel options, make a search plan, or prepare questions for a viewing.',
    prompts: ['Find a hostel under ₦200,000', 'Compare shared and private rooms', 'What should I ask before paying?'],
  },
  landlord: {
    title: 'Landlord',
    intro: 'Get help preparing an accurate listing, choosing useful property photos, and answering student questions.',
    prompts: ['Help me write a clear hostel listing', 'Which property photos should I add?', 'What details should students know?'],
  },
  agent: {
    title: 'Agent',
    intro: 'Organize property details and get help communicating clearly with students and owners.',
    prompts: ['Make a listing information checklist', 'How do I answer a student enquiry?', 'Prepare a property viewing checklist'],
  },
};

function Logo({ onHome }) {
  return (
    <a className="brand" href="#home" aria-label="Hosta home" onClick={onHome}>
      <span className="brand-mark">H</span>
      <span>Hosta<span className="brand-period">.</span></span>
    </a>
  );
}

export default function AssistantPage({ onHome, onLandlord }) {
  const [role, setRole] = useState('student');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  function changeRole(nextRole) {
    setRole(nextRole);
    setMessages([]);
    setErrorMessage('');
  }

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    const nextMessages = [...messages, { role: 'user', content: text }].slice(-12);
    setMessages(nextMessages);
    setDraft('');
    setErrorMessage('');
    setIsSending(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, messages: nextMessages }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'The Hosta guide could not reply. Please try again.');
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }].slice(-12));
    } catch (error) {
      setErrorMessage(error.message || 'Could not reach the Hosta guide. Check your connection and try again.');
      setDraft(text);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main className="secondary-page assistant-page">
      <header className="secondary-header">
        <Logo onHome={onHome} />
        <button type="button" className="auth-back" onClick={onHome}><ArrowLeft size={16} /> Back to Hosta</button>
      </header>
      <section className="assistant-layout">
        <div className="assistant-heading">
          <div className="assistant-icon"><Bot size={24} /></div>
          <div className="eyebrow muted-eyebrow">HOSTA AI GUIDE</div>
          <h1>How can I help?</h1>
          <p>Ask about the site, finding a student home, or preparing a property listing.</p>
        </div>

        <div className="assistant-role-picker" role="tablist" aria-label="Choose your role">
          {Object.entries(roles).map(([key, value]) => (
            <button
              type="button"
              role="tab"
              aria-selected={role === key}
              className={role === key ? 'assistant-role active-role' : 'assistant-role'}
              key={key}
              onClick={() => changeRole(key)}
              disabled={isSending}
            >
              {value.title}
            </button>
          ))}
        </div>

        <p className="assistant-role-intro"><Sparkles size={15} />{roles[role].intro}</p>
        <div className="assistant-chat" aria-live="polite" aria-label="Conversation with Hosta AI">
          {messages.length === 0 ? (
            <div className="assistant-welcome">
              <span className="assistant-bot-mark"><Bot size={19} /></span>
              <p>{roles[role].intro}</p>
            </div>
          ) : messages.map((message, index) => (
            <div
              className={`chat-message ${message.role === 'user' ? 'user-message' : 'bot-message'}`}
              key={`${message.role}-${index}`}
            >
              <span>{message.role === 'user' ? 'You' : 'Hosta AI'}</span>
              <p>{message.content}</p>
            </div>
          ))}
          {isSending && <div className="chat-message bot-message" role="status"><span>Hosta AI</span><p>Thinking…</p></div>}
          <div ref={chatEndRef} />
        </div>

        {errorMessage && <p className="auth-message auth-message-error" role="alert">{errorMessage}</p>}

        <div className="assistant-prompts" aria-label="Suggested questions">
          {roles[role].prompts.map((prompt) => (
            <button type="button" key={prompt} onClick={() => setDraft(prompt)} disabled={isSending}>{prompt}</button>
          ))}
        </div>

        <form className="assistant-composer" onSubmit={sendMessage}>
          <label className="sr-only" htmlFor="assistant-input">Ask Hosta AI a question</label>
          <input
            id="assistant-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Ask as a ${roles[role].title.toLowerCase()}…`}
            maxLength={2000}
            disabled={isSending}
          />
          <button type="submit" aria-label="Send question" disabled={isSending || !draft.trim()}>
            <Send size={17} />
          </button>
        </form>

        <p className="assistant-disclaimer">
          When configured, Hosta AI sends your message to OpenAI and API usage may incur charges. Don’t share passwords, payment details, or identity documents.
          Listings are sample data; confirm availability and terms with the property manager. Hosta cannot book or verify a property yet.
        </p>
        <button className="assistant-inline-link" type="button" onClick={onLandlord}>
          Open landlord listing information <ArrowRight size={14} />
        </button>
      </section>
    </main>
  );
}
