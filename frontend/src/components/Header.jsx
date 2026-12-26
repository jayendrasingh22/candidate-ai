export default function Header({ profile, tab, onTabChange, theme, onToggleTheme }) {
  const contact = profile?.contact || {};

  return (
    <header className="header">
      <div className="identity">
        <h1 className="name">{profile?.name || 'Loading profile'}</h1>
        <p className="headline">{profile?.headline || ' '}</p>
        <ul className="contact-line">
          {contact.location && <li>{contact.location}</li>}
          {contact.email && (
            <li>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
          )}
          {contact.linkedin && (
            <li>
              <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            </li>
          )}
          {contact.github && (
            <li>
              <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>
            </li>
          )}
        </ul>
      </div>

      <div className="header-controls">
        <div className="tabs" role="tablist" aria-label="Views">
          <button
            role="tab"
            id="tab-chat"
            aria-selected={tab === 'chat'}
            aria-controls="main"
            className={tab === 'chat' ? 'tab active' : 'tab'}
            onClick={() => onTabChange('chat')}
          >
            Ask about me
          </button>
          <button
            role="tab"
            id="tab-match"
            aria-selected={tab === 'match'}
            aria-controls="main"
            className={tab === 'match' ? 'tab active' : 'tab'}
            onClick={() => onTabChange('match')}
          >
            Job fit
          </button>
        </div>
        <button className="theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  );
}
