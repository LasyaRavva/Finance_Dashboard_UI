import { useMemo, useState } from 'react'
import { useFinance } from './context/FinanceContext'

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatMonth(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
  }).format(new Date(`${value}-01`))
}

function toCsv(rows) {
  const headers = ['id', 'date', 'description', 'category', 'type', 'amount']
  const csvRows = [headers.join(',')]

  rows.forEach((row) => {
    const values = headers.map((key) => {
      const cell = String(row[key] ?? '').replaceAll('"', '""')
      return `"${cell}"`
    })
    csvRows.push(values.join(','))
  })

  return csvRows.join('\n')
}

function downloadTextFile(filename, content, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function SummaryCard({ title, value, hint, tone }) {
  const toneMap = {
    neutral: 'bg-white/75 border-slate-200 dark:bg-slate-900/70 dark:border-slate-700',
    good: 'bg-emerald-50/90 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800',
    danger: 'bg-rose-50/90 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800',
  }

  return (
    <article className={`animate-slide-up rounded-2xl border p-5 shadow-card backdrop-blur ${toneMap[tone]}`}>
      <p className="font-medium text-slate-500 dark:text-slate-300">{title}</p>
      <h3 className="mt-2 font-display text-3xl text-slate-900 dark:text-slate-50">{formatCurrency(value)}</h3>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{hint}</p>
    </article>
  )
}

function TrendChart({ data }) {
  if (!data.length) {
    return <EmptyState message="No trend data available yet." />
  }

  const width = 560
  const height = 220
  const padding = 24
  const minValue = Math.min(...data.map((point) => point.balance))
  const maxValue = Math.max(...data.map((point) => point.balance))
  const safeRange = maxValue - minValue || 1

  const points = data
    .map((point, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(data.length - 1, 1)
      const y = height - padding - ((point.balance - minValue) / safeRange) * (height - padding * 2)
      return `${x},${y}`
    })
    .join(' ')

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-60 w-full rounded-xl bg-slate-900/95 p-3">
        <line x1="24" y1={height - padding} x2={width - 24} y2={height - padding} className="stroke-slate-700" />
        <polyline
          fill="none"
          stroke="#34d399"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {data.map((point, index) => {
          const x = padding + (index * (width - padding * 2)) / Math.max(data.length - 1, 1)
          const y = height - padding - ((point.balance - minValue) / safeRange) * (height - padding * 2)
          return <circle key={point.month} cx={x} cy={y} r="4" fill="#f8fafc" />
        })}
      </svg>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
        {data.map((point) => (
          <div key={point.month} className="rounded-lg bg-slate-100 px-2 py-1">
            <p className="font-semibold">{formatMonth(point.month)}</p>
            <p>{formatCurrency(point.balance)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function CategoryChart({ data }) {
  if (!data.length) {
    return <EmptyState message="No expense categories yet." />
  }

  const total = data.reduce((sum, item) => sum + item.amount, 0)

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const width = total ? (item.amount / total) * 100 : 0
        return (
          <div key={item.category}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">{item.category}</span>
              <span className="text-slate-600">{formatCurrency(item.amount)}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-teal-600" style={{ width: `${width}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
      {message}
    </div>
  )
}

function TransactionForm({ onSubmit, onCancel, initialValue }) {
  const [form, setForm] = useState(
    initialValue ?? {
      date: new Date().toISOString().slice(0, 10),
      description: '',
      category: '',
      type: 'expense',
      amount: '',
    },
  )

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.description.trim() || !form.category.trim() || Number(form.amount) <= 0) {
      return
    }

    onSubmit({ ...form, amount: Number(form.amount) })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-xl border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-900/70"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">Date</span>
          <input
            type="date"
            value={form.date}
            onChange={(event) => updateField('date', event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">Amount</span>
          <input
            type="number"
            min="1"
            value={form.amount}
            onChange={(event) => updateField('amount', event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">Category</span>
          <input
            type="text"
            placeholder="Food, Salary..."
            value={form.category}
            onChange={(event) => updateField('category', event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">Type</span>
          <select
            value={form.type}
            onChange={(event) => updateField('type', event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </label>
      </div>
      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-600 dark:text-slate-300">Description</span>
        <input
          type="text"
          placeholder="Transaction details"
          value={form.description}
          onChange={(event) => updateField('description', event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function Insights({ insights }) {
  const monthlyDeltaLabel = insights.monthlyComparison.delta >= 0 ? 'up' : 'down'

  return (
    <section className="animate-slide-up space-y-3 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
      <h2 className="font-display text-xl text-slate-900 dark:text-slate-50">Insights</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <article className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Highest spending category</p>
          <p className="mt-2 font-display text-lg text-slate-900 dark:text-slate-100">{insights.highestSpending?.category ?? 'No data'}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {insights.highestSpending ? formatCurrency(insights.highestSpending.amount) : 'No expenses recorded.'}
          </p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Monthly expense comparison</p>
          <p className="mt-2 font-display text-lg text-slate-900 dark:text-slate-100">
            {formatCurrency(Math.abs(insights.monthlyComparison.delta))} {monthlyDeltaLabel}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {insights.monthlyComparison.previousMonth
              ? `${formatMonth(insights.monthlyComparison.latestMonth)} vs ${formatMonth(insights.monthlyComparison.previousMonth)}`
              : 'Need at least two months of data.'}
          </p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Top income stream</p>
          <p className="mt-2 font-display text-lg text-slate-900 dark:text-slate-100">{insights.topIncomeEntry?.category ?? 'No data'}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {insights.topIncomeEntry ? formatCurrency(insights.topIncomeEntry.amount) : 'No incomes recorded.'}
          </p>
        </article>
      </div>
    </section>
  )
}

function App() {
  const {
    role,
    setRole,
    darkMode,
    setDarkMode,
    isLoading,
    isSyncing,
    error,
    setError,
    filteredTransactions,
    groupedTransactions,
    search,
    setSearch,
    typeFilter,
    setTypeFilter,
    categoryFilter,
    setCategoryFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    minAmount,
    setMinAmount,
    maxAmount,
    setMaxAmount,
    groupBy,
    setGroupBy,
    clearAdvancedFilters,
    sortBy,
    setSortBy,
    categories,
    summary,
    trendData,
    spendingByCategory,
    insights,
    addTransaction,
    updateTransaction,
  } = useFinance()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [adminTab, setAdminTab] = useState('overview')
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false)

  const editingTransaction = useMemo(
    () => filteredTransactions.find((item) => item.id === editId) ?? null,
    [filteredTransactions, editId],
  )

  const adminStats = useMemo(() => {
    const incomeCount = filteredTransactions.filter((item) => item.type === 'income').length
    const expenseCount = filteredTransactions.filter((item) => item.type === 'expense').length
    return {
      incomeCount,
      expenseCount,
      totalCount: filteredTransactions.length,
    }
  }, [filteredTransactions])

  const hasGroupedData = groupBy !== 'none' && groupedTransactions.length > 0
  const isAdmin = role === 'admin'

  function exportJson() {
    const content = JSON.stringify(filteredTransactions, null, 2)
    downloadTextFile('transactions.json', content, 'application/json')
  }

  function exportCsv() {
    const content = toCsv(filteredTransactions)
    downloadTextFile('transactions.csv', content, 'text/csv;charset=utf-8')
  }

  const groupedTable = hasGroupedData ? (
    <div className="mb-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
      <table className="min-w-full bg-white text-left text-sm dark:bg-slate-900/80">
        <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <tr>
            <th className="px-4 py-3">Group</th>
            <th className="px-4 py-3">Count</th>
            <th className="px-4 py-3">Income</th>
            <th className="px-4 py-3">Expense</th>
            <th className="px-4 py-3">Net</th>
          </tr>
        </thead>
        <tbody>
          {groupedTransactions.map((group) => (
            <tr key={group.key} className="border-t border-slate-100 dark:border-slate-700">
              <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{groupBy === 'month' ? formatMonth(group.key) : group.key}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{group.count}</td>
              <td className="px-4 py-3 text-emerald-700 dark:text-emerald-300">{formatCurrency(group.income)}</td>
              <td className="px-4 py-3 text-rose-700 dark:text-rose-300">{formatCurrency(group.expense)}</td>
              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(group.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : null

  const transactionsTable = filteredTransactions.length ? (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
      <table className="min-w-full bg-white text-left text-sm dark:bg-slate-900/80">
        <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <tr>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Description</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Amount</th>
            {isAdmin && <th className="px-4 py-3">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {filteredTransactions.map((item) => (
            <tr key={item.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/70">
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.date}</td>
              <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{item.description}</td>
              <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{item.category}</td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${
                    item.type === 'income' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {item.type}
                </span>
              </td>
              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(item.amount)}</td>
              {isAdmin && (
                <td className="px-4 py-3">
                  <button
                    onClick={() => setEditId(item.id)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-100"
                  >
                    Edit
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState message="No transactions match the current filters." />
  )

  return (
    <main
      className={`mx-auto px-4 py-6 transition-colors sm:px-6 lg:px-8 ${
        isAdmin ? 'max-w-[1400px] lg:grid lg:grid-cols-[300px,1fr] lg:gap-6' : 'max-w-7xl'
      }`}
    >
      {isAdmin ? (
        <>
          {adminSidebarOpen && (
            <button
              aria-label="Close admin sidebar overlay"
              onClick={() => setAdminSidebarOpen(false)}
              className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
            />
          )}

          <aside
            className={`animate-slide-up z-40 h-fit rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/75 lg:sticky lg:top-6 ${
              adminSidebarOpen
                ? 'fixed inset-y-4 left-4 right-12 overflow-y-auto'
                : 'hidden'
            } lg:block lg:overflow-visible`}
          >
            <div className="mb-3 flex items-center justify-between lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">Admin Workspace</p>
              <button
                onClick={() => setAdminSidebarOpen(false)}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-100 lg:hidden"
              >
                Close
              </button>
            </div>
            <h1 className="mt-2 font-display text-2xl text-slate-900 dark:text-slate-50">Operations Console</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Dedicated management layout with full controls.</p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-2 dark:bg-slate-800/70">
                <button
                  onClick={() => setAdminTab('overview')}
                  className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    adminTab === 'overview'
                      ? 'bg-white text-slate-900 shadow dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setAdminTab('transactions')}
                  className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    adminTab === 'transactions'
                      ? 'bg-white text-slate-900 shadow dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Transactions
                </button>
                <button
                  onClick={() => setAdminTab('insights')}
                  className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    adminTab === 'insights'
                      ? 'bg-white text-slate-900 shadow dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Insights
                </button>
              </div>

              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Role
                <select
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value)
                    setAdminSidebarOpen(false)
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="viewer">Viewer</option>
                  <option value="admin">Admin</option>
                </select>
              </label>

              <button
                onClick={() => setDarkMode((prev) => !prev)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
              >
                {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              </button>

              <button
                onClick={() => {
                  setShowAddForm((prev) => !prev)
                  setEditId(null)
                }}
                className="w-full rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white"
              >
                {showAddForm ? 'Close Add Form' : 'Add Transaction'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={exportCsv}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-100"
                >
                  CSV
                </button>
                <button
                  onClick={exportJson}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-100"
                >
                  JSON
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-800/70">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Filtered dataset</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">Total records: {adminStats.totalCount}</p>
              <p className="text-sm text-emerald-700 dark:text-emerald-300">Income records: {adminStats.incomeCount}</p>
              <p className="text-sm text-rose-700 dark:text-rose-300">Expense records: {adminStats.expenseCount}</p>
            </div>

            <div className="mt-4 space-y-2">
              <input
                type="text"
                placeholder="Search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">All types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={minAmount}
                  onChange={(event) => setMinAmount(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={maxAmount}
                  onChange={(event) => setMaxAmount(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="date-desc">Newest</option>
                  <option value="date-asc">Oldest</option>
                  <option value="amount-desc">High amount</option>
                  <option value="amount-asc">Low amount</option>
                </select>
                <select
                  value={groupBy}
                  onChange={(event) => setGroupBy(event.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="none">No group</option>
                  <option value="category">Category</option>
                  <option value="month">Month</option>
                </select>
              </div>
              <button
                onClick={clearAdvancedFilters}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-100"
              >
                Reset filters
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {isLoading && (
                <p className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">
                  Loading...
                </p>
              )}
              {isSyncing && (
                <p className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                  Syncing...
                </p>
              )}
              {error && (
                <button
                  onClick={() => setError('')}
                  className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 dark:bg-rose-900/60 dark:text-rose-200"
                >
                  {error}
                </button>
              )}
            </div>

            {showAddForm && (
              <div className="mt-4">
                <TransactionForm
                  onSubmit={async (payload) => {
                    await addTransaction(payload)
                    setShowAddForm(false)
                  }}
                  onCancel={() => setShowAddForm(false)}
                />
              </div>
            )}

            {editingTransaction && (
              <div className="mt-4">
                <h3 className="mb-2 font-display text-lg text-slate-900 dark:text-slate-50">Edit transaction</h3>
                <TransactionForm
                  initialValue={editingTransaction}
                  onSubmit={async (payload) => {
                    await updateTransaction(editId, payload)
                    setEditId(null)
                  }}
                  onCancel={() => setEditId(null)}
                />
              </div>
            )}
          </aside>

          <div className="space-y-6">
            <section className="animate-slide-up rounded-2xl border border-slate-200 bg-white/70 p-6 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/65">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.15em] text-teal-700">Finance Dashboard</p>
                  <h2 className="mt-1 font-display text-3xl text-slate-900 dark:text-slate-50">Admin Command View</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Management-first layout with side controls and editable ledger.</p>
                </div>
                <button
                  onClick={() => setAdminSidebarOpen((prev) => !prev)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xl font-bold leading-none text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 lg:hidden"
                  aria-label="Toggle admin sidebar"
                  title="Menu"
                >
                  ⋮
                </button>
              </div>
            </section>

            {adminTab === 'overview' && (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <SummaryCard title="Total Balance" value={summary.balance} hint="Income - Expenses" tone="neutral" />
                  <SummaryCard title="Income" value={summary.income} hint="All inflows" tone="good" />
                  <SummaryCard title="Expenses" value={summary.expenses} hint="All outflows" tone="danger" />
                </section>

                <section className="grid gap-4 xl:grid-cols-2">
                  <article className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
                    <h2 className="font-display text-xl text-slate-900 dark:text-slate-50">Balance Trend</h2>
                    <TrendChart data={trendData} />
                  </article>
                  <article className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
                    <h2 className="font-display text-xl text-slate-900 dark:text-slate-50">Spending Breakdown</h2>
                    <CategoryChart data={spendingByCategory} />
                  </article>
                </section>
              </>
            )}

            {adminTab === 'transactions' && (
              <section className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
                <h2 className="mb-3 font-display text-xl text-slate-900 dark:text-slate-50">Transactions Ledger</h2>
                <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">Grouped summaries and editable transaction table for admins.</p>
                {groupedTable}
                {transactionsTable}
              </section>
            )}

            {adminTab === 'insights' && <Insights insights={insights} />}
          </div>
        </>
      ) : (
        <div className="space-y-6">
          <section className="animate-slide-up rounded-2xl border border-slate-200 bg-white/70 p-6 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/65">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.15em] text-teal-700">Finance Dashboard</p>
                <h1 className="mt-1 font-display text-3xl text-slate-900 dark:text-slate-50 sm:text-4xl">Viewer Analytics View</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">Clean read-only layout for exploring financial performance.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900/70">
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                    Role
                    <select
                      value={role}
                      onChange={(event) => {
                        setRole(event.target.value)
                        setAdminSidebarOpen(false)
                      }}
                      className="rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="viewer">Viewer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                </div>
                <button
                  onClick={() => setDarkMode((prev) => !prev)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
                >
                  {darkMode ? 'Light mode' : 'Dark mode'}
                </button>
                <button
                  onClick={exportCsv}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
                >
                  Export CSV
                </button>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SummaryCard title="Total Balance" value={summary.balance} hint="Income - Expenses" tone="neutral" />
            <SummaryCard title="Income" value={summary.income} hint="All inflows" tone="good" />
            <SummaryCard title="Expenses" value={summary.expenses} hint="All outflows" tone="danger" />
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
              <h2 className="font-display text-xl text-slate-900 dark:text-slate-50">Balance Trend</h2>
              <TrendChart data={trendData} />
            </article>
            <article className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
              <h2 className="font-display text-xl text-slate-900 dark:text-slate-50">Spending Breakdown</h2>
              <CategoryChart data={spendingByCategory} />
            </article>
          </section>

          <section className="animate-slide-up rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
            <h2 className="mb-3 font-display text-xl text-slate-900 dark:text-slate-50">Transactions</h2>
            <div className="mb-4 grid gap-3 lg:grid-cols-4">
              <input
                type="text"
                placeholder="Search description/category"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="date-desc">Sort: Newest</option>
                <option value="date-asc">Sort: Oldest</option>
                <option value="amount-desc">Sort: Highest amount</option>
                <option value="amount-asc">Sort: Lowest amount</option>
              </select>
            </div>
            {transactionsTable}
          </section>

          <Insights insights={insights} />
        </div>
      )}
    </main>
  )
}

export default App
