import React, { useState } from 'react';
import { EmptyState, Icon, StatusPill } from '../components/Icon.jsx';
import { LOAN_TYPES } from '../config.js';
import { dateText } from '../utils/format.js';

export function LoansPage({ loans, onSelectLoan, onCreateLoan, onPaginate }) {
  const [loanType, setLoanType] = useState(LOAN_TYPES[0]);
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('10.50');
  const [tenure, setTenure] = useState('24');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onCreateLoan({
        loan_type: loanType,
        principal_amount: principal.trim(),
        annual_interest_rate: rate.trim(),
        tenure_months: Number(tenure),
      });
      setPrincipal('');
    } catch (err) {
      setError(err.message || 'Could not submit loan request.');
    } finally {
      setBusy(false);
    }
  };

  const list = loans.results || [];

  return (
    <>
      <section className="panel feature-hero">
        <span className="icon-tile blue">
          <Icon name="loan" />
        </span>
        <div>
          <span className="pill green" style={{ marginBottom: 10 }}>
            Connected · PENDING workflow
          </span>
          <h2>Loan requests &amp; history</h2>
          <p>
            View your current loan records and submit new loan applications (created with status{' '}
            <code>PENDING</code>).
          </p>
        </div>
      </section>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Your loan records ({loans.count})</h2>
          </div>
          {list.length ? (
            <div className="table-wrap">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th className="amount">Principal</th>
                    <th className="amount">Outstanding</th>
                    <th>Rate / Tenure</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(l => (
                    <tr key={l.loan_id}>
                      <td>
                        <button
                          type="button"
                          className="row-button"
                          onClick={() => onSelectLoan(l.loan_id)}
                        >
                          <strong>{l.loan_type}</strong>
                          <small className="muted">
                            {dateText(l.created_at, { year: 'numeric' })}
                          </small>
                        </button>
                      </td>
                      <td className="amount mono">{l.principal_amount}</td>
                      <td className="amount mono">{l.outstanding_amount}</td>
                      <td className="muted small">
                        {l.annual_interest_rate}% · {l.tenure_months} mo
                      </td>
                      <td>
                        <StatusPill status={l.loan_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              symbol="loan"
              title="No loan requests"
              message="You have no existing loan records."
            />
          )}

          {loans.previous || loans.next ? (
            <div className="pagination-bar">
              <span>Page {loans.page}</span>
              <div className="flex">
                <button
                  type="button"
                  className="button secondary"
                  disabled={!loans.previous}
                  onClick={() => onPaginate(-1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="button secondary"
                  disabled={!loans.next}
                  onClick={() => onPaginate(1)}
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>New loan request</h2>
          </div>
          <div className="panel-body">
            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="loan-type">Loan type</label>
                <select id="loan-type" value={loanType} onChange={e => setLoanType(e.target.value)}>
                  {LOAN_TYPES.map(v => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="loan-amount">Principal amount</label>
                <input
                  id="loan-amount"
                  inputMode="decimal"
                  placeholder="50000.00"
                  value={principal}
                  onChange={e => setPrincipal(e.target.value)}
                  required
                  autoComplete="off"
                />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="loan-rate">Annual rate (%)</label>
                  <input
                    id="loan-rate"
                    inputMode="decimal"
                    value={rate}
                    onChange={e => setRate(e.target.value)}
                    required
                    autoComplete="off"
                  />
                </div>
                <div className="field">
                  <label htmlFor="loan-tenure">Tenure (months)</label>
                  <input
                    id="loan-tenure"
                    type="number"
                    min="1"
                    step="1"
                    value={tenure}
                    onChange={e => setTenure(e.target.value)}
                    required
                  />
                </div>
              </div>
              {error ? (
                <p className="field-error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="notice">
                <Icon name="info" />
                <span>
                  Prototype note: the backend accepts caller-supplied interest rates, creates status{' '}
                  <code>PENDING</code>, and does not perform automated approval.
                </span>
              </div>
              <button className="button primary full" type="submit" disabled={busy}>
                {busy ? 'Submitting…' : 'Submit loan request'}
                <Icon name="arrow" />
              </button>
            </form>
          </div>
        </section>
      </div>
    </>
  );
}
