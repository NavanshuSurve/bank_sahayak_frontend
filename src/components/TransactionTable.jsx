import React from 'react';
import { EmptyState, Icon, StatusPill } from './Icon.jsx';
import { dateText, isCreditType, txnMeta } from '../utils/format.js';

export function TransactionTable({ records, compact = false, onSelect }) {
  if (!records.length) {
    return (
      <EmptyState
        symbol="search"
        title="No transactions found"
        message="Try adjusting your filters or clearing them."
      />
    );
  }

  return (
    <div className="table-wrap">
      <table className="transactions-table">
        <caption className="sr-only">Customer transactions</caption>
        <thead>
          <tr>
            <th scope="col">Transaction</th>
            <th scope="col">Date</th>
            {!compact && <th scope="col" className="transaction-type-col">Type</th>}
            <th scope="col" className="amount">Amount</th>
            <th scope="col" className="status-col">Status</th>
          </tr>
        </thead>
        <tbody>
          {records.map(tx => {
            const meta = txnMeta(tx.transaction_type);
            const credit = isCreditType(tx.transaction_type);
            return (
              <tr key={tx.reference_number}>
                <td>
                  <button
                    type="button"
                    className="row-button"
                    onClick={() => onSelect(tx.reference_number)}
                  >
                    <span className="transaction-name">
                      <span className={`icon-tile ${meta.color}`}>
                        <Icon name={meta.icon} />
                      </span>
                      <span>
                        <strong>{tx.description || meta.label}</strong>
                        <small>{tx.reference_number}</small>
                      </span>
                    </span>
                  </button>
                </td>
                <td className="table-date">{dateText(tx.occurred_at)}</td>
                {!compact && <td className="transaction-type-col muted">{tx.transaction_type}</td>}
                <td className={`amount mono ${credit ? 'credit' : ''}`}>
                  {credit ? '+' : '−'}
                  {tx.amount}
                </td>
                <td className="status-col">
                  <StatusPill status={tx.transaction_status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
