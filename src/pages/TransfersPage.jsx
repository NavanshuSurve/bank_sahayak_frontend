import React, { useEffect, useState } from 'react';
import { Icon, StatusPill } from '../components/Icon.jsx';
import { money, newIdempotencyKey, t } from '../utils/format.js';

export function TransfersPage({
  accounts,
  beneficiaries,
  beneficiarySearch,
  onBeneficiarySearchChange,
  onSelectBeneficiary,
  onReviewOperation,
  language,
}) {
  const activeAccounts = accounts.filter(a => String(a.account_status).toUpperCase() === 'ACTIVE');
  const hasActiveAccounts = activeAccounts.length > 0;

  const [moveMode, setMoveMode] = useState('transfer'); // 'transfer' | 'withdraw'
  const [source, setSource] = useState(activeAccounts[0]?.account_number || '');
  const [beneficiaryId, setBeneficiaryId] = useState('');
  const [manualDest, setManualDest] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (activeAccounts.length && !activeAccounts.some(a => a.account_number === source)) {
      setSource(activeAccounts[0].account_number);
    }
  }, [accounts, source, activeAccounts]);

  const handleSubmit = event => {
    event.preventDefault();
    const amt = amount.trim();
    if (!/^(?:[1-9]\d{0,11}|0)(?:\.\d{1,2})?$/.test(amt) || Number(amt) <= 0) {
      setFormError('Enter a positive amount with up to two decimal places.');
      return;
    }
    const srcAcc = activeAccounts.find(a => a.account_number === source);
    if (!srcAcc) {
      setFormError('Select a valid active source account.');
      return;
    }
    if (moveMode === 'transfer' && !beneficiaryId && !manualDest.trim()) {
      setFormError('Select a saved beneficiary or enter a destination account number.');
      return;
    }
    setFormError('');

    const benObj = beneficiaryId
      ? beneficiaries.results.find(b => b.beneficiary_id === beneficiaryId)
      : null;

    onReviewOperation({
      type: moveMode,
      sourceAccount: srcAcc,
      beneficiaryId,
      beneficiaryLabel: benObj ? `${benObj.display_name} (${benObj.account_number_masked})` : '',
      destination: manualDest.trim(),
      amount: amt,
      description: description.trim(),
      idempotencyKey: newIdempotencyKey(),
      onSuccessReset: () => {
        setAmount('');
        setDescription('');
      },
    });
  };

  return (
    <div className="content-grid">
      <section className="panel">
        <div className="panel-head between">
          <h2>{moveMode === 'transfer' ? 'Transfer funds' : 'Withdraw funds'}</h2>
          <div className="seg-tabs" role="tablist">
            <button
              type="button"
              className={`seg-tab ${moveMode === 'transfer' ? 'active' : ''}`}
              onClick={() => setMoveMode('transfer')}
            >
              Transfer
            </button>
            <button
              type="button"
              className={`seg-tab ${moveMode === 'withdraw' ? 'active' : ''}`}
              onClick={() => setMoveMode('withdraw')}
            >
              Withdraw
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div className="steps">
            <span className="step active">
              <b>1</b>Details
            </span>
            <i className="step-line" />
            <span className="step">
              <b>2</b>Review &amp; Idempotency
            </span>
            <i className="step-line" />
            <span className="step">
              <b>3</b>Confirm
            </span>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="move-source">From account</label>
              <select
                id="move-source"
                value={source}
                onChange={e => setSource(e.target.value)}
                disabled={!hasActiveAccounts}
                required
              >
                {hasActiveAccounts ? (
                  activeAccounts.map(a => (
                    <option key={a.account_number} value={a.account_number}>
                      {a.account_type} · {a.account_number} ({money(a.balance, a.currency)})
                    </option>
                  ))
                ) : (
                  <option value="">No active accounts available</option>
                )}
              </select>
            </div>

            {moveMode === 'transfer' ? (
              <>
                <div className="field">
                  <label htmlFor="transfer-beneficiary">Saved beneficiary (optional)</label>
                  <select
                    id="transfer-beneficiary"
                    value={beneficiaryId}
                    onChange={e => setBeneficiaryId(e.target.value)}
                  >
                    <option value="">— Enter destination account number manually —</option>
                    {beneficiaries.results.map(b => (
                      <option
                        key={b.beneficiary_id}
                        value={b.beneficiary_id}
                        disabled={!b.usable}
                      >
                        {b.display_name}
                        {b.nickname ? ` (${b.nickname})` : ''} · {b.account_number_masked} ·{' '}
                        {b.currency}
                        {b.usable ? '' : ` [${b.unusable_reason || 'UNUSABLE'}]`}
                      </option>
                    ))}
                  </select>
                  <small>
                    Picking a saved beneficiary resolves its destination account via{' '}
                    <code>/api/beneficiaries/{'{id}'}/resolve/</code> before transfer.
                  </small>
                </div>

                <div className="field" style={{ opacity: beneficiaryId ? 0.55 : 1 }}>
                  <label htmlFor="transfer-destination">Destination account number</label>
                  <input
                    id="transfer-destination"
                    value={manualDest}
                    onChange={e => setManualDest(e.target.value)}
                    placeholder="e.g. SB100003"
                    maxLength={24}
                    autoComplete="off"
                    disabled={Boolean(beneficiaryId)}
                  />
                  <small>
                    Required if no saved beneficiary is selected. Currencies must match and
                    destination must be ACTIVE.
                  </small>
                </div>
              </>
            ) : null}

            <div className="field">
              <label htmlFor="move-amount">Amount</label>
              <input
                id="move-amount"
                inputMode="decimal"
                placeholder="0.00"
                maxLength={16}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label htmlFor="move-description">
                Description <span className="muted">(optional)</span>
              </label>
              <input
                id="move-description"
                placeholder={
                  moveMode === 'transfer' ? 'What is this transfer for?' : 'Cash withdrawal note'
                }
                maxLength={250}
                value={description}
                onChange={e => setDescription(e.target.value)}
                autoComplete="off"
              />
            </div>

            {formError ? (
              <p className="field-error" role="alert">
                {formError}
              </p>
            ) : null}

            <div className="notice neutral">
              <Icon name="shield" />
              <span>
                Protected by a per-action <code>Idempotency-Key</code> and atomic PostgreSQL row
                locks.
              </span>
            </div>

            <button
              className="button primary full"
              type="submit"
              disabled={!hasActiveAccounts}
            >
              {t(language, 'review')}
              <Icon name="arrow" />
            </button>
          </form>
        </div>
      </section>

      <aside className="stack">
        <section className="panel">
          <div className="panel-head between">
            <h2>Saved beneficiaries</h2>
            <span className="pill gray">{beneficiaries.count}</span>
          </div>
          <div className="panel-body">
            <div className="search-box" style={{ marginBottom: 14 }}>
              <Icon name="search" />
              <input
                type="search"
                value={beneficiarySearch}
                onChange={e => onBeneficiarySearchChange(e.target.value)}
                placeholder="Filter by name or nickname…"
                aria-label="Search beneficiaries"
              />
            </div>
            {beneficiaries.results.length ? (
              beneficiaries.results.map(b => (
                <div className="beneficiary-item" key={b.beneficiary_id}>
                  <div>
                    <button
                      type="button"
                      className="row-button"
                      onClick={() => onSelectBeneficiary(b.beneficiary_id)}
                    >
                      <strong>{b.display_name}</strong>{' '}
                      {b.nickname ? <span className="muted small">({b.nickname})</span> : null}
                      <div className="small muted">
                        {b.account_number_masked} · {b.currency}
                      </div>
                    </button>
                  </div>
                  <div className="flex">
                    <StatusPill status={b.usable ? 'ACTIVE' : b.unusable_reason || b.status} />
                    {b.usable && moveMode === 'transfer' ? (
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setBeneficiaryId(b.beneficiary_id)}
                      >
                        Select
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <p className="small muted">No matching beneficiaries found.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Safety checks</h2>
          </div>
          <div className="panel-body">
            <ul className="safety-list">
              <li>
                <span className="icon-tile teal">
                  <Icon name="eye" />
                </span>
                <div>
                  <strong>Same-currency &amp; balance checks</strong>
                  <p>
                    Transfers fail cleanly on insufficient funds, inactive accounts, or currency
                    mismatch.
                  </p>
                </div>
              </li>
              <li>
                <span className="icon-tile green">
                  <Icon name="lock" />
                </span>
                <div>
                  <strong>Idempotent execution</strong>
                  <p>
                    Retries with the same key replay the original result; changed parameters return
                    409 Conflict.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </section>
      </aside>
    </div>
  );
}
