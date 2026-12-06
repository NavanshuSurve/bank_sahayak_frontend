export const DEMO_CUSTOMER = Object.freeze({
  username: 'DEMO',
  customer_code: 'DEMO001',
  full_name: 'Aarav Sharma',
});

export const DEMO_ACCOUNTS = Object.freeze([
  { account_number: 'SB100001', customer_name: 'Aarav Sharma', account_type: 'SAVINGS', balance: '5000.00', currency: 'INR', account_status: 'ACTIVE' },
  { account_number: 'SB100002', customer_name: 'Aarav Sharma', account_type: 'CURRENT', balance: '1500.00', currency: 'INR', account_status: 'ACTIVE' },
]);

export const DEMO_TRANSACTIONS = Object.freeze([
  { reference_number: 'DEMO-DEP-1001', account_number: 'SB100001', transaction_type: 'DEPOSIT', amount: '65000.00', description: 'Salary credit', transaction_status: 'SUCCESS', occurred_at: '2026-12-03T09:30:00+05:30' },
  { reference_number: 'DEMO-TRF-1002', account_number: 'SB100001', transaction_type: 'TRANSFER_OUT', amount: '500.00', description: 'Transfer to Rahul Verma', transaction_status: 'SUCCESS', occurred_at: '2026-12-02T14:20:00+05:30' },
  { reference_number: 'DEMO-WDL-1003', account_number: 'SB100002', transaction_type: 'WITHDRAWAL', amount: '1240.00', description: 'ATM withdrawal', transaction_status: 'SUCCESS', occurred_at: '2026-12-01T11:45:00+05:30' },
  { reference_number: 'DEMO-TRF-1004', account_number: 'SB100002', transaction_type: 'TRANSFER_IN', amount: '18000.00', description: 'Client payment', transaction_status: 'SUCCESS', occurred_at: '2026-11-28T10:00:00+05:30' },
]);

export const DEMO_CARDS = Object.freeze([
  { card_id: 'demo-card-1', card_last_four: '0001', card_label: 'Primary debit', card_type: 'DEBIT', status: 'ACTIVE', issued_at: '2026-12-04T12:00:00Z', blocked_at: null, block_reason: null, account_number_masked: '****0001' },
]);

export const DEMO_BENEFICIARIES = Object.freeze([
  { beneficiary_id: 'demo-ben-1', display_name: 'Rahul Verma', nickname: 'rahul', status: 'ACTIVE', account_number_masked: '****0003', currency: 'INR', usable: true, unusable_reason: null, created_at: '2026-12-04T12:00:00Z', updated_at: '2026-12-04T12:00:00Z' },
  { beneficiary_id: 'demo-ben-2', display_name: 'Savings Goal', nickname: 'goal', status: 'ACTIVE', account_number_masked: '****0005', currency: 'INR', usable: true, unusable_reason: null, created_at: '2026-12-04T12:00:00Z', updated_at: '2026-12-04T12:00:00Z' },
]);

export const DEMO_LOANS = Object.freeze([
  { loan_id: 'demo-loan-1', loan_type: 'PERSONAL', principal_amount: '50000.00', annual_interest_rate: '12.50', tenure_months: 24, outstanding_amount: '42000.00', loan_status: 'PENDING', created_at: '2026-12-04T12:00:00Z' },
]);

export const DEMO_SERVICE_REQUESTS = Object.freeze([
  { ticket_number: 'SRV-DEMO001', category: 'ACCOUNT', description: 'Request account statement', priority: 'LOW', status: 'OPEN', created_at: '2026-12-04T12:00:00Z', updated_at: '2026-12-04T12:00:00Z' },
]);

export const COPY = {
  en: {
    overview: 'Overview', accounts: 'Accounts', transactions: 'Transactions', transfers: 'Move money', cards: 'Cards', loans: 'Loans', support: 'Support', settings: 'Settings', signout: 'Sign out',
    greeting: name => `Good to see you, ${name}`, tagline: 'A clearer view of your everyday banking.',
    accountOverview: 'Your accounts', quickActions: 'What would you like to do?', recentTransactions: 'Recent transactions', viewAll: 'View all',
    assistantTitle: 'Your banking companion', assistantIntro: 'Banking, in your own words.', assistantSub: 'Speak or type in English, Hindi, or Hinglish.',
    messagePlaceholder: 'Ask about your banking…', send: 'Send message', cancel: 'Cancel', record: 'Start voice recording', stop: 'Stop recording',
    demo: 'Demo preview', democopy: 'Synthetic data only. Sign in with a customer account for live banking.',
    live: 'Connected', livecopy: 'Live Bank Sahayak session via Django REST API.',
    available: 'Available balance', transfer: 'Transfer or withdraw', statement: 'View statement', manage: 'Manage cards', ask: 'Ask Sahayak',
    hide: 'Hide balances', show: 'Show balances', filters: 'Filters', clear: 'Clear filters', noTransactions: 'No transactions found',
    review: 'Review operation', login: 'Sign in', username: 'Customer ID or username', password: 'Password', enterDemo: 'Explore offline demo', close: 'Close', home: 'Personal banking',
  },
  hi: {
    overview: 'अवलोकन', accounts: 'खाते', transactions: 'लेनदेन', transfers: 'पैसे भेजें', cards: 'कार्ड', loans: 'ऋण', support: 'सहायता', settings: 'सेटिंग्स', signout: 'साइन आउट',
    greeting: name => `नमस्ते, ${name}`, tagline: 'आपकी रोज़मर्रा की बैंकिंग, अब और आसान।',
    accountOverview: 'आपके खाते', quickActions: 'आप क्या करना चाहेंगे?', recentTransactions: 'हाल के लेनदेन', viewAll: 'सभी देखें',
    assistantTitle: 'आपका बैंकिंग साथी', assistantIntro: 'आपकी बैंकिंग, आपकी भाषा में।', assistantSub: 'अंग्रेज़ी, हिन्दी या हिंग्लिश में पूछें।',
    messagePlaceholder: 'बैंकिंग के बारे में पूछें…', send: 'संदेश भेजें', cancel: 'रद्द करें', record: 'आवाज़ रिकॉर्ड करें', stop: 'रिकॉर्डिंग रोकें',
    demo: 'डेमो परिवेश', democopy: 'केवल काल्पनिक डेटा। लाइव बैंकिंग के लिए साइन इन करें।',
    live: 'कनेक्टेड', livecopy: 'लाइव Bank Sahayak सत्र (Django REST API)।',
    available: 'उपलब्ध राशि', transfer: 'पैसे भेजें / निकालें', statement: 'स्टेटमेंट देखें', manage: 'कार्ड प्रबंधन', ask: 'सहायक से पूछें',
    hide: 'राशि छिपाएँ', show: 'राशि दिखाएँ', filters: 'फ़िल्टर', clear: 'फ़िल्टर हटाएँ', noTransactions: 'कोई लेनदेन नहीं मिला',
    review: 'समीक्षा करें', login: 'साइन इन', username: 'ग्राहक आईडी या यूज़रनेम', password: 'पासवर्ड', enterDemo: 'ऑफ़लाइन डेमो देखें', close: 'बंद करें', home: 'व्यक्तिगत बैंकिंग',
  },
};
