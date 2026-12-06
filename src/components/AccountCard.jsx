import React from 'react';
import { Icon, StatusPill } from './Icon.jsx';
import { maskAccount, money } from '../utils/format.js';

export function AccountCard({ account, hideBalances, language, onSelect, detailed = false }) {
  const isSavings = String(account.account_type).toUpperCase() === 'SAVINGS';
  const active = String(account.account_status).toUpperCase() === 'ACTIVE';

  return (
    <article className={`account-card ${isSavings ? 'dark' : ''}`}>
      <div className="account-top">
        <div>
          <div className="account-label">
            <Icon name={isSavings ? 'wallet' : 'briefcase'} />
            {account.account_type} account
          </div>
          <div className="account-number">{maskAccount(account.account_number)}</div>
        </div>
        <StatusPill status={active ? account.account_status : account.account_status} />
      </div>
      <div className="balance-label">{language === 'hi' ? 'उपलब्ध राशि' : 'Available balance'}</div>
      <div className="balance-value">
        {hideBalances ? '••••••' : money(account.balance, account.currency)}
      </div>
      <div className="account-footer">
        <span>
          {account.currency} <span aria-hidden="true">·</span> {account.account_number}
        </span>
        <button type="button" className="text-button" onClick={() => onSelect(account.account_number)}>
          View {detailed ? 'account' : 'details'} <Icon name="arrow" />
        </button>
      </div>
    </article>
  );
}
