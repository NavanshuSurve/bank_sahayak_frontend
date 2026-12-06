import React, { useState } from 'react';
import { Brand, Icon } from '../components/Icon.jsx';
import { apiRequest } from '../api/client.js';
import { CONFIG } from '../config.js';
import { newIdempotencyKey } from '../utils/format.js';

export function StaffDepositPage({ token, onLogout, onToast }) {
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [depositBusy, setDepositBusy] = useState(false);
  const [depositError, setDepositError] = useState('');
  const [lastDeposit, setLastDeposit] = useState(null);

  const [lookupRef, setLookupRef] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  const handleDeposit = async event => {
    event.preventDefault();
    setDepositError('');
    setDepositBusy(true);
    try {
      const res = await apiRequest(CONFIG.routes.accountDeposit(accountNumber.trim()), {
        method: 'POST',
        token,
        idempotencyKey: newIdempotencyKey(),
        body: {
          amount: amount.trim(),
          ...(description.trim() ? { description: description.trim() } : {}),
        },
      });
      setLastDeposit(res);
      setAmount('');
      setDescription('');
      onToast(`${res.message} Account ${res.account_number} balance: ${res.balance}`);
    } catch (err) {
      setDepositError(err.message || 'Deposit failed.');
    } finally {
      setDepositBusy(false);
    }
  };

  const handleLookup = async event => {
    event.preventDefault();
    if (!lookupRef.trim()) return;
    setLookupError('');
    try {
      const res = await apiRequest(CONFIG.routes.transactionDetail(lookupRef.trim()), { token });
      setLookupResult(res);
    } catch (err) {
      setLookupResult(null);
      setLookupError(err.message || 'Lookup failed.');
    }
  };

  return (
    <div style={{ minHeight: '100dvh', padding: '32px 20px', maxWidth: 980, margin: '0 auto' }}>
      <header className="between" style={{ marginBottom: 28 }}>
        <Brand />
        <div className="flex">
          <span className="pill green">
            <i className="dot" />
            Staff Deposit Console
          </span>
          <button type="button" className="button secondary" onClick={onLogout}>
            <Icon name="logout" />
            Sign out
          </button>
        </div>
      </header>

      <div className="notice neutral" style={{ marginBottom: 22 }}>
        <Icon name="shield" />
        <span>
          Signed in as a staff user without a linked customer profile. You can execute{' '}
          <code>POST /api/accounts/{'{account_number}'}/deposit/</code> (staff-only) and inspect any
          transaction by reference number.
        </span>
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Admin cash deposit</h2>
          </div>
          <div className="panel-body">
            <form className="form-stack" onSubmit={handleDeposit}>
              <div className="field">
                <label htmlFor="staff-acct">Target account number</label>
                <input
                  id="staff-acct"
                  placeholder="SB100001"
                  maxLength={24}
                  value={accountNumber}
                  onChange={e => setAccountNumber(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staff-amt">Amount</label>
                <input
                  id="staff-amt"
                  inputMode="decimal"
                  placeholder="100.00"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staff-desc">Description (optional)</label>
                <input
                  id="staff-desc"
                  placeholder="Cash deposit"
                  maxLength={250}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>
              {depositError ? (
                <p className="field-error" role="alert">
                  {depositError}
                </p>
              ) : null}
              <button type="submit" className="button primary full" disabled={depositBusy}>
                {depositBusy ? 'Processing deposit…' : 'Submit deposit'}
                <Icon name="arrow" />
              </button>
            </form>

            {lastDeposit ? (
              <div className="notice teal" style={{ marginTop: 18 }}>
                <Icon name="check" />
                <div>
                  <strong>{lastDeposit.message}</strong>
                  <div className="small">
                    Account: {lastDeposit.account_number} · Balance: {lastDeposit.balance} · Ref:{' '}
                    {lastDeposit.transactions?.[0]?.reference_number}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Inspect transaction</h2>
          </div>
          <div className="panel-body">
            <form className="form-stack" onSubmit={handleLookup}>
              <div className="field">
                <label htmlFor="staff-ref">Reference number</label>
                <input
                  id="staff-ref"
                  placeholder="DEP-..."
                  value={lookupRef}
                  onChange={e => setLookupRef(e.target.value)}
                  required
                />
              </div>
              {lookupError ? (
                <p className="field-error" role="alert">
                  {lookupError}
                </p>
              ) : null}
              <button type="submit" className="button secondary full">
                Lookup transaction
              </button>
            </form>

            {lookupResult ? (
              <dl className="detail-list" style={{ marginTop: 20 }}>
                <div>
                  <dt>Reference</dt>
                  <dd className="mono">{lookupResult.reference_number}</dd>
                </div>
                <div>
                  <dt>Account</dt>
                  <dd className="mono">{lookupResult.account_number}</dd>
                </div>
                <div>
                  <dt>Customer</dt>
                  <dd>{lookupResult.customer_name}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>{lookupResult.transaction_type}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd className="mono">{lookupResult.amount}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{lookupResult.transaction_status}</dd>
                </div>
              </dl>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
