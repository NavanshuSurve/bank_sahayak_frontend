import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { TransactionTable } from '../components/TransactionTable.jsx';
import { TXN_STATUSES, TXN_TYPES } from '../config.js';
import { t } from '../utils/format.js';

export function TransactionsPage({
  accounts,
  transactions,
  filters,
  filterError,
  language,
  customerCode,
  onFilterChange,
  onApplyFilters,
  onClearFilters,
  onSelectTransaction,
  onToast,
}) {
  const searchQuery = filters.search.trim().toLowerCase();
  const visibleRows = filterError
    ? []
    : !searchQuery
    ? transactions.results
    : transactions.results.filter(tx =>
        `${tx.description || ''} ${tx.reference_number || ''} ${tx.transaction_type || ''}`
          .toLowerCase()
          .includes(searchQuery)
      );

  const exportCSV = () => {
    if (filterError) {
      onToast(filterError);
      return;
    }
    if (!visibleRows.length) {
      onToast('There are no transactions to export.');
      return;
    }
    const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      ['Reference', 'Occurred At', 'Type', 'Amount', 'Status', 'Description'],
      ...visibleRows.map(tx => [
        tx.reference_number,
        tx.occurred_at,
        tx.transaction_type,
        tx.amount,
        tx.transaction_status,
        tx.description || '',
      ]),
    ]
      .map(row => row.map(cell).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Bank_Sahayak_${customerCode || 'Transactions'}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('Transactions exported to CSV.');
  };

  return (
    <>
      <div className="between section-head">
        <h2>Transaction history</h2>
        <button type="button" className="button secondary" onClick={exportCSV}>
          <Icon name="download" />
          Export CSV
        </button>
      </div>

      <div className="search-box section-head">
        <Icon name="search" />
        <input
          type="search"
          value={filters.search}
          onChange={e => onFilterChange('search', e.target.value)}
          placeholder="Search loaded descriptions or reference numbers…"
          aria-label="Search transactions"
        />
      </div>

      <section className="panel filters-panel" aria-label="Transaction filters">
        <div className="filter-grid">
          <div className="field">
            <label htmlFor="filter-account">Account</label>
            <select
              id="filter-account"
              value={filters.account_number}
              onChange={e => onFilterChange('account_number', e.target.value)}
            >
              <option value="">All accounts</option>
              {accounts.map(a => (
                <option key={a.account_number} value={a.account_number}>
                  {a.account_type} · {a.account_number} ({a.currency})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-type">Transaction type</label>
            <select
              id="filter-type"
              value={filters.transaction_type}
              onChange={e => onFilterChange('transaction_type', e.target.value)}
            >
              <option value="">All types</option>
              {TXN_TYPES.map(v => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              value={filters.transaction_status}
              onChange={e => onFilterChange('transaction_status', e.target.value)}
            >
              <option value="">All statuses</option>
              {TXN_STATUSES.map(v => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-from">Date from</label>
            <input
              id="filter-from"
              type="date"
              value={filters.date_from}
              onChange={e => onFilterChange('date_from', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-to">Date to</label>
            <input
              id="filter-to"
              type="date"
              value={filters.date_to}
              onChange={e => onFilterChange('date_to', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-min">Amount range</label>
            <div className="flex">
              <input
                id="filter-min"
                inputMode="decimal"
                placeholder="Min"
                value={filters.min_amount}
                onChange={e => onFilterChange('min_amount', e.target.value)}
                aria-label="Minimum amount"
              />
              <input
                id="filter-max"
                inputMode="decimal"
                placeholder="Max"
                value={filters.max_amount}
                onChange={e => onFilterChange('max_amount', e.target.value)}
                aria-label="Maximum amount"
              />
            </div>
          </div>
        </div>

        {filterError ? (
          <div className="field-error filter-error" role="alert">
            {filterError}
          </div>
        ) : null}

        <div className="filters-summary">
          <span>
            Showing {visibleRows.length} of {transactions.count} matching records
          </span>
          <div className="flex">
            <button type="button" className="text-button" onClick={onApplyFilters}>
              Apply filters
            </button>
            <button type="button" className="text-button" onClick={onClearFilters}>
              {t(language, 'clear')}
            </button>
          </div>
        </div>
      </section>

      <section className="panel transactions-panel" aria-label="Filtered transactions">
        <div aria-live="polite">
          <TransactionTable records={visibleRows} onSelect={onSelectTransaction} />
        </div>
        <div className="table-footer">
          <span>Canonical decimal amounts · Server-filtered</span>
          <span>
            {transactions.count > transactions.results.length
              ? 'Refine filters above to narrow beyond first 20 rows'
              : 'All matching records loaded'}
          </span>
        </div>
      </section>
    </>
  );
}
