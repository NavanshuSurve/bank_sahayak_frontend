import React, { useEffect, useRef, useState } from 'react';
import { Icon, StatusPill } from './Icon.jsx';
import { MessageText } from './MessageText.jsx';
import { ApprovalBox } from './ApprovalBox.jsx';
import { CONFIG } from '../config.js';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder.js';
import { apiRequestBlob } from '../api/client.js';
import { dateText, isCreditType, money, t } from '../utils/format.js';

function ToolResultCard({ toolResult, hideBalances, onNavigate, token, language, onApprovalComplete }) {
  const { tool, data = {} } = toolResult;
  if (data.error) {
    return (
      <div className="message-result">
        <div className="result-label">{tool}</div>
        <div className="result-body small muted">
          {data.error}
          {data.hint ? ` ${data.hint}` : ''}
        </div>
      </div>
    );
  }

  // ai/tools/write_operations.py -> { status: "pending_approval", approval_id, ... }
  if (data.status === 'pending_approval' && data.approval_id) {
    return (
      <ApprovalBox
        approvalId={data.approval_id}
        token={token}
        language={language}
        onComplete={onApprovalComplete}
      />
    );
  }

  // ai/tools/accounts.py -> { accounts: [{ account_number: "XXXX0001", account_type, balance }] }
  if (tool === 'get_accounts' && Array.isArray(data.accounts)) {
    return (
      <div className="message-result">
        <div className="result-label">Accounts ({data.accounts.length})</div>
        {data.accounts.length ? (
          data.accounts.map((a, idx) => (
            <div className="mini-transaction" key={`${a.account_number}-${idx}`}>
              <div>
                <strong>{a.account_type}</strong>
                <small>{a.account_number}</small>
              </div>
              <span className="mono">
                {hideBalances ? '••••' : a.currency ? money(a.balance, a.currency) : a.balance}
              </span>
            </div>
          ))
        ) : (
          <div className="result-body small muted">No accounts found.</div>
        )}
      </div>
    );
  }

  // ai/tools/transactions.py -> { transactions: [{ reference_number, transaction_type, amount, transaction_status, occurred_at }] }
  if (tool === 'get_transactions' && Array.isArray(data.transactions)) {
    return (
      <div className="message-result">
        <div className="result-label">Transactions ({data.transactions.length})</div>
        {data.transactions.length ? (
          data.transactions.slice(0, 5).map(tx => (
            <div className="mini-transaction" key={tx.reference_number}>
              <div>
                {tx.transaction_type}
                <small>
                  {dateText(tx.occurred_at)} · {tx.reference_number} · {tx.transaction_status}
                </small>
              </div>
              <span className="mono">
                {isCreditType(tx.transaction_type) ? '+' : '−'}
                {tx.amount}
              </span>
            </div>
          ))
        ) : (
          <div className="result-body small muted">No matching transactions.</div>
        )}
        <button type="button" className="text-button" onClick={() => onNavigate('transactions')}>
          View full history <Icon name="arrow" />
        </button>
      </div>
    );
  }

  // ai/tools/transactions.py -> { found: bool, transaction?: {...}, message?: string }
  if (tool === 'get_transaction_details') {
    if (!data.found || !data.transaction) {
      return (
        <div className="message-result">
          <div className="result-label">Transaction detail</div>
          <div className="result-body small muted">{data.message || 'Transaction not found.'}</div>
        </div>
      );
    }
    const tx = data.transaction;
    return (
      <div className="message-result">
        <div className="result-label">Transaction detail</div>
        <div className="mini-transaction">
          <div>
            <strong>{tx.reference_number}</strong>
            <small>
              {tx.transaction_type} · {dateText(tx.occurred_at)} · {tx.transaction_status}
            </small>
          </div>
          <span className="mono">
            {isCreditType(tx.transaction_type) ? '+' : '−'}
            {tx.amount}
          </span>
        </div>
      </div>
    );
  }

  // ai/tools/cards.py -> { cards: [{ card_last_four, card_label, card_type, status, block_reason, account_number }] }
  if (tool === 'get_cards' && Array.isArray(data.cards)) {
    return (
      <div className="message-result">
        <div className="result-label">Cards ({data.cards.length})</div>
        {data.cards.length ? (
          data.cards.map((c, idx) => (
            <div className="mini-transaction" key={`${c.card_last_four}-${idx}`}>
              <div>
                <strong>
                  {c.card_label} (•••• {c.card_last_four})
                </strong>
                <small>
                  {c.card_type} · {c.account_number}
                  {c.block_reason ? ` · ${c.block_reason}` : ''}
                </small>
              </div>
              <StatusPill status={c.status} />
            </div>
          ))
        ) : (
          <div className="result-body small muted">No cards on record.</div>
        )}
        <button type="button" className="text-button" onClick={() => onNavigate('cards')}>
          Manage cards <Icon name="arrow" />
        </button>
      </div>
    );
  }

  // ai/tools/beneficiaries.py -> { beneficiaries: [{ display_name, nickname, status, account_number, currency, usable }] }
  if (tool === 'get_beneficiaries' && Array.isArray(data.beneficiaries)) {
    return (
      <div className="message-result">
        <div className="result-label">Beneficiaries ({data.beneficiaries.length})</div>
        {data.beneficiaries.length ? (
          data.beneficiaries.map((b, idx) => (
            <div className="mini-transaction" key={`${b.display_name}-${idx}`}>
              <div>
                <strong>
                  {b.display_name}
                  {b.nickname ? ` (${b.nickname})` : ''}
                </strong>
                <small>
                  {b.account_number} · {b.currency}
                </small>
              </div>
              <StatusPill status={b.usable ? 'ACTIVE' : b.status} />
            </div>
          ))
        ) : (
          <div className="result-body small muted">No saved beneficiaries.</div>
        )}
        <button type="button" className="text-button" onClick={() => onNavigate('transfers')}>
          Open transfers <Icon name="arrow" />
        </button>
      </div>
    );
  }

  // ai/tools/loans.py -> { loans: [{ loan_type, principal_amount, annual_interest_rate, tenure_months, outstanding_amount, loan_status, created_at }] }
  if (tool === 'get_loans' && Array.isArray(data.loans)) {
    return (
      <div className="message-result">
        <div className="result-label">Loans ({data.loans.length})</div>
        {data.loans.length ? (
          data.loans.map((l, idx) => (
            <div className="mini-transaction" key={`${l.loan_type}-${idx}`}>
              <div>
                <strong>{l.loan_type}</strong>
                <small>
                  Principal: {l.principal_amount} · Outstanding: {l.outstanding_amount} ·{' '}
                  {l.annual_interest_rate}% ({l.tenure_months}m)
                </small>
              </div>
              <StatusPill status={l.loan_status} />
            </div>
          ))
        ) : (
          <div className="result-body small muted">No loans on record.</div>
        )}
        <button type="button" className="text-button" onClick={() => onNavigate('loans')}>
          Open loans <Icon name="arrow" />
        </button>
      </div>
    );
  }

  // ai/tools/service_requests.py -> { service_requests: [{ ticket_number, category, description, priority, status, created_at, updated_at }] }
  if (tool === 'get_service_requests' && Array.isArray(data.service_requests)) {
    return (
      <div className="message-result">
        <div className="result-label">Service requests ({data.service_requests.length})</div>
        {data.service_requests.length ? (
          data.service_requests.map(r => (
            <div className="mini-transaction" key={r.ticket_number}>
              <div>
                <strong>
                  {r.ticket_number} · {r.category}
                </strong>
                <small>
                  {r.priority} · {(r.description || '').slice(0, 60)}
                </small>
              </div>
              <StatusPill status={r.status} />
            </div>
          ))
        ) : (
          <div className="result-body small muted">No service requests on record.</div>
        )}
        <button type="button" className="text-button" onClick={() => onNavigate('support')}>
          Open support <Icon name="arrow" />
        </button>
      </div>
    );
  }

  return (
    <div className="message-result">
      <div className="result-label">{tool}</div>
      <div className="result-body">
        <pre style={{ margin: 0, fontSize: 10, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>
  );
}

export function AssistantPanel({
  open,
  onOpen,
  onClose,
  isDemo,
  language,
  token,
  hideBalances,
  messages,
  aiSending,
  voiceBusy,
  onSendMessage,
  onUploadVoice,
  onClearChat,
  onNavigate,
  onApprovalComplete,
}) {
  const [draft, setDraft] = useState('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [speakBusyIdx, setSpeakBusyIdx] = useState(null);
  const [speakError, setSpeakError] = useState('');
  const [speakErrorIdx, setSpeakErrorIdx] = useState(null);
  const speechAudioRef = useRef(null);
  const speechUrlRef = useRef(null);
  const contentRef = useRef(null);
  const inputRef = useRef(null);
  const { recorderState, audioData, start, stop, cancel, discard } = useVoiceRecorder(
    CONFIG.voice.maxPreviewSeconds
  );

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [messages]);

  // Stop any TTS playback when the panel unmounts.
  useEffect(
    () => () => {
      if (speechAudioRef.current) speechAudioRef.current.pause();
      if (speechUrlRef.current) URL.revokeObjectURL(speechUrlRef.current);
    },
    []
  );

  const handleSubmit = async event => {
    event.preventDefault();
    if (!draft.trim() || aiSending) return;
    const msg = draft.trim();
    setDraft('');
    await onSendMessage(msg);
    inputRef.current?.focus();
  };

  const handleVoice = async mode => {
    if (!audioData) return;
    const result = await onUploadVoice(mode, audioData.blob, audioData.mimeType);
    if (result !== false) {
      if (mode === 'transcribe' && typeof result === 'string') {
        setDraft(result);
        inputRef.current?.focus();
      }
      discard();
    }
  };

  const handleClose = () => {
    cancel();
    discard();
    onClose();
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (speechAudioRef.current) {
      speechAudioRef.current.pause();
      speechAudioRef.current = null;
    }
    if (speechUrlRef.current) {
      URL.revokeObjectURL(speechUrlRef.current);
      speechUrlRef.current = null;
    }
    setSpeakingIdx(null);
    setSpeakBusyIdx(null);
  };

  // Language to speak a reply in: the language it was generated in,
  // else the UI preference, else let the backend detect from the text
  // (returns null for Auto + Latin script).
  const speakLanguageFor = message => {
    if (message.lang && message.lang !== 'auto') return message.lang;
    if (/[\u0900-\u097F]/.test(message.text || '')) return 'hi';
    if (language && language !== 'auto') return language;
    return null;
  };

  // Backend has no neural voice for some languages (e.g. Punjabi,
  // Assamese): fall back to a matching browser voice if one exists.
  const speakWithBrowser = message => {
    if (!('speechSynthesis' in window)) return false;
    const lang = speakLanguageFor(message);
    const prefix = (lang || '').split('-')[0];
    const voice = window.speechSynthesis
      .getVoices()
      .find(v => v.lang?.toLowerCase().startsWith(prefix));
    if (!prefix || !voice) return false;
    const utterance = new SpeechSynthesisUtterance(message.text);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.onend = () => stopSpeaking();
    utterance.onerror = () => stopSpeaking();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return true;
  };

  const handleSpeak = async (message, idx) => {
    if (speakingIdx === idx || speakBusyIdx === idx) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    setSpeakError('');
    setSpeakErrorIdx(null);
    setSpeakBusyIdx(idx);
    try {
      const lang = speakLanguageFor(message);
      const blob = await apiRequestBlob(CONFIG.routes.speak, {
        method: 'POST',
        token,
        body: { text: message.text, ...(lang ? { language: lang } : {}) },
        timeoutMs: 60000,
      });
      const url = URL.createObjectURL(blob);
      speechUrlRef.current = url;
      const audio = new Audio(url);
      speechAudioRef.current = audio;
      audio.onended = () => stopSpeaking();
      audio.onerror = () => {
        setSpeakError('Could not play the speech audio.');
        setSpeakErrorIdx(idx);
        stopSpeaking();
      };
      setSpeakBusyIdx(null);
      setSpeakingIdx(idx);
      await audio.play();
    } catch (error) {
      if (error.code === 'TTS_LANGUAGE_UNSUPPORTED' && speakWithBrowser(message)) {
        setSpeakBusyIdx(null);
        setSpeakingIdx(idx);
        return;
      }
      setSpeakBusyIdx(null);
      setSpeakError(error.message || 'Speech is unavailable right now.');
      setSpeakErrorIdx(idx);
    }
  };

  const handleClear = () => {
    stopSpeaking();
    cancel();
    discard();
    onClearChat();
  };

  if (!open) {
    return (
      <button
        type="button"
        className="assistant-fab"
        onClick={onOpen}
        aria-label="Open Bank-Sahayak assistant"
      >
        <Icon name="spark" />
        {t(language, 'ask')}
      </button>
    );
  }

  const micDisabled =
    ['requesting', 'recording'].includes(recorderState.phase) || audioPlaying || voiceBusy;

  const suggestions = [
    ['wallet', language === 'hi' ? 'मेरे खाते का बैलेंस दिखाएँ' : 'What are my account balances?'],
    ['history', language === 'hi' ? 'मेरे हाल के लेनदेन दिखाएँ' : 'Show my recent transactions'],
    ['card', 'Show my debit cards'],
    ['user', 'Show my saved beneficiaries'],
    ['loan', 'What is the status of my loans?'],
    ['support', 'Show my service requests'],
  ];

  return (
    <>
      <button
        type="button"
        className="assistant-overlay-close"
        onClick={handleClose}
        aria-label="Close assistant overlay"
        tabIndex={-1}
      />
      <aside className="assistant" aria-label="Bank-Sahayak assistant">
        <header className="assistant-header">
          <div className="assistant-identity">
            <span className="assistant-mark">
              <Icon name="spark" />
            </span>
            <div>
              <strong>Bank-Sahayak</strong>
              <small>
                <i className="dot" style={{ color: isDemo ? '#b69962' : '#137d70' }} />
                {isDemo ? 'Demo mode' : 'Live · AI & Voice API'}
              </small>
            </div>
          </div>
          <div className="assistant-actions">
            <button
              type="button"
              className="icon-button"
              onClick={handleClear}
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <Icon name="trash" />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={handleClose}
              aria-label="Close assistant"
              title="Close assistant"
            >
              <Icon name="close" />
            </button>
          </div>
        </header>

        <div className="assistant-content" ref={contentRef}>
          {!messages.length ? (
            <>
              <div className="assistant-welcome">
                <div className="assistant-art">
                  <Icon name="spark" />
                </div>
                <div className="eyebrow">{t(language, 'assistantTitle')}</div>
                <h2>{t(language, 'assistantIntro')}</h2>
                <p>{t(language, 'assistantSub')}</p>
                <div className="language-pills">
                  <span>English</span>
                  <span>हिन्दी</span>
                  <span>Hinglish</span>
                </div>
              </div>
              <div className="suggestions-label">TRY ASKING</div>
              {suggestions.map(([symbol, text]) => (
                <button
                  type="button"
                  key={text}
                  className="suggestion"
                  onClick={() => onSendMessage(text)}
                >
                  <Icon name={symbol} />
                  <span>{text}</span>
                  <Icon name="arrow" />
                </button>
              ))}
            </>
          ) : (
            <div role="log" aria-label="Assistant conversation" aria-live="polite">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`conversation-message ${m.role === 'user' ? 'user' : ''}`}
                >
                  <div className="message-label">
                    {m.role === 'user' ? (
                      'You'
                    ) : (
                      <>
                        <Icon name="spark" />
                        Sahayak{m.meta ? ` · ${m.meta}` : ''}
                      </>
                    )}
                  </div>
                  <div className="message-bubble">
                    {m.role === 'user' ? m.text : <MessageText text={m.text} />}
                  </div>
                  {m.role !== 'user' && !isDemo ? (
                    <>
                      <button
                        type="button"
                        className="text-button speak-button"
                        onClick={() => handleSpeak(m, idx)}
                        disabled={speakBusyIdx !== null && speakBusyIdx !== idx}
                        aria-label={
                          speakingIdx === idx || speakBusyIdx === idx
                            ? 'Stop speech'
                            : 'Listen to reply'
                        }
                      >
                        <Icon
                          name={
                            speakingIdx === idx || speakBusyIdx === idx
                              ? 'stop'
                              : 'headphones'
                          }
                        />
                        {speakingIdx === idx
                          ? 'Stop'
                          : speakBusyIdx === idx
                            ? 'Speaking…'
                            : 'Listen'}
                      </button>
                      {speakErrorIdx === idx && speakError ? (
                        <div className="small muted" role="alert">
                          {speakError}
                        </div>
                      ) : null}
                    </>
                  ) : null}
                  {Array.isArray(m.toolResults) &&
                    m.toolResults.map((tr, trIdx) => (
                      <ToolResultCard
                        key={trIdx}
                        toolResult={tr}
                        hideBalances={hideBalances}
                        onNavigate={onNavigate}
                        token={token}
                        language={language}
                        onApprovalComplete={onApprovalComplete}
                      />
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="assistant-bottom">
          <div aria-live="polite">
            {recorderState.phase === 'requesting' ? (
              <div className="recording-box">
                <div className="small">Waiting for microphone permission…</div>
                <button type="button" className="text-button" onClick={cancel}>
                  {t(language, 'cancel')}
                </button>
              </div>
            ) : recorderState.phase === 'recording' ? (
              <div className="recording-box">
                <div className="recording-head">
                  <i className="dot" />
                  Recording{' '}
                  <span className="mono" style={{ marginLeft: 'auto' }}>
                    0:{String(recorderState.seconds).padStart(2, '0')} / 0:
                    {CONFIG.voice.maxPreviewSeconds}
                  </span>
                </div>
                <div className="recording-controls">
                  <button type="button" className="button danger" onClick={stop}>
                    <Icon name="stop" />
                    {t(language, 'stop')}
                  </button>
                  <button type="button" className="button secondary" onClick={cancel}>
                    {t(language, 'cancel')}
                  </button>
                </div>
              </div>
            ) : audioData ? (
              <div className="audio-preview">
                <div className="between">
                  <p>Recorded audio ({audioData.seconds}s)</p>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={discard}
                    aria-label="Discard recording"
                  >
                    <Icon name="close" />
                  </button>
                </div>
                <audio
                  controls
                  src={audioData.url}
                  aria-label="Play recorded audio"
                  onPlay={() => setAudioPlaying(true)}
                  onPause={() => setAudioPlaying(false)}
                  onEnded={() => setAudioPlaying(false)}
                />
                <div className="audio-actions">
                  <button
                    type="button"
                    className="button secondary"
                    disabled={voiceBusy || isDemo}
                    onClick={() => handleVoice('transcribe')}
                  >
                    Transcribe
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    disabled={voiceBusy || isDemo}
                    onClick={() => handleVoice('chat')}
                  >
                    Send voice chat
                  </button>
                </div>
                {isDemo ? (
                  <p style={{ marginTop: 6, marginBottom: 0 }}>
                    Voice upload requires a live backend session.
                  </p>
                ) : null}
              </div>
            ) : recorderState.phase === 'failed' ? (
              <p className="recorder-status" role="alert">
                {recorderState.message}
              </p>
            ) : null}
          </div>

          <div className="assistant-preview-note">
            <Icon name="info" />
            {isDemo ? 'Demo sample replies' : 'Text: /api/ai/chat/ · Voice: /api/voice/'}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="chat-input-wrap">
              <textarea
                ref={inputRef}
                rows={1}
                maxLength={2000}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={t(language, 'messagePlaceholder')}
                aria-label={t(language, 'messagePlaceholder')}
                disabled={aiSending}
              />
              <button
                type="button"
                className="icon-button"
                onClick={start}
                disabled={micDisabled}
                aria-label={t(language, 'record')}
                title="Record voice"
              >
                <Icon name="mic" />
              </button>
              <button
                type="submit"
                className="icon-button send-button"
                disabled={aiSending}
                aria-label={t(language, 'send')}
              >
                <Icon name="send" />
              </button>
            </div>
          </form>

          <div className="assistant-footnote">
            <Icon name="lock" />
            Writes need your approval · Private local voice STT
          </div>
        </div>
      </aside>
    </>
  );
}
