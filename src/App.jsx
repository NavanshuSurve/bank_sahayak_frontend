import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, ServiceError } from './api/client.js';
import { CARD_BLOCK_REASONS, CONFIG, LANGUAGE_OPTIONS } from './config.js';
import {
  DEMO_ACCOUNTS,
  DEMO_BENEFICIARIES,
  DEMO_CARDS,
  DEMO_CUSTOMER,
  DEMO_LOANS,
  DEMO_SERVICE_REQUESTS,
  DEMO_TRANSACTIONS,
} from './data/demo.js';
import { AccountCard } from './components/AccountCard.jsx';
import { AssistantPanel } from './components/AssistantPanel.jsx';
import { Brand, EmptyState, Icon, StatusPill } from './components/Icon.jsx';
import { LoginPage } from './components/LoginPage.jsx';
import { Modal } from './components/Modal.jsx';
import { TransactionTable } from './components/TransactionTable.jsx';
import { CardsPage } from './pages/CardsPage.jsx';
import { LoansPage } from './pages/LoansPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { StaffDepositPage } from './pages/StaffDepositPage.jsx';
import { SupportPage } from './pages/SupportPage.jsx';
import { TransactionsPage } from './pages/TransactionsPage.jsx';
import { TransfersPage } from './pages/TransfersPage.jsx';
import {
  dateText,
  initialsOf,
  isCreditType,
  money,
  newIdempotencyKey,
  t,
} from './utils/format.js';

const PAGES = ['overview', 'accounts', 'transactions', 'transfers', 'cards', 'loans', 'support', 'settings'];
const NAV_ICONS = ['grid', 'wallet', 'history', 'transfer', 'card', 'loan', 'support', 'settings'];

const blankFilters = () => ({
  search: '',
  account_number: '',
  transaction_type: '',
  transaction_status: '',
  date_from: '',
  date_to: '',
  min_amount: '',
  max_amount: '',
});

function readStorage(storage, key, fallback) {
  try {
    return storage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function getFilterError(f) {
  if (f.date_from && f.date_to && f.date_from > f.date_to) return 'date_from must not exceed date_to.';
  if ((f.min_amount && !/^\d+(\.\d{1,2})?$/.test(f.min_amount)) || (f.max_amount && !/^\d+(\.\d{1,2})?$/.test(f.max_amount))) {
    return 'Use positive amounts with up to two decimal places.';
  }
  if (f.min_amount && f.max_amount && Number(f.min_amount) > Number(f.max_amount)) {
    return 'min_amount must not exceed max_amount.';
  }
  return '';
}

export default function App() {
  const initialHash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
  const initialToken = readStorage(sessionStorage, 'bank-sahayak-token', '');
  const initialMode = initialToken ? 'live' : readStorage(sessionStorage, 'bank-sahayak-mode', 'live') === 'demo' ? 'demo' : 'live';
  const initialLang = (() => {
    const val = readStorage(localStorage, 'bank-sahayak-language', 'auto');
    return LANGUAGE_OPTIONS.some(option => option.value === val) ? val : 'auto';
  })();

  const [page, setPage] = useState(PAGES.includes(initialHash) ? initialHash : 'overview');
  const [language, setLanguage] = useState(initialLang);
  const [mode, setMode] = useState(initialMode); // 'live' | 'demo' | 'staff'
  const [token, setToken] = useState(initialToken);
  const [authenticated, setAuthenticated] = useState(Boolean(initialToken) || initialMode === 'demo');

  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    healthy: false,
    ready: false,
    detail: 'Checking backend…',
  });

  const [customer, setCustomer] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState({ count: 0, results: [] });
  const [cards, setCards] = useState({ count: 0, results: [], next: null, previous: null, page: 1 });
  const [beneficiaries, setBeneficiaries] = useState({ count: 0, results: [] });
  const [beneficiarySearch, setBeneficiarySearch] = useState('');
  const [loans, setLoans] = useState({ count: 0, results: [], next: null, previous: null, page: 1 });
  const [serviceRequests, setServiceRequests] = useState({ count: 0, results: [], next: null, previous: null, page: 1 });

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [assistantOpen, setAssistantOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth > 1100 : true));
  const [navOpen, setNavOpen] = useState(false);
  const [hideBalances, setHideBalances] = useState(false);

  const [filters, setFilters] = useState(blankFilters);
  const [messages, setMessages] = useState([]);
  const [aiSending, setAiSending] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);

  const [modalState, setModalState] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState('');
  const [cardBlockReason, setCardBlockReason] = useState(CARD_BLOCK_REASONS[0]);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const mainRef = useRef(null);

  const isDemo = mode === 'demo';
  const filterError = useMemo(() => getFilterError(filters), [filters]);

  const showToast = useCallback(msg => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 5500);
  }, []);

  const logout = useCallback((notice = '') => {
    setModalState(null);
    setToken('');
    setMode('live');
    setAuthenticated(false);
    setCustomer(null);
    setAccounts([]);
    setTransactions({ count: 0, results: [] });
    setCards({ count: 0, results: [], next: null, previous: null, page: 1 });
    setBeneficiaries({ count: 0, results: [] });
    setLoans({ count: 0, results: [], next: null, previous: null, page: 1 });
    setServiceRequests({ count: 0, results: [], next: null, previous: null, page: 1 });
    setMessages([]);
    setFilters(blankFilters());
    setLoginError(notice);
    try {
      sessionStorage.removeItem('bank-sahayak-token');
      sessionStorage.removeItem('bank-sahayak-mode');
    } catch {}
    window.history.replaceState(null, '', '#login');
  }, []);

  const handleAuthFailure = useCallback(
    error => {
      if (error instanceof ServiceError && ['AUTHENTICATION_REQUIRED', 'INVALID_TOKEN'].includes(error.code)) {
        logout('Your session expired or is invalid. Please sign in again.');
        return true;
      }
      return false;
    },
    [logout]
  );

  const buildTransactionUrl = useCallback((customerCode, activeFilters) => {
    const params = new URLSearchParams();
    if (activeFilters.account_number) params.set('account_number', activeFilters.account_number);
    if (activeFilters.transaction_type) params.set('transaction_type', activeFilters.transaction_type);
    if (activeFilters.transaction_status) params.set('transaction_status', activeFilters.transaction_status);
    if (activeFilters.date_from) params.set('date_from', new Date(`${activeFilters.date_from}T00:00:00`).toISOString());
    if (activeFilters.date_to) params.set('date_to', new Date(`${activeFilters.date_to}T23:59:59.999`).toISOString());
    if (activeFilters.min_amount) params.set('min_amount', activeFilters.min_amount);
    if (activeFilters.max_amount) params.set('max_amount', activeFilters.max_amount);
    const qs = params.toString();
    return qs ? `${CONFIG.routes.transactions(customerCode)}?${qs}` : CONFIG.routes.transactions(customerCode);
  }, []);

  const buildBeneficiaryUrl = useCallback(searchStr => {
    const q = searchStr.trim();
    return q ? `${CONFIG.routes.beneficiaries}?search=${encodeURIComponent(q)}` : CONFIG.routes.beneficiaries;
  }, []);

  const loadDemoData = useCallback(() => {
    setCustomer({ ...DEMO_CUSTOMER });
    setAccounts([...DEMO_ACCOUNTS]);
    setTransactions({ count: DEMO_TRANSACTIONS.length, results: [...DEMO_TRANSACTIONS] });
    setCards({ count: DEMO_CARDS.length, results: [...DEMO_CARDS], next: null, previous: null, page: 1 });
    setBeneficiaries({ count: DEMO_BENEFICIARIES.length, results: [...DEMO_BENEFICIARIES] });
    setLoans({ count: DEMO_LOANS.length, results: [...DEMO_LOANS], next: null, previous: null, page: 1 });
    setServiceRequests({ count: DEMO_SERVICE_REQUESTS.length, results: [...DEMO_SERVICE_REQUESTS], next: null, previous: null, page: 1 });
    setLoadError('');
    setLoading(false);
  }, []);

  const loadLiveData = useCallback(
    async ({ cardsPage = 1, loansPage = 1, requestsPage = 1, activeToken = token, activeFilters = filters, activeBenSearch = beneficiarySearch } = {}) => {
      if (!activeToken) return;
      setLoading(true);
      setLoadError('');
      try {
        const me = await apiRequest(CONFIG.routes.me, { token: activeToken });
        setCustomer(me);
        const code = me.customer_code;
        const [accRes, txnRes, cardRes, benRes, loanRes, reqRes] = await Promise.all([
          apiRequest(CONFIG.routes.accounts, { token: activeToken }),
          apiRequest(buildTransactionUrl(code, activeFilters), { token: activeToken }),
          apiRequest(`${CONFIG.routes.cards}?page=${cardsPage}&page_size=20`, { token: activeToken }),
          apiRequest(buildBeneficiaryUrl(activeBenSearch), { token: activeToken }),
          apiRequest(`${CONFIG.routes.loans(code)}?page=${loansPage}&page_size=20`, { token: activeToken }),
          apiRequest(`${CONFIG.routes.serviceRequests(code)}?page=${requestsPage}&page_size=20`, { token: activeToken }),
        ]);
        setAccounts(Array.isArray(accRes) ? accRes : []);
        setTransactions(txnRes || { count: 0, results: [] });
        setCards({ ...(cardRes || { count: 0, results: [] }), page: cardsPage });
        setBeneficiaries(benRes || { count: 0, results: [] });
        setLoans({ ...(loanRes || { count: 0, results: [] }), page: loansPage });
        setServiceRequests({ ...(reqRes || { count: 0, results: [] }), page: requestsPage });
      } catch (error) {
        if (error instanceof ServiceError && error.code === 'PERMISSION_DENIED') {
          setMode('staff');
          setLoadError('');
          return;
        }
        if (handleAuthFailure(error)) return;
        setLoadError(error.message || 'Could not load banking data.');
      } finally {
        setLoading(false);
      }
    },
    [beneficiarySearch, buildBeneficiaryUrl, buildTransactionUrl, filters, handleAuthFailure, token]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const h = await apiRequest(CONFIG.routes.health, { auth: false });
        let r = null;
        try {
          r = await apiRequest(CONFIG.routes.ready, { auth: false });
        } catch (err) {
          r = { status: 'not_ready', detail: err.message };
        }
        if (!active) return;
        setBackendStatus({
          checked: true,
          healthy: h?.status === 'ok',
          ready: r?.status === 'ready',
          detail: r?.status === 'ready' ? 'Django API & PostgreSQL ready' : 'Django API reachable; database not ready',
        });
      } catch {
        if (!active) return;
        setBackendStatus({
          checked: true,
          healthy: false,
          ready: false,
          detail: 'Backend unreachable (start Django on 127.0.0.1:8000 or use offline demo)',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
    document.title = `Bank-Sahayak · ${authenticated ? t(language, page) : t(language, 'login')}`;
  }, [authenticated, language, page]);

  useEffect(() => {
    if (!authenticated) return;
    if (isDemo) loadDemoData();
    else loadLiveData();
    // Initial session bootstrap only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, mode]);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.slice(1);
      if (PAGES.includes(next) && authenticated) setPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [authenticated]);

  const handleLanguageChange = nextLang => {
    setLanguage(nextLang);
    try {
      localStorage.setItem('bank-sahayak-language', nextLang);
    } catch {}
    showToast(
      nextLang === 'hi'
        ? 'मुख्य नियंत्रण अब हिन्दी में हैं।'
        : nextLang === 'hinglish'
        ? 'Hinglish selected.'
        : 'English selected.'
    );
  };

  const navigate = target => {
    if (!PAGES.includes(target)) return;
    setModalState(null);
    setPage(target);
    setNavOpen(false);
    if (window.innerWidth <= 1100) setAssistantOpen(false);
    window.history.replaceState(null, '', `#${target}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
    mainRef.current?.focus({ preventScroll: true });
  };

  const handleLogin = async (username, password) => {
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await apiRequest(CONFIG.routes.login, {
        method: 'POST',
        auth: false,
        body: { username, password },
      });
      setToken(res.token);
      setMode('live');
      setAuthenticated(true);
      setPage('overview');
      try {
        sessionStorage.setItem('bank-sahayak-token', res.token);
        sessionStorage.setItem('bank-sahayak-mode', 'live');
      } catch {}
      window.history.replaceState(null, '', '#overview');
    } catch (error) {
      setLoginError(error.message || 'Sign-in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegister = async (username, password, customerCode) => {
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await apiRequest(CONFIG.routes.register, {
        method: 'POST',
        auth: false,
        body: { username, password, customer_code: customerCode },
      });
      setToken(res.token);
      setMode('live');
      setAuthenticated(true);
      setPage('overview');
      try {
        sessionStorage.setItem('bank-sahayak-token', res.token);
        sessionStorage.setItem('bank-sahayak-mode', 'live');
      } catch {}
      window.history.replaceState(null, '', '#overview');
      showToast(res.message || 'Account registered.');
    } catch (error) {
      setLoginError(error.message || 'Registration failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleEnterDemo = () => {
    setMode('demo');
    setToken('');
    setAuthenticated(true);
    setPage('overview');
    try {
      sessionStorage.setItem('bank-sahayak-mode', 'demo');
      sessionStorage.removeItem('bank-sahayak-token');
    } catch {}
    window.history.replaceState(null, '', '#overview');
  };

  const refreshTransactions = useCallback(
    async (nextFilters = filters) => {
      if (isDemo || !customer || getFilterError(nextFilters)) return;
      try {
        const res = await apiRequest(buildTransactionUrl(customer.customer_code, nextFilters), { token });
        setTransactions(res || { count: 0, results: [] });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
      }
    },
    [buildTransactionUrl, customer, filters, handleAuthFailure, isDemo, showToast, token]
  );

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    if (key !== 'search' && !isDemo && !getFilterError(next)) {
      refreshTransactions(next);
    }
  };

  const handleClearFilters = () => {
    const clean = blankFilters();
    setFilters(clean);
    if (!isDemo) refreshTransactions(clean);
  };

  const handleBeneficiarySearchChange = async val => {
    setBeneficiarySearch(val);
    if (isDemo) return;
    try {
      const res = await apiRequest(buildBeneficiaryUrl(val), { token });
      setBeneficiaries(res || { count: 0, results: [] });
    } catch (error) {
      handleAuthFailure(error);
    }
  };

  const openAccountDetail = async accountNumber => {
    let acc = accounts.find(a => a.account_number === accountNumber);
    if (!acc) return;
    if (!isDemo) {
      try {
        const [detail, bal] = await Promise.all([
          apiRequest(CONFIG.routes.accountDetail(accountNumber), { token }),
          apiRequest(CONFIG.routes.accountBalance(accountNumber), { token }),
        ]);
        acc = { ...detail, balance: bal.balance };
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
      }
    }
    setModalError('');
    setModalState({ kind: 'account', account: acc });
  };

  const openTransactionDetail = async referenceNumber => {
    let tx = transactions.results.find(tRow => tRow.reference_number === referenceNumber);
    if (!isDemo) {
      try {
        tx = await apiRequest(CONFIG.routes.transactionDetail(referenceNumber), { token });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
        if (!tx) return;
      }
    }
    if (!tx) return;
    setModalError('');
    setModalState({ kind: 'transaction', tx });
  };

  const openCardDetail = async cardId => {
    let card = cards.results.find(c => c.card_id === cardId);
    if (!isDemo) {
      try {
        card = await apiRequest(CONFIG.routes.cardDetail(cardId), { token });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
        if (!card) return;
      }
    }
    if (!card) return;
    setModalState({ kind: 'card_detail', card });
  };

  const openBeneficiaryDetail = async beneficiaryId => {
    let ben = beneficiaries.results.find(b => b.beneficiary_id === beneficiaryId);
    if (!isDemo) {
      try {
        ben = await apiRequest(CONFIG.routes.beneficiaryDetail(beneficiaryId), { token });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
        if (!ben) return;
      }
    }
    if (!ben) return;
    setModalState({ kind: 'beneficiary_detail', ben });
  };

  const openLoanDetail = async loanId => {
    let loan = loans.results.find(l => l.loan_id === loanId);
    if (!isDemo) {
      try {
        loan = await apiRequest(CONFIG.routes.loanDetail(loanId), { token });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
        if (!loan) return;
      }
    }
    if (!loan) return;
    setModalState({ kind: 'loan', loan });
  };

  const openTicketDetail = async ticketNumber => {
    let ticket = serviceRequests.results.find(r => r.ticket_number === ticketNumber);
    if (!isDemo) {
      try {
        ticket = await apiRequest(CONFIG.routes.serviceRequestDetail(ticketNumber), { token });
      } catch (error) {
        if (handleAuthFailure(error)) return;
        showToast(error.message);
        if (!ticket) return;
      }
    }
    if (!ticket) return;
    setModalState({ kind: 'ticket', ticket });
  };

  const executeMoveMoney = async () => {
    if (!modalState || modalState.kind !== 'move') return;
    const draft = modalState.draft;
    if (isDemo) {
      showToast('Demo preview only. Sign in with a real customer account to move funds.');
      setModalState(null);
      return;
    }
    setModalBusy(true);
    setModalError('');
    try {
      let destinationNumber = draft.destination;
      if (draft.type === 'transfer' && draft.beneficiaryId) {
        const resolved = await apiRequest(CONFIG.routes.beneficiaryResolve(draft.beneficiaryId), { token });
        if (!resolved?.usable || !resolved?.destination_account_number) {
          throw new ServiceError(
            `Beneficiary cannot be used (${resolved?.reason || 'UNUSABLE'}).`,
            'BENEFICIARY_UNUSABLE',
            400
          );
        }
        destinationNumber = resolved.destination_account_number;
      }

      const endpoint =
        draft.type === 'transfer'
          ? CONFIG.routes.accountTransfer(draft.sourceAccount.account_number)
          : CONFIG.routes.accountWithdraw(draft.sourceAccount.account_number);

      const body =
        draft.type === 'transfer'
          ? {
              destination_account_number: destinationNumber,
              amount: draft.amount,
              ...(draft.description ? { description: draft.description } : {}),
            }
          : {
              amount: draft.amount,
              ...(draft.description ? { description: draft.description } : {}),
            };

      const result = await apiRequest(endpoint, {
        method: 'POST',
        token,
        idempotencyKey: draft.idempotencyKey,
        body,
      });

      draft.onSuccessReset?.();
      setModalState(null);
      await loadLiveData({ cardsPage: cards.page, loansPage: loans.page, requestsPage: serviceRequests.page });
      const refs = (result.transactions || []).map(x => x.reference_number).join(', ');
      showToast(`${result.message} New balance: ${result.balance}${refs ? ` · Ref: ${refs}` : ''}`);
    } catch (error) {
      if (handleAuthFailure(error)) return;
      setModalError(error.message);
    } finally {
      setModalBusy(false);
    }
  };

  const executeCardBlock = async () => {
    if (!modalState || modalState.kind !== 'card_block') return;
    if (isDemo) {
      showToast('Demo mode only.');
      setModalState(null);
      return;
    }
    setModalBusy(true);
    setModalError('');
    try {
      const updated = await apiRequest(CONFIG.routes.cardBlock(modalState.card.card_id), {
        method: 'POST',
        token,
        idempotencyKey: modalState.idempotencyKey,
        body: { reason: cardBlockReason },
      });
      setCards(prev => ({
        ...prev,
        results: prev.results.map(c => (c.card_id === updated.card_id ? updated : c)),
      }));
      setModalState(null);
      showToast(`Card •••• ${updated.card_last_four} blocked (${updated.block_reason}).`);
    } catch (error) {
      if (handleAuthFailure(error)) return;
      setModalError(error.message);
    } finally {
      setModalBusy(false);
    }
  };

  const handleCreateLoan = async payload => {
    if (isDemo) {
      showToast('Demo mode only. Sign in to create a real PENDING loan request.');
      return;
    }
    const created = await apiRequest(CONFIG.routes.loanCreate, {
      method: 'POST',
      token,
      idempotencyKey: newIdempotencyKey(),
      body: payload,
    });
    await loadLiveData({ cardsPage: cards.page, loansPage: 1, requestsPage: serviceRequests.page });
    showToast(`Loan request created (${created.loan_status}) · ${created.loan_type} ${created.principal_amount}`);
  };

  const handleCreateTicket = async payload => {
    if (isDemo) {
      showToast('Demo mode only. Sign in to submit a real service request.');
      return;
    }
    const created = await apiRequest(CONFIG.routes.serviceRequestCreate, {
      method: 'POST',
      token,
      idempotencyKey: newIdempotencyKey(),
      body: payload,
    });
    await loadLiveData({ cardsPage: cards.page, loansPage: loans.page, requestsPage: 1 });
    showToast(`Service ticket ${created.ticket_number} created (${created.status}).`);
  };

  const handleSendMessage = async messageText => {
    const clean = messageText.trim().slice(0, 2000);
    if (!clean) return;

    // Multi-turn context for the stateless chat API. Only user/assistant
    // text is sent; tool payloads and approval secrets are never included.
    const history = messages
      .filter(m => m.text)
      .slice(-CONFIG.chatHistoryTurns)
      .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));

    setMessages(prev => [...prev, { role: 'user', text: clean }]);

    if (isDemo) {
      const lower = clean.toLowerCase();
      const reply = /balance|बैलेंस|राशि/.test(lower)
        ? `Demo balance: ${accounts.map(a => `${a.account_number} (${money(a.balance, a.currency)})`).join(', ')}.`
        : /transaction|history|लेनदेन/.test(lower)
        ? `Showing ${transactions.results.length} sample transactions in demo mode.`
        : 'Demo mode only. Sign in with a customer account to call /api/ai/chat/ or /api/voice/chat/.';
      setMessages(prev => [...prev, { role: 'assistant', text: reply, meta: 'Demo' }]);
      return;
    }

    setAiSending(true);
    try {
      const res = await apiRequest(CONFIG.routes.aiChat, {
        method: 'POST',
        token,
        body: {
          message: clean,
          history,
          ...(language && language !== 'auto' ? { language } : {}),
        },
      });
      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: res.reply, toolResults: res.tool_results || [], meta: 'AI', lang: res.language || undefined },
      ]);
    } catch (error) {
      if (handleAuthFailure(error)) return;
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text:
            error.code === 'SERVICE_UNAVAILABLE'
              ? `${error.message} (Set ENABLE_LEGACY_AI=true and AI_API_KEY in bank_sahayak/.env to enable /api/ai/chat/.)`
              : error.message,
          meta: error.code || 'Error',
        },
      ]);
    } finally {
      setAiSending(false);
    }
  };

  const handleUploadVoice = async (voiceMode, blob, mimeType) => {
    if (isDemo) return false;
    const ext = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') ? 'm4a' : 'webm';
    const fd = new FormData();
    fd.append('audio', blob, `recording.${ext}`);
    if (language && language !== 'auto') fd.append('language', language);
    if (voiceMode !== 'transcribe') {
      const history = messages
        .filter(m => m.text)
        .slice(-CONFIG.chatHistoryTurns)
        .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
      if (history.length) fd.append('history', JSON.stringify(history));
    }

    setVoiceBusy(true);
    try {
      const endpoint = voiceMode === 'transcribe' ? CONFIG.routes.voiceTranscribe : CONFIG.routes.voiceChat;
      // Voice requests can exceed the default timeout on a cold Whisper load.
      const res = await apiRequest(endpoint, { method: 'POST', token, body: fd, timeoutMs: 120000 });
      if (voiceMode === 'transcribe') {
        showToast(`Transcribed (${res.language || 'auto'}): ${res.transcript || '(empty)'}`);
        return res.transcript || '';
      }
      setMessages(prev => [
        ...prev,
        { role: 'user', text: res.transcript || '(Voice message)' },
        {
          role: 'assistant',
          text: res.ai_response || '',
          toolResults: res.tool_results || [],
          meta: `Voice · ${res.language || 'auto'}`,
          lang: res.language || undefined,
        },
      ]);
      return true;
    } catch (error) {
      if (handleAuthFailure(error)) return false;
      showToast(error.message);
      return false;
    } finally {
      setVoiceBusy(false);
    }
  };

  if (!authenticated) {
    return (
      <>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <LoginPage
          language={language}
          onLanguageChange={handleLanguageChange}
          backendStatus={backendStatus}
          loginBusy={loginBusy}
          loginError={loginError}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onEnterDemo={handleEnterDemo}
        />
        {toastMsg ? (
          <div className="toast" role="status" aria-live="polite">
            {toastMsg}
          </div>
        ) : null}
      </>
    );
  }

  if (mode === 'staff') {
    return (
      <>
        <StaffDepositPage token={token} onLogout={() => logout()} onToast={showToast} />
        {toastMsg ? (
          <div className="toast" role="status" aria-live="polite">
            {toastMsg}
          </div>
        ) : null}
      </>
    );
  }

  const fullName = customer?.full_name || 'Customer';
  const firstName = fullName.split(' ')[0];
  const greetingFn = t(language, 'greeting');
  const greetingTitle = typeof greetingFn === 'function' ? greetingFn(firstName) : greetingFn;
  const headings = {
    overview: [greetingTitle, t(language, 'tagline')],
    accounts: [t(language, 'accounts'), 'Your accounts, balances, and status in one place.'],
    transactions: [t(language, 'transactions'), 'Details behind every deposit, withdrawal, and transfer.'],
    transfers: [t(language, 'transfers'), 'Send funds or withdraw with idempotent protection.'],
    cards: [t(language, 'cards'), 'View masked cards and block lost or compromised cards.'],
    loans: [t(language, 'loans'), 'Review existing loan records and submit new loan requests.'],
    support: [t(language, 'support'), 'Track open tickets and submit new service requests.'],
    settings: [t(language, 'settings'), 'Preferences and live backend status.'],
  };
  const [pageTitle, pageSub] = headings[page];

  const renderPageContent = () => {
    if (loading && !customer) {
      return (
        <div className="loading-grid" role="status" aria-label="Loading banking workspace">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      );
    }
    if (loadError && !customer) {
      return (
        <div className="notice red load-error">
          <Icon name="info" />
          <div>
            <strong>Banking data unavailable</strong>
            <p>{loadError}</p>
            <button
              type="button"
              className="button secondary"
              style={{ marginTop: 12 }}
              onClick={() => loadLiveData()}
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    switch (page) {
      case 'overview':
        return (
          <>
            <section className="section">
              <div className="section-head between">
                <h2>
                  {t(language, 'accountOverview')} <span className="muted small">({accounts.length})</span>
                </h2>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setHideBalances(v => !v);
                    showToast(!hideBalances ? 'Account balances hidden.' : 'Account balances visible.');
                  }}
                >
                  <Icon name={hideBalances ? 'eyeoff' : 'eye'} />
                  {t(language, hideBalances ? 'show' : 'hide')}
                </button>
              </div>
              {accounts.length ? (
                <div className="account-grid">
                  {accounts.map(a => (
                    <AccountCard
                      key={a.account_number}
                      account={a}
                      hideBalances={hideBalances}
                      language={language}
                      onSelect={openAccountDetail}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  symbol="wallet"
                  title="No accounts found"
                  message="No banking accounts are linked to this customer profile."
                />
              )}
            </section>

            <section className="section">
              <div className="section-head">
                <h2>{t(language, 'quickActions')}</h2>
              </div>
              <div className="quick-grid">
                {[
                  ['transfer', t(language, 'transfer'), 'transfers', 'teal'],
                  ['file', t(language, 'statement'), 'transactions', 'blue'],
                  ['card', t(language, 'manage'), 'cards', 'purple'],
                  ['spark', t(language, 'ask'), 'assistant', 'orange'],
                ].map(([symbol, label, target, color]) => (
                  <button
                    type="button"
                    key={label}
                    className="quick-action"
                    onClick={() => (target === 'assistant' ? setAssistantOpen(true) : navigate(target))}
                  >
                    <span className={`icon-tile ${color}`}>
                      <Icon name={symbol} />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <section className="section panel transactions-panel">
              <div className="panel-head between">
                <h2>{t(language, 'recentTransactions')}</h2>
                <button type="button" className="text-button" onClick={() => navigate('transactions')}>
                  {t(language, 'viewAll')}
                  <Icon name="arrow" />
                </button>
              </div>
              <TransactionTable
                records={transactions.results.slice(0, 5)}
                compact
                onSelect={openTransactionDetail}
              />
              <div className="table-footer">
                <span>
                  Showing latest {Math.min(5, transactions.results.length)} of {transactions.count} total
                  records
                </span>
                <span>{isDemo ? 'Demo data' : 'Live ledger'}</span>
              </div>
            </section>

            <section className="banking-banner">
              <div className="flex">
                <Icon name="shield" className="banner-icon" />
                <div>
                  <strong>Your voice. Your language. Your bank.</strong>
                  <p>Transcribe Hindi or English speech, or chat with your banking companion.</p>
                </div>
              </div>
              <button type="button" className="button secondary" onClick={() => setAssistantOpen(true)}>
                Let’s talk <Icon name="arrow" />
              </button>
            </section>
          </>
        );

      case 'accounts':
        return (
          <>
            <section className="section">
              <div className="section-head between">
                <h2>
                  {t(language, 'accountOverview')} <span className="muted small">({accounts.length})</span>
                </h2>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setHideBalances(v => !v)}
                >
                  <Icon name={hideBalances ? 'eyeoff' : 'eye'} />
                  {t(language, hideBalances ? 'show' : 'hide')}
                </button>
              </div>
              {accounts.length ? (
                <div className="account-detail-grid">
                  {accounts.map(a => (
                    <AccountCard
                      key={a.account_number}
                      account={a}
                      hideBalances={hideBalances}
                      language={language}
                      onSelect={openAccountDetail}
                      detailed
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  symbol="wallet"
                  title="No accounts found"
                  message="No accounts are linked to this customer."
                />
              )}
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>Account balances &amp; currency</h2>
              </div>
              <div className="panel-body">
                <p className="muted small">
                  Click any account card to inspect details, fetch a fresh balance from{' '}
                  <code>/api/accounts/{'{account_number}'}/balance/</code>, filter its transactions,
                  or initiate a transfer or withdrawal.
                </p>
              </div>
            </section>
          </>
        );

      case 'transactions':
        return (
          <TransactionsPage
            accounts={accounts}
            transactions={transactions}
            filters={filters}
            filterError={filterError}
            language={language}
            customerCode={customer?.customer_code}
            onFilterChange={handleFilterChange}
            onApplyFilters={() => refreshTransactions(filters)}
            onClearFilters={handleClearFilters}
            onSelectTransaction={openTransactionDetail}
            onToast={showToast}
          />
        );

      case 'transfers':
        return (
          <TransfersPage
            accounts={accounts}
            beneficiaries={beneficiaries}
            beneficiarySearch={beneficiarySearch}
            onBeneficiarySearchChange={handleBeneficiarySearchChange}
            onSelectBeneficiary={openBeneficiaryDetail}
            onReviewOperation={draft => {
              setModalError('');
              setModalState({ kind: 'move', draft });
            }}
            language={language}
          />
        );

      case 'cards':
        return (
          <CardsPage
            cards={cards}
            customerName={customer?.full_name}
            onSelectCard={openCardDetail}
            onRequestBlock={card => {
              setCardBlockReason(CARD_BLOCK_REASONS[0]);
              setModalError('');
              setModalState({ kind: 'card_block', card, idempotencyKey: newIdempotencyKey() });
            }}
            onPaginate={delta =>
              loadLiveData({
                cardsPage: cards.page + delta,
                loansPage: loans.page,
                requestsPage: serviceRequests.page,
              })
            }
          />
        );

      case 'loans':
        return (
          <LoansPage
            loans={loans}
            onSelectLoan={openLoanDetail}
            onCreateLoan={handleCreateLoan}
            onPaginate={delta =>
              loadLiveData({
                cardsPage: cards.page,
                loansPage: loans.page + delta,
                requestsPage: serviceRequests.page,
              })
            }
          />
        );

      case 'support':
        return (
          <SupportPage
            serviceRequests={serviceRequests}
            onSelectTicket={openTicketDetail}
            onCreateTicket={handleCreateTicket}
            onPaginate={delta =>
              loadLiveData({
                cardsPage: cards.page,
                loansPage: loans.page,
                requestsPage: serviceRequests.page + delta,
              })
            }
          />
        );

      case 'settings':
        return (
          <SettingsPage
            language={language}
            onLanguageChange={handleLanguageChange}
            hideBalances={hideBalances}
            onTogglePrivacy={() => {
              setHideBalances(v => !v);
              showToast(!hideBalances ? 'Account balances hidden.' : 'Account balances visible.');
            }}
            onClearChat={() => {
              setMessages([]);
              showToast('Conversation cleared.');
            }}
            isDemo={isDemo}
            customer={customer}
            backendStatus={backendStatus}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className={`app-shell ${navOpen ? 'nav-open' : ''}`}>
        <button
          type="button"
          className="mobile-backdrop"
          onClick={() => setNavOpen(false)}
          aria-label="Close navigation"
        />

        <aside className="sidebar" aria-label="Main navigation">
          <Brand />
          <div className="nav-section">
            <div className="nav-caption">YOUR WORKSPACE</div>
            <nav>
              {PAGES.map((p, idx) => (
                <button
                  type="button"
                  key={p}
                  className={`nav-link ${page === p ? 'active' : ''}`}
                  aria-current={page === p ? 'page' : undefined}
                  onClick={() => navigate(p)}
                >
                  <Icon name={NAV_ICONS[idx]} />
                  <span>{t(language, p)}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="sidebar-bottom">
            <div className="sidebar-help">
              <div className="icon-tile">
                <Icon name="headphones" />
              </div>
              <strong>A little help goes a long way.</strong>
              <p>Your banking companion is a click or voice note away.</p>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setAssistantOpen(true);
                  setNavOpen(false);
                }}
              >
                Meet Sahayak <Icon name="arrow" />
              </button>
            </div>
            <button type="button" className="nav-link" onClick={() => logout()}>
              <Icon name="logout" />
              <span>{t(language, 'signout')}</span>
            </button>
            <div className="sidebar-footer">
              <Icon name="shield" />
              React · Bank Sahayak
            </div>
          </div>
        </aside>

        <div className="shell-body">
          <header className="topbar">
            <div className="flex">
              <button
                type="button"
                className="icon-button mobile-menu"
                onClick={() => setNavOpen(v => !v)}
                aria-label="Open navigation"
                aria-expanded={navOpen}
              >
                <Icon name="menu" />
              </button>
              <div className="breadcrumb">
                <span>{t(language, 'home')}</span>
                <Icon name="chevron" />
                <span>{t(language, page)}</span>
              </div>
            </div>

            <div className="top-tools">
              <label className="language-control">
                <Icon name="globe" />
                <span className="sr-only">Interface and conversation language</span>
                <select
                  className="language-select"
                  value={language}
                  onChange={e => handleLanguageChange(e.target.value)}
                >
                  {LANGUAGE_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <span className="top-divider" />
              <button
                type="button"
                className="icon-button"
                onClick={async () => {
                  if (isDemo) loadDemoData();
                  else await loadLiveData({ cardsPage: cards.page, loansPage: loans.page, requestsPage: serviceRequests.page });
                  showToast('Banking data refreshed.');
                }}
                aria-label="Refresh banking data"
                title="Refresh data"
              >
                <Icon name="refresh" />
              </button>
              <span className="top-divider" />
              <button
                type="button"
                className="profile-trigger"
                onClick={() => setModalState({ kind: 'profile' })}
                aria-label="Open profile"
              >
                <span className="avatar">{initialsOf(fullName)}</span>
                <div>
                  <strong>{fullName}</strong>
                  <small>{isDemo ? 'Demo profile' : `${customer?.customer_code || ''} · Live`}</small>
                </div>
                <Icon name="down" />
              </button>
            </div>
          </header>

          <div className={`workspace ${assistantOpen ? '' : 'assistant-closed'}`}>
            <main className="main-content" id="main-content" ref={mainRef} tabIndex={-1}>
              <div className={isDemo ? 'demo-strip' : 'demo-strip live'} role="status">
                <span className="demo-label">
                  <i className="dot" />
                  {isDemo ? t(language, 'demo') : t(language, 'live')}
                </span>
                <i className="demo-separator" />
                <span>{isDemo ? t(language, 'democopy') : t(language, 'livecopy')}</span>
              </div>

              <div className="greeting-row">
                <div>
                  <h1>{pageTitle}</h1>
                  <p>{pageSub}</p>
                </div>
                <span className="date-label">
                  <Icon name="calendar" />
                  {dateText(new Date(), { year: 'numeric' })}
                </span>
              </div>

              {renderPageContent()}

              <footer className="page-footer">
                <span>
                  <Icon name="lock" />
                  {isDemo
                    ? 'Synthetic demo · No real banking operations'
                    : `Authenticated as ${customer?.customer_code || ''} · Token auth`}
                </span>
                <span>
                  Bank-Sahayak <span aria-hidden="true">·</span> React frontend
                </span>
              </footer>
            </main>

            <AssistantPanel
              open={assistantOpen}
              onOpen={() => setAssistantOpen(true)}
              onClose={() => setAssistantOpen(false)}
              isDemo={isDemo}
              language={language}
              token={token}
              hideBalances={hideBalances}
              messages={messages}
              aiSending={aiSending}
              voiceBusy={voiceBusy}
              onSendMessage={handleSendMessage}
              onUploadVoice={handleUploadVoice}
              onClearChat={() => {
                setMessages([]);
                showToast('Conversation cleared.');
              }}
              onNavigate={navigate}
              onApprovalComplete={result => {
                showToast(
                  result?.status === 'EXECUTED'
                    ? 'Operation completed.'
                    : `Approval ${result?.status || 'finished'}.`
                );
                if (!isDemo) {
                  loadLiveData({
                    cardsPage: cards.page,
                    loansPage: loans.page,
                    requestsPage: serviceRequests.page,
                  });
                }
              }}
            />
          </div>
        </div>
      </div>

      {modalState?.kind === 'profile' ? (
        <Modal
          title="Your profile"
          onClose={() => setModalState(null)}
          footer={
            <>
              <button type="button" className="button secondary" onClick={() => logout()}>
                {t(language, 'signout')}
              </button>
              <button
                type="button"
                className="button primary"
                onClick={() => navigate('settings')}
              >
                {t(language, 'settings')}
              </button>
            </>
          }
        >
          <div className="flex" style={{ marginBottom: 20 }}>
            <div className="avatar">{initialsOf(customer?.full_name)}</div>
            <div>
              <h3>{customer?.full_name}</h3>
              <small className="muted">
                {customer?.username} · {customer?.customer_code}
              </small>
            </div>
          </div>
          <div className="notice neutral">
            <Icon name="user" />
            <span>
              {isDemo ? 'Offline demo profile.' : 'Identity resolved from GET /api/auth/me/.'}
            </span>
          </div>
        </Modal>
      ) : null}

      {modalState?.kind === 'account' ? (
        <Modal
          title={`${modalState.account.account_type} account`}
          onClose={() => setModalState(null)}
          footer={
            <>
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  const next = { ...blankFilters(), account_number: modalState.account.account_number };
                  setFilters(next);
                  setModalState(null);
                  navigate('transactions');
                  if (!isDemo) refreshTransactions(next);
                }}
              >
                View transactions
              </button>
              <button type="button" className="button primary" onClick={() => navigate('transfers')}>
                {t(language, 'transfer')}
              </button>
            </>
          }
        >
          <div className="review-amount">
            <small>{t(language, 'available')}</small>
            <div className="balance-value">
              {hideBalances
                ? '••••••'
                : money(modalState.account.balance, modalState.account.currency)}
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Account holder</dt>
              <dd>{modalState.account.customer_name}</dd>
            </div>
            <div>
              <dt>Account number</dt>
              <dd className="mono">{modalState.account.account_number}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{modalState.account.currency}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusPill status={modalState.account.account_status} />
              </dd>
            </div>
          </dl>
        </Modal>
      ) : null}

      {modalState?.kind === 'transaction' ? (
        <Modal
          title="Transaction details"
          onClose={() => setModalState(null)}
          footer={
            <button type="button" className="button secondary" onClick={() => setModalState(null)}>
              {t(language, 'close')}
            </button>
          }
        >
          <div className="review-amount">
            <small>{modalState.tx.transaction_type}</small>
            <div className="balance-value">
              {isCreditType(modalState.tx.transaction_type) ? '+' : '−'}
              {modalState.tx.amount}
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Reference</dt>
              <dd className="mono">{modalState.tx.reference_number}</dd>
            </div>
            {modalState.tx.account_number ? (
              <div>
                <dt>Account</dt>
                <dd className="mono">{modalState.tx.account_number}</dd>
              </div>
            ) : null}
            {modalState.tx.customer_name ? (
              <div>
                <dt>Customer</dt>
                <dd>{modalState.tx.customer_name}</dd>
              </div>
            ) : null}
            <div>
              <dt>Description</dt>
              <dd>{modalState.tx.description || '—'}</dd>
            </div>
            <div>
              <dt>Occurred at (IST)</dt>
              <dd>
                {dateText(modalState.tx.occurred_at, {
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusPill status={modalState.tx.transaction_status} />
              </dd>
            </div>
          </dl>
        </Modal>
      ) : null}

      {modalState?.kind === 'move' ? (
        <Modal
          title={modalState.draft.type === 'transfer' ? 'Confirm transfer' : 'Confirm withdrawal'}
          onClose={() => !modalBusy && setModalState(null)}
          footer={
            <>
              <button
                type="button"
                className="button secondary"
                disabled={modalBusy}
                onClick={() => setModalState(null)}
              >
                {t(language, 'cancel')}
              </button>
              <button
                type="button"
                className="button primary"
                disabled={modalBusy}
                onClick={executeMoveMoney}
              >
                <Icon name="check" />
                {modalBusy ? 'Submitting…' : 'Confirm & submit'}
              </button>
            </>
          }
        >
          <div className="review-amount">
            <small>AMOUNT · {modalState.draft.sourceAccount.currency}</small>
            <div className="balance-value">
              {money(modalState.draft.amount, modalState.draft.sourceAccount.currency)}
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>From account</dt>
              <dd>
                {modalState.draft.sourceAccount.account_type} ·{' '}
                {modalState.draft.sourceAccount.account_number}
              </dd>
            </div>
            {modalState.draft.type === 'transfer' ? (
              <div>
                <dt>To</dt>
                <dd>{modalState.draft.beneficiaryLabel || modalState.draft.destination}</dd>
              </div>
            ) : null}
            <div>
              <dt>Description</dt>
              <dd>
                {modalState.draft.description ||
                  (modalState.draft.type === 'transfer' ? 'Transfer' : 'Cash withdrawal')}
              </dd>
            </div>
            <div>
              <dt>Idempotency-Key</dt>
              <dd className="mono small">{modalState.draft.idempotencyKey}</dd>
            </div>
          </dl>
          {modalError ? (
            <div className="field-error" style={{ marginTop: 16 }} role="alert">
              {modalError}
            </div>
          ) : null}
        </Modal>
      ) : null}

      {modalState?.kind === 'card_block' ? (
        <Modal
          title="Block debit card"
          onClose={() => !modalBusy && setModalState(null)}
          footer={
            <>
              <button
                type="button"
                className="button secondary"
                disabled={modalBusy}
                onClick={() => setModalState(null)}
              >
                {t(language, 'cancel')}
              </button>
              <button
                type="button"
                className="button danger"
                disabled={modalBusy}
                onClick={executeCardBlock}
              >
                <Icon name="shield" />
                {modalBusy ? 'Blocking…' : 'Block card permanently'}
              </button>
            </>
          }
        >
          <div className="notice red">
            <Icon name="shield" />
            <span>
              Blocking a card is permanent in this prototype. It cannot be unblocked through the
              API.
            </span>
          </div>
          <dl className="detail-list" style={{ margin: '18px 0' }}>
            <div>
              <dt>Card</dt>
              <dd>
                {modalState.card.card_label} · •••• {modalState.card.card_last_four}
              </dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>{modalState.card.account_number_masked}</dd>
            </div>
          </dl>
          <div className="field">
            <label htmlFor="card-block-reason">Block reason</label>
            <select
              id="card-block-reason"
              value={cardBlockReason}
              onChange={e => setCardBlockReason(e.target.value)}
            >
              {CARD_BLOCK_REASONS.map(r => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {modalError ? (
            <div className="field-error" style={{ marginTop: 12 }} role="alert">
              {modalError}
            </div>
          ) : null}
        </Modal>
      ) : null}

      {modalState?.kind === 'loan' ? (
        <Modal
          title={`${modalState.loan.loan_type} loan`}
          onClose={() => setModalState(null)}
          footer={
            <button type="button" className="button secondary" onClick={() => setModalState(null)}>
              {t(language, 'close')}
            </button>
          }
        >
          <dl className="detail-list">
            <div>
              <dt>Loan ID</dt>
              <dd className="mono small">{modalState.loan.loan_id}</dd>
            </div>
            <div>
              <dt>Principal amount</dt>
              <dd className="mono">{modalState.loan.principal_amount}</dd>
            </div>
            <div>
              <dt>Outstanding amount</dt>
              <dd className="mono">{modalState.loan.outstanding_amount}</dd>
            </div>
            <div>
              <dt>Annual interest rate</dt>
              <dd>{modalState.loan.annual_interest_rate}%</dd>
            </div>
            <div>
              <dt>Tenure</dt>
              <dd>{modalState.loan.tenure_months} months</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusPill status={modalState.loan.loan_status} />
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>
                {dateText(modalState.loan.created_at, {
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </dd>
            </div>
          </dl>
        </Modal>
      ) : null}

      {modalState?.kind === 'card_detail' ? (
        <Modal
          title={modalState.card.card_label}
          onClose={() => setModalState(null)}
          footer={
            <button type="button" className="button secondary" onClick={() => setModalState(null)}>
              {t(language, 'close')}
            </button>
          }
        >
          <dl className="detail-list">
            <div><dt>Card ID</dt><dd className="mono small">{modalState.card.card_id}</dd></div>
            <div><dt>Card number</dt><dd className="mono">•••• •••• •••• {modalState.card.card_last_four}</dd></div>
            <div><dt>Linked account</dt><dd>{modalState.card.account_number_masked}</dd></div>
            <div><dt>Type</dt><dd>{modalState.card.card_type}</dd></div>
            <div><dt>Status</dt><dd><StatusPill status={modalState.card.status} /></dd></div>
            <div><dt>Issued at</dt><dd>{dateText(modalState.card.issued_at, { year: 'numeric' })}</dd></div>
            {modalState.card.blocked_at ? (
              <>
                <div><dt>Blocked at</dt><dd>{dateText(modalState.card.blocked_at, { year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd></div>
                <div><dt>Block reason</dt><dd>{modalState.card.block_reason || '—'}</dd></div>
              </>
            ) : null}
          </dl>
        </Modal>
      ) : null}

      {modalState?.kind === 'beneficiary_detail' ? (
        <Modal
          title={modalState.ben.display_name}
          onClose={() => setModalState(null)}
          footer={
            <button type="button" className="button secondary" onClick={() => setModalState(null)}>
              {t(language, 'close')}
            </button>
          }
        >
          <dl className="detail-list">
            <div><dt>Beneficiary ID</dt><dd className="mono small">{modalState.ben.beneficiary_id}</dd></div>
            <div><dt>Nickname</dt><dd>{modalState.ben.nickname || '—'}</dd></div>
            <div><dt>Destination (masked)</dt><dd>{modalState.ben.account_number_masked}</dd></div>
            <div><dt>Currency</dt><dd>{modalState.ben.currency}</dd></div>
            <div><dt>Usable</dt><dd><StatusPill status={modalState.ben.usable ? 'ACTIVE' : modalState.ben.unusable_reason || modalState.ben.status} /></dd></div>
          </dl>
        </Modal>
      ) : null}

      {modalState?.kind === 'ticket' ? (
        <Modal
          title={`Ticket ${modalState.ticket.ticket_number}`}
          onClose={() => setModalState(null)}
          footer={
            <button type="button" className="button secondary" onClick={() => setModalState(null)}>
              {t(language, 'close')}
            </button>
          }
        >
          <dl className="detail-list">
            <div>
              <dt>Category</dt>
              <dd>{modalState.ticket.category}</dd>
            </div>
            <div>
              <dt>Priority</dt>
              <dd>
                <span className="pill gray">{modalState.ticket.priority}</span>
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusPill status={modalState.ticket.status} />
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>
                {dateText(modalState.ticket.created_at, {
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </dd>
            </div>
          </dl>
          <hr className="divider" />
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {modalState.ticket.description}
          </p>
        </Modal>
      ) : null}

      {toastMsg ? (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      ) : null}
    </>
  );
}
