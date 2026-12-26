import { useEffect, useRef, useState } from 'react';

export default function Composer({ onSend, onStop, busy, disabled }) {
  const [value, setValue] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  function submit(e) {
    e?.preventDefault();
    if (busy || !value.trim()) return;
    onSend(value);
    setValue('');
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask about projects, skills, or fit for a role"
        maxLength={1000}
        aria-label="Your question"
        disabled={disabled}
      />
      {busy ? (
        <button type="button" className="send stop" onClick={onStop}>
          Stop
        </button>
      ) : (
        <button type="submit" className="send" disabled={disabled || !value.trim()}>
          Send
        </button>
      )}
    </form>
  );
}
