import React from 'react';
import { EmptyState, Icon, StatusPill } from '../components/Icon.jsx';
import { CARD_BLOCK_REASONS } from '../config.js';
import { dateText } from '../utils/format.js';

export function CardsPage({ cards, customerName, onSelectCard, onRequestBlock, onPaginate }) {
  const list = cards.results || [];
  return (
    <div className="stack">
      {list.length ? (
        <div className="cards-grid">
          {list.map(card => {
            const blocked = String(card.status).toUpperCase() === 'BLOCKED';
            return (
              <section className="panel" key={card.card_id}>
                <div className="panel-head between">
                  <button type="button" className="row-button" onClick={() => onSelectCard(card.card_id)}>
                    <h2>{card.card_label}</h2>
                  </button>
                  <StatusPill status={card.status} />
                </div>
                <div className="panel-body">
                  <div className={`visual-card ${blocked ? 'blocked' : ''}`}>
                    <div className="between">
                      <span className="brand-name">
                        Bank<span>Sahayak</span>
                      </span>
                      <Icon name="bank" />
                    </div>
                    <div className="chip" />
                    <div className="card-number mono">•••• •••• •••• {card.card_last_four}</div>
                    <div className="between">
                      <span className="card-holder">{(customerName || 'CUSTOMER').toUpperCase()}</span>
                      <span className="card-caption">{card.card_type}</span>
                    </div>
                  </div>
                  <div className="card-controls">
                    <dl className="detail-list">
                      <div>
                        <dt>Linked account</dt>
                        <dd>{card.account_number_masked}</dd>
                      </div>
                      <div>
                        <dt>Issued</dt>
                        <dd>{dateText(card.issued_at, { year: 'numeric' })}</dd>
                      </div>
                      {blocked ? (
                        <>
                          <div>
                            <dt>Blocked at</dt>
                            <dd>
                              {dateText(card.blocked_at, {
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </dd>
                          </div>
                          <div>
                            <dt>Block reason</dt>
                            <dd>{card.block_reason || '—'}</dd>
                          </div>
                        </>
                      ) : null}
                    </dl>
                    {blocked ? (
                      <p className="info-note">This card is permanently blocked in this prototype.</p>
                    ) : (
                      <button
                        type="button"
                        className="button danger full"
                        style={{ marginTop: 20 }}
                        onClick={() => onRequestBlock(card)}
                      >
                        <Icon name="shield" />
                        Block this card
                      </button>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="panel">
          <EmptyState
            symbol="card"
            title="No cards issued"
            message="There are no debit cards linked to your accounts."
          />
        </section>
      )}

      {cards.previous || cards.next ? (
        <div className="panel">
          <div className="pagination-bar">
            <span>
              Total cards: {cards.count} (page {cards.page})
            </span>
            <div className="flex">
              <button
                type="button"
                className="button secondary"
                disabled={!cards.previous}
                onClick={() => onPaginate(-1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={!cards.next}
                onClick={() => onPaginate(1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="notice neutral">
        <Icon name="lock" />
        <span>
          Only <code>card_last_four</code> and masked account numbers are returned by the backend.
          Card blocking is terminal and requires a reason from: {CARD_BLOCK_REASONS.join(', ')}.
        </span>
      </div>
    </div>
  );
}
