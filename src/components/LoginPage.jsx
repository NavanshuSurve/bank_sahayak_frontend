import React, { useState } from 'react';
import { Brand, Icon } from './Icon.jsx';
import { t } from '../utils/format.js';
import { LANGUAGE_OPTIONS } from '../config.js';

export function LoginPage({
  language,
  onLanguageChange,
  backendStatus,
  loginBusy,
  loginError,
  onLogin,
  onRegister,
  onEnterDemo,
}) {
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [customerCode, setCustomerCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = event => {
    event.preventDefault();
    if (!username.trim() || !password) return;
    if (authTab === 'register') {
      if (!customerCode.trim()) return;
      onRegister(username.trim(), password, customerCode.trim());
    } else {
      onLogin(username.trim(), password);
    }
  };

  return (
    <div className="login-page">
      <section className="login-story">
        <Brand />
        <h1>
          A little simpler.
          <br />
          A little closer.
          <br />
          <em>A lot more you.</em>
        </h1>
        <p>Meet a familiar way to bank. In your language, at your pace, with you in control.</p>
        <div className="login-language">
          <span>English</span>
          <span>हिन्दी</span>
          <span>Hinglish</span>
        </div>
        <div className="login-story-footer">
          <Icon name="shield" />
          Token authentication · Same-origin BFF proxy
        </div>
      </section>

      <main className="login-form-side" id="main-content">
        <div className="login-card">
          <div className="between">
            {!backendStatus.checked ? (
              <span className="pill gray">Checking backend…</span>
            ) : backendStatus.ready ? (
              <span className="pill green">
                <i className="dot" />
                Backend &amp; DB ready
              </span>
            ) : backendStatus.healthy ? (
              <span className="pill amber">
                <i className="dot" />
                API up · DB not ready
              </span>
            ) : (
              <span className="pill red">
                <i className="dot" />
                Backend offline
              </span>
            )}
            <label>
              <span className="sr-only">Language</span>
              <select
                className="language-select"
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

          <div className="between" style={{ marginTop: 18 }}>
            <h2 style={{ marginTop: 0 }}>{authTab === 'login' ? 'Welcome back.' : 'Create login.'}</h2>
            <div className="seg-tabs" role="tablist">
              <button
                type="button"
                className={`seg-tab ${authTab === 'login' ? 'active' : ''}`}
                onClick={() => setAuthTab('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                className={`seg-tab ${authTab === 'register' ? 'active' : ''}`}
                onClick={() => setAuthTab('register')}
              >
                Register
              </button>
            </div>
          </div>

          <p>
            {authTab === 'login'
              ? 'Sign in with your customer credentials (CUST001–CUST005) or staff admin (BANK_ADMIN).'
              : 'Requires ALLOW_PUBLIC_REGISTRATION=true on the backend and a 12+ character password.'}
          </p>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-username">{t(language, 'username')}</label>
              <input
                id="login-username"
                name="username"
                autoComplete="username"
                placeholder="CUST001"
                value={username}
                onChange={e => setUsername(e.target.value)}
                disabled={loginBusy}
                required
              />
            </div>

            {authTab === 'register' ? (
              <div className="field">
                <label htmlFor="register-customer-code">Customer code</label>
                <input
                  id="register-customer-code"
                  name="customer_code"
                  placeholder="CUST001"
                  maxLength={20}
                  value={customerCode}
                  onChange={e => setCustomerCode(e.target.value)}
                  disabled={loginBusy}
                  required
                />
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="login-password">{t(language, 'password')}</label>
              <div className="password-wrapper">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authTab === 'register' ? 'new-password' : 'current-password'}
                  minLength={authTab === 'register' ? 12 : undefined}
                  placeholder={authTab === 'register' ? 'At least 12 characters' : 'Enter password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={loginBusy}
                  required
                />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Icon name={showPassword ? 'eyeoff' : 'eye'} />
                </button>
              </div>
            </div>

            {loginError ? (
              <p className="field-error" style={{ marginBottom: 14 }} role="alert">
                {loginError}
              </p>
            ) : null}

            <button className="button navy full" type="submit" disabled={loginBusy}>
              {loginBusy
                ? authTab === 'register'
                  ? 'Creating…'
                  : 'Signing in…'
                : authTab === 'register'
                ? 'Register account'
                : t(language, 'login')}
              <Icon name="arrow" />
            </button>
          </form>

          <div className="login-divider">OR</div>

          <button type="button" className="button secondary full" onClick={onEnterDemo}>
            {t(language, 'enterDemo')}
            <Icon name="arrow" />
          </button>

          <div className="notice neutral">
            <Icon name="info" />
            <span>
              {backendStatus.detail}. Demo credentials live locally in{' '}
              <code>bank_sahayak/database/.demo_credentials.json</code> after seeding.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
