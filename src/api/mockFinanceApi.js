const NETWORK_DELAY = 500

const seedTransactions = [
  { id: 1, date: '2026-01-04', description: 'Salary Deposit', category: 'Salary', type: 'income', amount: 4200 },
  { id: 2, date: '2026-01-09', description: 'Groceries - Fresh Mart', category: 'Food', type: 'expense', amount: 124 },
  { id: 3, date: '2026-01-17', description: 'Freelance Design', category: 'Freelance', type: 'income', amount: 960 },
  { id: 4, date: '2026-01-24', description: 'Metro Recharge', category: 'Transport', type: 'expense', amount: 48 },
  { id: 5, date: '2026-02-02', description: 'Salary Deposit', category: 'Salary', type: 'income', amount: 4200 },
  { id: 6, date: '2026-02-06', description: 'Streaming Subscription', category: 'Entertainment', type: 'expense', amount: 15 },
  { id: 7, date: '2026-02-12', description: 'Restaurant Dinner', category: 'Food', type: 'expense', amount: 72 },
  { id: 8, date: '2026-02-20', description: 'Internet Bill', category: 'Utilities', type: 'expense', amount: 45 },
  { id: 9, date: '2026-03-03', description: 'Salary Deposit', category: 'Salary', type: 'income', amount: 4200 },
  { id: 10, date: '2026-03-08', description: 'Quarterly Bonus', category: 'Bonus', type: 'income', amount: 750 },
  { id: 11, date: '2026-03-11', description: 'Gym Membership', category: 'Health', type: 'expense', amount: 60 },
  { id: 12, date: '2026-03-19', description: 'Electricity Bill', category: 'Utilities', type: 'expense', amount: 82 },
  { id: 13, date: '2026-03-21', description: 'Online Shopping', category: 'Shopping', type: 'expense', amount: 138 },
  { id: 14, date: '2026-03-29', description: 'Coffee and Snacks', category: 'Food', type: 'expense', amount: 26 },
  { id: 15, date: '2026-04-01', description: 'Salary Deposit', category: 'Salary', type: 'income', amount: 4200 },
]

function withDelay(value) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), NETWORK_DELAY)
  })
}

export async function fetchTransactions() {
  return withDelay(seedTransactions)
}

export async function createTransaction(transaction) {
  return withDelay({ ok: true, transaction })
}

export async function editTransaction(transaction) {
  return withDelay({ ok: true, transaction })
}
