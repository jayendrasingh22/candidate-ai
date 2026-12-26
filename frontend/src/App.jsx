import { useEffect, useState } from 'react';
import Header from './components/Header';
import ChatPanel from './components/ChatPanel';
import MatchPanel from './components/MatchPanel';
import { fetchProfile } from './api';

const CHAT_KEY = 'candidate-ai:chat:v1';
const THEME_KEY = 'candidate-ai:theme';

function loadMessages() {
  try {
    return JSON.parse(localStorage.getItem(CHAT_KEY)) || [];
  } catch {
    return [];
  }
}

function initialTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('chat');
  const [theme, setTheme] = useState(initialTheme);
  const [messages, setMessages] = useState(loadMessages);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-60)));
  }, [messages]);

  useEffect(() => {
    fetchProfile().then(setProfile).catch((err) => console.error(err));
  }, []);

  return (
    <div className="app">
      <Header
        profile={profile}
        tab={tab}
        onTabChange={setTab}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
      <main className="main" id="main">
        {tab === 'chat' ? (
          <ChatPanel profile={profile} messages={messages} setMessages={setMessages} />
        ) : (
          <MatchPanel />
        )}
      </main>
      <footer className="footer">
        Answers come only from the candidate's verified profile and are AI-generated. Verify key details directly with the candidate.
      </footer>
    </div>
  );
}
