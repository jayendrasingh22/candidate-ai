import { useEffect, useRef, useState } from 'react';
import MessageBubble from './MessageBubble';
import Composer from './Composer';
import { streamFromApi } from '../api';

const SUGGESTIONS = [
  'Tell me about this candidate.',
  'What are the main projects?',
  'Which project was the most technically demanding?',
  'What is the tech stack?',
  'Is this candidate looking for backend roles?',
];

const HISTORY_SENT = 12;

export default function ChatPanel({ profile, messages, setMessages }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controllerRef = useRef(null);
  const endRef = useRef(null);

  const firstName = profile?.name?.split(' ')[0];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;

    setError('');
    const history = messages.map(({ role, content: c }) => ({ role, content: c }));
    const botId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', content },
      { id: botId, role: 'assistant', content: '' },
    ]);

    const controller = new AbortController();
    controllerRef.current = controller;
    setBusy(true);

    try {
      await streamFromApi(
        '/api/chat',
        { message: content, history: history.slice(-HISTORY_SENT) },
        {
          signal: controller.signal,
          onChunk: (chunk) =>
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, content: m.content + chunk } : m))
            ),
        }
      );
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages((prev) => prev.filter((m) => !(m.id === botId && !m.content)));
      } else {
        setError(err.message);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId && !m.content
              ? { ...m, content: 'I could not respond just now. Please try again.' }
              : m
          )
        );
      }
    } finally {
      controllerRef.current = null;
      setBusy(false);
    }
  }

  function stop() {
    controllerRef.current?.abort();
  }

  function clear() {
    controllerRef.current?.abort();
    setMessages([]);
    setError('');
  }

  const lastIndex = messages.length - 1;

  return (
    <section className="panel" aria-label="Chat with the AI representative">
      <div className="chat-toolbar">
        <span className="status" aria-live="polite">
          <span className={busy ? 'status-dot live' : 'status-dot'} aria-hidden="true" />
          {busy ? 'Responding' : 'Ready'}
        </span>
        <button className="text-btn" onClick={clear} disabled={!messages.length}>
          Clear chat
        </button>
      </div>

      <div className="messages">
        {messages.length === 0 && (
          <div className="intro">
            <h2>
              {firstName ? `Ask anything about ${firstName}'s work.` : 'Ask anything about this candidate.'}
            </h2>
            <p>
              Education, projects, skills, and fit for a role. Answers come only from the verified profile. If something is not in it, the assistant will say so.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="suggestion" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <MessageBubble
            key={m.id}
            message={m}
            streaming={busy && i === lastIndex && m.role === 'assistant'}
          />
        ))}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <Composer onSend={send} onStop={stop} busy={busy} disabled={!profile} />
    </section>
  );
}
