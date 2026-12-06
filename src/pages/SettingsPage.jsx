import React from 'react';

import { LANGUAGE_OPTIONS } from '../config.js';

export function SettingsPage({
  language,
  onLanguageChange,
  hideBalances,
  onTogglePrivacy,
  onClearChat,
  isDemo,
  customer,
  backendStatus,
}) {
  const rows = [
    [
      'Session mode',
      isDemo
        ? 'Offline synthetic demo mode.'
        : `Authenticated live session for ${customer?.customer_code || 'customer'}.`,
      isDemo ? 'Demo' : 'Live',
      isDemo ? 'amber' : 'green',
    ],
    [
      'Backend readiness',
      backendStatus.detail,
      backendStatus.ready ? 'Ready' : backendStatus.healthy ? 'DB Check' : 'Offline',
      backendStatus.ready ? 'green' : 'amber',
    ],
    [
      'Same-origin BFF proxy',
      'Proxies /api, /auth, /health, /ready and injects X-BankSahayak-Service-Key server-side.',
      'Active',
      'green',
    ],
    [
      'Voice STT & AI endpoints',
      'Uploads audio to /api/voice/transcribe/ and /api/voice/chat/; text chat uses /api/ai/chat/ (requires ENABLE_LEGACY_AI=true).',
      'Connected',
      'green',
    ],
  ];

  return (
    <div className="stack full-content">
      <section className="panel">
        <div className="panel-head">
          <h2>Your preferences</h2>
        </div>
        <div className="panel-body">
          <div className="settings-row">
            <div>
              <strong>Language / भाषा</strong>
              <p>English and Hindi controls. Hinglish for conversations.</p>
            </div>
            <label>
              <span className="sr-only">Preferred language</span>
              <select
                className="select-input"
                value={language}
                onChange={e => onLanguageChange(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="settings-row">
            <div>
              <strong>Hide account balances</strong>
              <p>Keep balances private across the dashboard and assistant.</p>
            </div>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={hideBalances}
              aria-label="Hide account balances"
              onClick={onTogglePrivacy}
            />
          </div>

          <div className="settings-row">
            <div>
              <strong>Clear conversation</strong>
              <p>Remove messages and discard any audio preview.</p>
            </div>
            <button type="button" className="button secondary" onClick={onClearChat}>
              Clear
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Connected backend status</h2>
        </div>
        <div className="panel-body">
          {rows.map(([title, desc, label, color]) => (
            <div className="settings-row" key={title}>
              <div>
                <strong>{title}</strong>
                <p>{desc}</p>
              </div>
              <span className={`pill ${color}`}>{label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
