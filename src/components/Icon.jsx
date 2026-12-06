import React from 'react';

const ICON_PATHS = {
  bank: <path d="m3 9 9-6 9 6M4 21h16M6 11v7m6-7v7m6-7v7M3 9h18" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 8V5a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14v11H6a3 3 0 0 1-3-3V6" />
      <path d="M21 12h-5v5h5z" />
      <path d="M18 14.5h.01" />
    </>
  ),
  history: <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2" />,
  transfer: <path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4" />,
  card: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
      <path d="M3 9h18M6 15h4" />
    </>
  ),
  loan: <path d="m3 10 9-7 9 7M5 9v11h14V9M9 20v-7h6v7" />,
  support: <path d="M4 14v-3a8 8 0 0 1 16 0v3M4 11H3v6h4v-6zm16 0h1v6h-4v-6zM20 18a4 4 0 0 1-4 3h-3" />,
  settings: (
    <>
      <path d="m9.5 4 .6-2h3.8l.6 2 1.7 1 2-.5 1.9 3.3-1.4 1.6v2l1.4 1.6-1.9 3.3-2-.5-1.7 1-.6 2h-3.8l-.6-2-1.7-1-2 .5L4 13l1.4-1.6v-2L4 7.8l1.9-3.3 2 .5z" transform="translate(0 1)" />
      <circle cx="12" cy="11.5" r="3" />
    </>
  ),
  logout: <path d="M9 4H4v16h5M12 12h9m-4-4 4 4-4 4" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  down: <path d="m6 9 6 6 6-6" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeoff: <path d="m3 3 18 18M10 5c7-1 12 7 12 7a21 21 0 0 1-4 5M6 6a21 21 0 0 0-4 6s4 7 10 7a12 12 0 0 0 5-1M10 10a3 3 0 0 0 4 4" />,
  spark: <path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6zM21 2v4m-2-2h4" />,
  mic: (
    <>
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" />
    </>
  ),
  send: <path d="m3 3 19 9-19 9 4-9zM7 12h15" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
  shield: <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6" />,
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 11h18M7 15h2m6 0h2" />
    </>
  ),
  file: <path d="M14 2H5v20h14V7zM14 2v6h5M8 12h8m-8 4h6" />,
  download: <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V3h8v4M3 12a21 21 0 0 0 18 0M10 13h4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10h.01" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
  headphones: <path d="M4 16v-5a8 8 0 0 1 16 0v5M4 11h3v9H4zm13 0h3v9h-3z" />,
  refresh: <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-8.5-6M3 12a9 9 0 0 1 9-9 9 9 0 0 1 8.5 6M21 3v6h-6M3 21v-6h6" />,
};

export function Icon({ name, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {ICON_PATHS[name] || ICON_PATHS.info}
    </svg>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <Icon name="bank" />
      </div>
      <div>
        <div className="brand-name">
          Bank<span>Sahayak</span>
        </div>
        <div className="brand-sub">Banking, made human</div>
      </div>
    </div>
  );
}

export function StatusPill({ status }) {
  const s = String(status || '').toUpperCase();
  const cls = ['ACTIVE', 'SUCCESS', 'COMPLETED', 'APPROVED'].includes(s)
    ? 'green'
    : ['BLOCKED', 'INACTIVE', 'FAILED', 'REJECTED'].includes(s)
    ? 'red'
    : 'amber';
  const sym = cls === 'red' ? 'close' : cls === 'amber' ? 'clock' : 'check';
  return (
    <span className={`pill ${cls}`}>
      <Icon name={sym} />
      {status}
    </span>
  );
}

export function EmptyState({ symbol, title, message }) {
  return (
    <div className="empty">
      <div className="icon-tile">
        <Icon name={symbol} />
      </div>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}
