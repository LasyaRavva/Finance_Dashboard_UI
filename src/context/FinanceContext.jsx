/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createTransaction, editTransaction, fetchTransactions } from '../api/mockFinanceApi'

const FinanceContext = createContext(null)

const STORAGE_KEY = 'finance-dashboard-state-v1'

function readPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function groupMonthlyBalance(transactions) {
  const monthMap = new Map()

  transactions.forEach((item) => {
    const key = item.date.slice(0, 7)
    const previous = monthMap.get(key) ?? 0
    const signedAmount = item.type === 'income' ? item.amount : -item.amount
    monthMap.set(key, previous + signedAmount)
  })

  const sorted = [...monthMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  let runningBalance = 0

  return sorted.map(([month, net]) => {
    runningBalance += net
    return { month, balance: runningBalance }
  })
}

function buildSpendingByCategory(transactions) {
  const categoryMap = new Map()

  transactions
    .filter((item) => item.type === 'expense')
    .forEach((item) => {
      const previous = categoryMap.get(item.category) ?? 0
      categoryMap.set(item.category, previous + item.amount)
    })

  return [...categoryMap.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function FinanceProvider({ children }) {
  const [persisted] = useState(() => readPersistedState())
  const hasPersistedTransactions = Array.isArray(persisted?.transactions)

  const [role, setRole] = useState(persisted?.role ?? 'viewer')
  const [darkMode, setDarkMode] = useState(persisted?.darkMode ?? false)
  const [transactions, setTransactions] = useState(hasPersistedTransactions ? persisted.transactions : [])
  const [isLoading, setIsLoading] = useState(!hasPersistedTransactions)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [groupBy, setGroupBy] = useState('none')
  const [sortBy, setSortBy] = useState('date-desc')

  useEffect(() => {
    let isMounted = true

    async function loadTransactions() {
      if (hasPersistedTransactions) {
        return
      }

      setIsLoading(true)
      setError('')

      try {
        const data = await fetchTransactions()
        if (isMounted) {
          setTransactions(data)
        }
      } catch {
        if (isMounted) {
          setError('Unable to load data from mock API.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadTransactions()

    return () => {
      isMounted = false
    }
  }, [hasPersistedTransactions])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        role,
        darkMode,
        transactions,
      }),
    )
  }, [role, darkMode, transactions])

  const categories = useMemo(
    () => [...new Set(transactions.map((item) => item.category))].sort((a, b) => a.localeCompare(b)),
    [transactions],
  )

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    const result = transactions.filter((item) => {
      const matchesSearch =
        !normalizedSearch ||
        item.description.toLowerCase().includes(normalizedSearch) ||
        item.category.toLowerCase().includes(normalizedSearch)
      const matchesType = typeFilter === 'all' || item.type === typeFilter
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      const matchesFromDate = !fromDate || item.date >= fromDate
      const matchesToDate = !toDate || item.date <= toDate
      const matchesMinAmount = minAmount === '' || item.amount >= Number(minAmount)
      const matchesMaxAmount = maxAmount === '' || item.amount <= Number(maxAmount)

      return (
        matchesSearch &&
        matchesType &&
        matchesCategory &&
        matchesFromDate &&
        matchesToDate &&
        matchesMinAmount &&
        matchesMaxAmount
      )
    })

    const sorted = [...result]
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'amount-asc':
          return a.amount - b.amount
        case 'amount-desc':
          return b.amount - a.amount
        case 'date-asc':
          return a.date.localeCompare(b.date)
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date)
      }
    })

    return sorted
  }, [transactions, search, typeFilter, categoryFilter, fromDate, toDate, minAmount, maxAmount, sortBy])

  const groupedTransactions = useMemo(() => {
    if (groupBy === 'none') {
      return []
    }

    const groups = new Map()

    filteredTransactions.forEach((item) => {
      const key = groupBy === 'month' ? item.date.slice(0, 7) : item.category
      const existing = groups.get(key) ?? { key, count: 0, income: 0, expense: 0 }
      existing.count += 1
      if (item.type === 'income') {
        existing.income += item.amount
      } else {
        existing.expense += item.amount
      }
      groups.set(key, existing)
    })

    return [...groups.values()]
      .map((group) => ({
        ...group,
        net: group.income - group.expense,
      }))
      .sort((a, b) => a.key.localeCompare(b.key))
  }, [filteredTransactions, groupBy])

  const summary = useMemo(() => {
    const income = transactions
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0)
    const expenses = transactions
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0)

    return {
      income,
      expenses,
      balance: income - expenses,
    }
  }, [transactions])

  const trendData = useMemo(() => groupMonthlyBalance(transactions), [transactions])

  const spendingByCategory = useMemo(() => buildSpendingByCategory(transactions), [transactions])

  const insights = useMemo(() => {
    const highestSpending = spendingByCategory[0]

    const expensesByMonth = new Map()
    transactions
      .filter((item) => item.type === 'expense')
      .forEach((item) => {
        const monthKey = item.date.slice(0, 7)
        expensesByMonth.set(monthKey, (expensesByMonth.get(monthKey) ?? 0) + item.amount)
      })

    const monthKeys = [...expensesByMonth.keys()].sort((a, b) => a.localeCompare(b))
    const latestMonth = monthKeys[monthKeys.length - 1]
    const previousMonth = monthKeys[monthKeys.length - 2]
    const latestExpense = latestMonth ? expensesByMonth.get(latestMonth) : 0
    const previousExpense = previousMonth ? expensesByMonth.get(previousMonth) : 0
    const delta = latestExpense - previousExpense

    const topIncomeSource = transactions
      .filter((item) => item.type === 'income')
      .reduce(
        (acc, item) => {
          acc[item.category] = (acc[item.category] ?? 0) + item.amount
          return acc
        },
        {},
      )

    const topIncomeEntry = Object.entries(topIncomeSource)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)[0]

    return {
      highestSpending,
      monthlyComparison: {
        latestMonth,
        previousMonth,
        latestExpense,
        previousExpense,
        delta,
      },
      topIncomeEntry,
    }
  }, [transactions, spendingByCategory])

  async function addTransaction(input) {
    const nextId = transactions.length ? Math.max(...transactions.map((item) => item.id)) + 1 : 1
    const nextTransaction = { ...input, id: nextId, amount: Number(input.amount) }
    setTransactions((prev) => [...prev, nextTransaction])
    setError('')
    setIsSyncing(true)
    try {
      await createTransaction(nextTransaction)
    } catch {
      setError('Unable to save transaction to mock API.')
    } finally {
      setIsSyncing(false)
    }
  }

  async function updateTransaction(id, patch) {
    const updatedTransaction = { ...patch, id, amount: Number(patch.amount) }

    setTransactions((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              amount: Number(patch.amount),
            }
          : item,
      ),
    )

    setError('')
    setIsSyncing(true)
    try {
      await editTransaction(updatedTransaction)
    } catch {
      setError('Unable to update transaction in mock API.')
    } finally {
      setIsSyncing(false)
    }
  }

  function clearAdvancedFilters() {
    setFromDate('')
    setToDate('')
    setMinAmount('')
    setMaxAmount('')
    setGroupBy('none')
  }

  const value = {
    role,
    setRole,
    darkMode,
    setDarkMode,
    isLoading,
    isSyncing,
    error,
    setError,
    transactions,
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
  }

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

export function useFinance() {
  const context = useContext(FinanceContext)
  if (!context) {
    throw new Error('useFinance must be used within FinanceProvider')
  }
  return context
}
