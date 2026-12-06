export const CONFIG = Object.freeze({
  apiBaseUrl: '',
  requestTimeoutMs: 25000,
  chatHistoryTurns: 12,
  voice: {
    maxPreviewSeconds: 30,
    acceptedMimeTypes: ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'],
  },
  routes: {
    health: '/health/',
    ready: '/ready/',
    login: '/auth/login/',
    register: '/auth/register/',
    me: '/api/auth/me/',
    accounts: '/api/accounts/me/',
    accountDetail: accountNumber => `/api/accounts/${encodeURIComponent(accountNumber)}/`,
    accountBalance: accountNumber => `/api/accounts/${encodeURIComponent(accountNumber)}/balance/`,
    accountDeposit: accountNumber => `/api/accounts/${encodeURIComponent(accountNumber)}/deposit/`,
    accountWithdraw: accountNumber => `/api/accounts/${encodeURIComponent(accountNumber)}/withdraw/`,
    accountTransfer: accountNumber => `/api/accounts/${encodeURIComponent(accountNumber)}/transfer/`,
    transactions: customerCode => `/api/customers/${encodeURIComponent(customerCode)}/transactions/`,
    transactionDetail: ref => `/api/transactions/${encodeURIComponent(ref)}/`,
    cards: '/api/cards/me/',
    cardDetail: cardId => `/api/cards/${encodeURIComponent(cardId)}/`,
    cardBlock: cardId => `/api/cards/${encodeURIComponent(cardId)}/block/`,
    beneficiaries: '/api/beneficiaries/me/',
    beneficiaryDetail: id => `/api/beneficiaries/${encodeURIComponent(id)}/`,
    beneficiaryResolve: id => `/api/beneficiaries/${encodeURIComponent(id)}/resolve/`,
    loans: customerCode => `/api/customers/${encodeURIComponent(customerCode)}/loans/`,
    loanDetail: loanId => `/api/loans/${encodeURIComponent(loanId)}/`,
    loanCreate: '/api/loans/',
    serviceRequests: customerCode => `/api/customers/${encodeURIComponent(customerCode)}/service-requests/`,
    serviceRequestDetail: ticket => `/api/service-requests/${encodeURIComponent(ticket)}/`,
    serviceRequestCreate: '/api/service-requests/',
    aiChat: '/api/ai/chat/',
    approvalDetail: id => `/api/approvals/${encodeURIComponent(id)}/`,
    approvalOtp: id => `/api/approvals/${encodeURIComponent(id)}/otp/`,
    approvalApprove: id => `/api/approvals/${encodeURIComponent(id)}/approve/`,
    approvalDeny: id => `/api/approvals/${encodeURIComponent(id)}/deny/`,
    approvalSummary: '/api/ai/approval-summary/',
    voiceTranscribe: '/api/voice/transcribe/',
    voiceChat: '/api/voice/chat/',
    speak: '/api/voice/speak/',
  },
});

// Indian languages offered in the UI. "auto" = detect from the
// customer's speech/message; "hinglish" is a response-style preference.
export const LANGUAGE_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'mr', label: 'मराठी' },
  { value: 'bn', label: 'বাংলা' },
  { value: 'te', label: 'తెలుగు' },
  { value: 'ta', label: 'தமிழ்' },
  { value: 'ur', label: 'اردو' },
  { value: 'gu', label: 'ગુજરાતી' },
  { value: 'kn', label: 'ಕನ್ನಡ' },
  { value: 'ml', label: 'മലയാളം' },
  { value: 'ne', label: 'नेपाली' },
  { value: 'pa', label: 'ਪੰਜਾਬੀ' },
  { value: 'as', label: 'অসমীয়া' },
];

export const CARD_BLOCK_REASONS = ['LOST', 'STOLEN', 'DAMAGED', 'SUSPECTED_FRAUD', 'OTHER'];
export const LOAN_TYPES = ['PERSONAL', 'HOME', 'AUTO', 'EDUCATION'];
export const SERVICE_CATEGORIES = ['ACCOUNT', 'TRANSFER', 'LOAN', 'CARD', 'GENERAL'];
export const SERVICE_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
export const TXN_TYPES = ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER_OUT', 'TRANSFER_IN'];
export const TXN_STATUSES = ['SUCCESS'];
