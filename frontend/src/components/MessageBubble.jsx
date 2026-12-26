import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

export default function MessageBubble({ message, streaming }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  if (isUser) {
    return (
      <div className="turn turn-user">
        <p className="user-text">{message.content}</p>
      </div>
    );
  }

  return (
    <div className="turn turn-ai">
      <div className="ai-body">
        {message.content ? (
          <div className="md">
            <ReactMarkdown>{message.content}</ReactMarkdown>
            {streaming && <span className="caret" aria-hidden="true" />}
          </div>
        ) : (
          <span className="typing" aria-label="The assistant is typing">
            <i />
            <i />
            <i />
          </span>
        )}
        {message.content && !streaming && (
          <button className="copy-btn" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  );
}
