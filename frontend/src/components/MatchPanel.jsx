import { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { streamFromApi } from '../api';

const MIN_CHARS = 40;

export default function MatchPanel() {
  const [jd, setJd] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const controllerRef = useRef(null);

  const tooShort = jd.trim().length < MIN_CHARS;

  async function analyse(e) {
    e.preventDefault();
    if (busy || tooShort) return;

    setBusy(true);
    setError('');
    setResult('');
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      await streamFromApi(
        '/api/match',
        { job_description: jd.trim() },
        { signal: controller.signal, onChunk: (c) => setResult((r) => r + c) }
      );
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      controllerRef.current = null;
      setBusy(false);
    }
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel match" aria-label="Job description fit analysis">
      <form className="match-form" onSubmit={analyse}>
        <label htmlFor="jd" className="field-label">
          Paste a job description
        </label>
        <textarea
          id="jd"
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          placeholder="Paste the full role description, including required skills and responsibilities."
          rows={8}
          maxLength={10000}
          disabled={busy}
        />
        <div className="match-actions">
          <span className="hint">
            {tooShort ? `At least ${MIN_CHARS} characters needed` : `${jd.length.toLocaleString()} characters`}
          </span>
          {busy ? (
            <button type="button" className="send stop" onClick={() => controllerRef.current?.abort()}>
              Stop
            </button>
          ) : (
            <button type="submit" className="send" disabled={tooShort}>
              Assess fit
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {(result || busy) && (
        <article className="result" aria-live="polite">
          {result ? (
            <div className="md">
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
          ) : (
            <span className="typing" aria-label="Analysing">
              <i />
              <i />
              <i />
            </span>
          )}
          {result && !busy && (
            <button className="copy-btn" onClick={copyResult}>
              {copied ? 'Copied' : 'Copy analysis'}
            </button>
          )}
        </article>
      )}
    </section>
  );
}
