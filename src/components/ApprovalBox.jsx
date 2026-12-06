import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { CONFIG } from '../config.js';
import { Icon } from './Icon.jsx';

const TERMINAL_STATUSES = ['EXECUTED', 'FAILED', 'DENIED', 'EXPIRED'];

const STATUS_LABELS = {
  PENDING: 'Awaiting approval',
  APPROVED: 'Approved',
  EXECUTED: 'Completed',
  FAILED: 'Failed',
  DENIED: 'Cancelled',
  EXPIRED: 'Expired',
};

const STATUS_TONES = {
  PENDING: 'amber',
  APPROVED: 'amber',
  EXECUTED: 'green',
  FAILED: 'red',
  DENIED: 'gray',
  EXPIRED: 'gray',
};

const RISK_LABELS = {
  LOW: 'Low risk',
  MEDIUM: 'Medium risk',
  HIGH: 'High risk',
};

function receiptRows(receipt) {
  if (!receipt || typeof receipt !== 'object') return [];
  return Object.entries(receipt).filter(
    ([key, value]) =>
      key !== 'transactions' &&
      value !== null &&
      ['string', 'number', 'boolean'].includes(typeof value)
  );
}

function referenceList(receipt) {
  return (receipt?.transactions || [])
    .map(tx => tx?.reference_number)
    .filter(Boolean);
}

/**
 * Isolated approval window for AI-initiated banking writes.
 *
 * Password and OTP values live only in uncontrolled DOM inputs and local
 * variables: they are never put in React state, props, events, logs or the
 * chat transcript, and they are cleared before the request is sent.
 */
export function ApprovalBox({ approvalId, token, language, onComplete }) {
  const [approval, setApproval] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [summary, setSummary] = useState('');
  const passwordRef = useRef(null);
  const otpRef = useRef(null);

  const clearSecrets = useCallback(() => {
    if (passwordRef.current) passwordRef.current.value = '';
    if (otpRef.current) otpRef.current.value = '';
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await apiRequest(CONFIG.routes.approvalDetail(approvalId), { token });
      setApproval(data);
      if (TERMINAL_STATUSES.includes(data.status)) {
        setResult(current => current || { status: data.status, receipt: data.receipt });
      }
    } catch (err) {
      setError(err.message || 'Could not load the approval request.');
    } finally {
      setLoading(false);
    }
  }, [approvalId, token]);

  useEffect(() => {
    load();
  }, [load]);

  // Never leave a typed secret behind when the message unmounts.
  useEffect(() => () => clearSecrets(), [clearSecrets]);

  const summarise = useCallback(async () => {
    try {
      const data = await apiRequest(CONFIG.routes.approvalSummary, {
        method: 'POST',
        token,
        body: {
          approval_id: approvalId,
          ...(language && language !== 'auto' ? { language } : {}),
        },
      });
      setSummary(data.reply || '');
    } catch {
      // The deterministic receipt is already displayed; the AI summary is
      // a convenience only.
    }
  }, [approvalId, language, token]);

  const requestOtp = async () => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(CONFIG.routes.approvalOtp(approvalId), {
        method: 'POST',
        token,
      });
      await load();
    } catch (err) {
      setError(err.message || 'Could not send an OTP.');
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    const password = passwordRef.current?.value || '';
    const otp = otpRef.current?.value || '';

    // Clear the inputs before the request leaves the browser.
    clearSecrets();

    setBusy(true);
    setError('');
    try {
      const data = await apiRequest(CONFIG.routes.approvalApprove(approvalId), {
        method: 'POST',
        token,
        body: {
          confirm: true,
          ...(password ? { password } : {}),
          ...(otp ? { otp } : {}),
        },
      });
      setResult(data);
      setApproval(prev => (prev ? { ...prev, status: data.status, receipt: data.receipt } : prev));
      await summarise();
      onComplete?.(data);
    } catch (err) {
      setError(err.message || 'Approval failed.');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const deny = async () => {
    setBusy(true);
    setError('');
    try {
      const data = await apiRequest(CONFIG.routes.approvalDeny(approvalId), {
        method: 'POST',
        token,
        body: {},
      });
      setResult(data);
      setApproval(prev => (prev ? { ...prev, status: data.status } : prev));
      await summarise();
      onComplete?.(data);
    } catch (err) {
      setError(err.message || 'Could not cancel the approval.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="approval-box" role="status">
        <div className="approval-head">
          <Icon name="shield" />
          <strong>Secure approval</strong>
        </div>
        <p className="approval-note">Loading the approval request…</p>
      </div>
    );
  }

  if (!approval) {
    return (
      <div className="approval-box" role="alert">
        <div className="approval-head">
          <Icon name="shield" />
          <strong>Secure approval</strong>
        </div>
        <p className="approval-note">{error || 'Approval request unavailable.'}</p>
      </div>
    );
  }

  const terminal = TERMINAL_STATUSES.includes(approval.status);
  const status = result?.status || approval.status;
  const receipt = result?.receipt ?? approval.receipt;
  const references = referenceList(receipt);

  return (
    <section className="approval-box" aria-label="Operation approval">
      <div className="approval-head">
        <Icon name="shield" />
        <strong>Confirm: {approval.operation_label}</strong>
        <span className={`pill ${STATUS_TONES[status] || 'gray'}`}>
          {STATUS_LABELS[status] || status}
        </span>
      </div>

      <div className="approval-meta">
        <span className={`pill ${approval.risk_tier === 'HIGH' ? 'red' : approval.risk_tier === 'MEDIUM' ? 'amber' : 'gray'}`}>
          {RISK_LABELS[approval.risk_tier] || approval.risk_tier}
        </span>
        {approval.expires_at ? (
          <small className="muted">
            Expires {new Date(approval.expires_at).toLocaleTimeString()}
          </small>
        ) : null}
      </div>

      <dl className="approval-details">
        {(approval.details || []).map((row, idx) => (
          <div key={`${row.label}-${idx}`}>
            <dt>{row.label}</dt>
            <dd>{row.value ?? '—'}</dd>
          </div>
        ))}
      </dl>

      {(approval.warnings || []).length ? (
        <div className="notice" role="alert">
          <Icon name="info" />
          <div>
            {approval.warnings.map((warning, idx) => (
              <p key={idx}>{warning}</p>
            ))}
          </div>
        </div>
      ) : null}

      {!terminal ? (
        <>
          {approval.auth?.otp_required ? (
            <div className="approval-otp-row">
              <button type="button" className="button secondary" onClick={requestOtp} disabled={busy}>
                {approval.otp?.sent ? 'Resend OTP' : 'Send OTP'}
              </button>
              {approval.otp?.sent ? (
                <small className="muted">
                  OTP sent
                  {approval.otp?.expires_at
                    ? ` · expires ${new Date(approval.otp.expires_at).toLocaleTimeString()}`
                    : ''}
                </small>
              ) : null}
            </div>
          ) : null}

          {approval.otp?.delivery === 'console' ? (
            <p className="approval-note">
              Demo build: the OTP is printed in the Django server console.
            </p>
          ) : null}

          {approval.auth?.password_required ? (
            <label className="approval-field">
              <span>Login password</span>
              <input
                ref={passwordRef}
                type="password"
                name="approval-password"
                autoComplete="current-password"
                spellCheck={false}
                disabled={busy}
              />
            </label>
          ) : null}

          {approval.auth?.otp_required ? (
            <label className="approval-field">
              <span>One-time password</span>
              <input
                ref={otpRef}
                type="password"
                name="approval-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                disabled={busy}
              />
            </label>
          ) : null}

          <div className="approval-actions">
            <button type="button" className="button secondary" onClick={deny} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="button primary" onClick={approve} disabled={busy}>
              {busy ? 'Verifying…' : 'Confirm'}
            </button>
          </div>
        </>
      ) : null}

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      {terminal ? (
        <div className="approval-result">
          <strong>{STATUS_LABELS[status] || status}</strong>
          {receipt?.message ? <p>{receipt.message}</p> : null}
          {receipt?.error ? <p className="field-error">{String(receipt.error)}</p> : null}
          {receiptRows(receipt).map(([key, value]) => (
            <div className="approval-receipt-row" key={key}>
              <span>{key.replaceAll('_', ' ')}</span>
              <strong className="mono">{String(value)}</strong>
            </div>
          ))}
          {references.length ? (
            <small className="muted">Reference: {references.join(', ')}</small>
          ) : null}
          {summary ? <p className="approval-summary">{summary}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
