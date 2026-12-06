import React, { useState } from 'react';
import { EmptyState, Icon, StatusPill } from '../components/Icon.jsx';
import { SERVICE_CATEGORIES, SERVICE_PRIORITIES } from '../config.js';

export function SupportPage({ serviceRequests, onSelectTicket, onCreateTicket, onPaginate }) {
  const [category, setCategory] = useState(SERVICE_CATEGORIES[0]);
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onCreateTicket({
        category,
        priority,
        description: description.trim(),
      });
      setDescription('');
    } catch (err) {
      setError(err.message || 'Could not create service ticket.');
    } finally {
      setBusy(false);
    }
  };

  const list = serviceRequests.results || [];

  return (
    <div className="content-grid">
      <section className="panel">
        <div className="panel-head">
          <h2>Submit a service request</h2>
          <p className="muted small" style={{ marginTop: 7 }}>
            Creates an <code>OPEN</code> ticket via <code>POST /api/service-requests/</code>.
          </p>
        </div>
        <div className="panel-body">
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field-row">
              <div className="field">
                <label htmlFor="support-category">Category</label>
                <select
                  id="support-category"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  {SERVICE_CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="support-priority">Priority</label>
                <select
                  id="support-priority"
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                >
                  {SERVICE_PRIORITIES.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="support-message">Description</label>
              <textarea
                id="support-message"
                required
                maxLength={2000}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe how we can help (never include passwords, PINs, or CVVs)…"
              />
            </div>
            {error ? (
              <p className="field-error" role="alert">
                {error}
              </p>
            ) : null}
            <button className="button primary" type="submit" disabled={busy}>
              {busy ? 'Creating…' : 'Create service ticket'}
              <Icon name="arrow" />
            </button>
          </form>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Your tickets ({serviceRequests.count})</h2>
        </div>
        {list.length ? (
          <div className="table-wrap">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map(r => (
                  <tr key={r.ticket_number}>
                    <td>
                      <button
                        type="button"
                        className="row-button"
                        onClick={() => onSelectTicket(r.ticket_number)}
                      >
                        <strong>
                          {r.ticket_number} · {r.category}
                        </strong>
                        <small className="muted">{(r.description || '').slice(0, 60)}</small>
                      </button>
                    </td>
                    <td>
                      <span className="pill gray">{r.priority}</span>
                    </td>
                    <td>
                      <StatusPill status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            symbol="support"
            title="No service tickets"
            message="You have not raised any service requests yet."
          />
        )}

        {serviceRequests.previous || serviceRequests.next ? (
          <div className="pagination-bar">
            <span>Page {serviceRequests.page}</span>
            <div className="flex">
              <button
                type="button"
                className="button secondary"
                disabled={!serviceRequests.previous}
                onClick={() => onPaginate(-1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={!serviceRequests.next}
                onClick={() => onPaginate(1)}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
