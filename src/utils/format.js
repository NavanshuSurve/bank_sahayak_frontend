import { COPY } from '../data/demo.js';

export function t(language, key) {
  const dict = COPY[language === 'hi' ? 'hi' : 'en'];
  return dict[key] || COPY.en[key] || key;
}

export function maskAccount(num) {
  const s = String(num || '');
  return s.length >= 4 ? `•••• ${s.slice(-4)}` : '••••';
}

export function money(value, currency = 'INR') {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${currency} ${value}`;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function dateText(value, options = {}) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    ...options,
  }).format(d);
}

export function initialsOf(name) {
  const parts = String(name || 'BS').trim().split(/\s+/).filter(Boolean);
  return (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || 'BS').toUpperCase();
}

export function isCreditType(txnType) {
  return txnType === 'DEPOSIT' || txnType === 'TRANSFER_IN';
}

export function txnMeta(txnType) {
  switch (String(txnType || '').toUpperCase()) {
    case 'DEPOSIT': return { label: 'Deposit', icon: 'briefcase', color: 'green' };
    case 'TRANSFER_IN': return { label: 'Transfer in', icon: 'transfer', color: 'green' };
    case 'TRANSFER_OUT': return { label: 'Transfer out', icon: 'transfer', color: 'blue' };
    case 'WITHDRAWAL': return { label: 'Withdrawal', icon: 'wallet', color: 'orange' };
    default: return { label: txnType || 'Transaction', icon: 'info', color: 'teal' };
  }
}

export function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `bs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
