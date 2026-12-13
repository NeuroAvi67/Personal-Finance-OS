import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type Account,
  type PaymentMethod,
  type Transaction,
  type TransactionType,
} from '../../types/finance';
import { createTransaction, deleteTransaction } from '../../db/repository';
import { sumExpensesPaise, sumIncomePaise } from '../../engine/calculations';
import { formatINR, rupeesToPaise } from '../../utils/currency';
import { formatDisplayDate, getDateRangeForPreset, todayISO } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';

interface TransactionsViewProps {
  accounts: Account[];
  transactions: Transaction[];
  onOpenModal: (type?: TransactionType, editing?: Transaction | null) => void;
}

type ViewTab = 'all' | 'income' | 'expense' | 'transfer';
type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

const PAGE_SIZE = 15;

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  accounts,
  transactions,
  onOpenModal,
}) => {
  const [activeTab, setActiveTab] = useState<ViewTab>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [page, setPage] = useState(1);

  // Quick-add expense bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickCat, setQuickCat] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [quickAccountId, setQuickAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [quickMethod, setQuickMethod] = useState<PaymentMethod>('UPI');
  const [quickError, setQuickError] = useState('');

  const accountNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const a of accounts) {
      if (a.id != null) map.set(a.id, a.name);
    }
    return map;
  }, [accounts]);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, 'Transfer', 'Savings Goal']);
    return Array.from(set);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minP = minAmount ? rupeesToPaise(Number(minAmount)) : null;
    const maxP = maxAmount ? rupeesToPaise(Number(maxAmount)) : null;

    const result = transactions.filter((tx) => {
      if (activeTab === 'income' && tx.type !== 'income') return false;
      if (activeTab === 'expense' && tx.type !== 'expense') return false;
      if (activeTab === 'transfer' && tx.type !== 'transfer') return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (
        accountFilter !== 'ALL' &&
        tx.accountId !== Number(accountFilter) &&
        tx.toAccountId !== Number(accountFilter)
      ) {
        return false;
      }
      if (methodFilter !== 'ALL' && tx.paymentMethod !== methodFilter) return false;
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;
      if (minP !== null && tx.amountPaise < minP) return false;
      if (maxP !== null && tx.amountPaise > maxP) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.description ?? ''} ${tx.notes ?? ''} ${tx.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'date_desc':
          return b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0);
        case 'date_asc':
          return a.date.localeCompare(b.date) || (a.id ?? 0) - (b.id ?? 0);
        case 'amount_desc':
          return b.amountPaise - a.amountPaise;
        case 'amount_asc':
          return a.amountPaise - b.amountPaise;
      }
    });

    return result;
  }, [
    transactions,
    activeTab,
    search,
    categoryFilter,
    accountFilter,
    methodFilter,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Current month summary
  const monthBounds = useMemo(() => getDateRangeForPreset('this_month'), []);
  const thisMonthTxs = useMemo(
    () => transactions.filter((t) => t.date >= monthBounds.startDate && t.date <= monthBounds.endDate),
    [transactions, monthBounds]
  );
  const monthIncome = useMemo(() => sumIncomePaise(thisMonthTxs), [thisMonthTxs]);
  const monthExpenses = useMemo(() => sumExpensesPaise(thisMonthTxs), [thisMonthTxs]);

  const handleQuickExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError('');
    const targetAccId = quickAccountId || accounts[0]?.id;
    if (!targetAccId) {
      setQuickError('Create an account first before logging an expense.');
      return;
    }
    const val = Number(quickAmount);
    if (!quickTitle.trim() || !Number.isFinite(val) || val <= 0) {
      setQuickError('Enter a valid expense title and amount > ₹0.');
      return;
    }
    try {
      await createTransaction({
        type: 'expense',
        title: quickTitle.trim(),
        amountPaise: rupeesToPaise(val),
        category: quickCat,
        date: todayISO(),
        accountId: targetAccId,
        paymentMethod: quickMethod,
        submissionKey: `quick-${Date.now()}-${Math.random()}`,
      });
      setQuickTitle('');
      setQuickAmount('');
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Unable to save quick expense.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setAccountFilter('ALL');
    setMethodFilter('ALL');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs & Summary Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          role="tablist"
          aria-label="Ledger sections"
        >
          {(
            [
              { id: 'all', label: 'All Transactions' },
              { id: 'income', label: 'Income Manager' },
              { id: 'expense', label: 'Expense Manager' },
              { id: 'transfer', label: 'Transfers' },
            ] as { id: ViewTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => {
                setActiveTab(t.id);
                setCategoryFilter('ALL');
                setPage(1);
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="text-[var(--text-muted)]">
            This Month Income:{' '}
            <span className="font-mono font-semibold text-emerald-500 tabular-nums">
              {formatINR(monthIncome)}
            </span>
          </div>
          <div className="text-[var(--text-muted)]">
            This Month Expenses:{' '}
            <span className="font-mono font-semibold text-red-500 tabular-nums">
              {formatINR(monthExpenses)}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenModal(
                activeTab === 'income'
                  ? 'income'
                  : activeTab === 'transfer'
                  ? 'transfer'
                  : 'expense'
              )
            }
            className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeTab === 'income'
                ? 'Add Income'
                : activeTab === 'transfer'
                ? 'Add Transfer'
                : 'Add Expense'}
            </span>
          </button>
        </div>
      </div>

      {/* Quick-Add Expense Bar */}
      {accounts.length > 0 && activeTab !== 'income' && activeTab !== 'transfer' && (
        <form
          onSubmit={handleQuickExpense}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Quick-Add Expense
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              Logs directly for today ({formatDisplayDate(todayISO())})
            </span>
          </div>
          {quickError && (
            <p className="text-xs text-red-500 mb-2" role="alert">
              {quickError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="text"
              aria-label="Quick expense title"
              placeholder="Expense title (e.g. Lunch)"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="lg:col-span-2 min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
            />
            <input
              type="number"
              min="0.01"
              step="0.01"
              aria-label="Quick expense amount in INR"
              placeholder="Amount (₹)"
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
            />
            <select
              aria-label="Quick expense category"
              value={quickCat}
              onChange={(e) => setQuickCat(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Quick expense payment method"
              value={quickMethod}
              onChange={(e) => setQuickMethod(e.target.value as PaymentMethod)}
              className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                aria-label="Quick expense account"
                value={quickAccountId || accounts[0]?.id}
                onChange={(e) => setQuickAccountId(Number(e.target.value))}
                className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search transactions"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, category, notes..."
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="ALL">All Categories</option>
            {(activeTab === 'income'
              ? INCOME_CATEGORIES
              : activeTab === 'expense'
              ? EXPENSE_CATEGORIES
              : allCategories
            ).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(e) => {
              setAccountFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="ALL">All Accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="ALL">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-center">
          <input
            type="date"
            aria-label="Filter start date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
          />
          <input
            type="date"
            aria-label="Filter end date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
          />
          <input
            type="number"
            min="0"
            aria-label="Minimum amount in INR"
            placeholder="Min ₹"
            value={minAmount}
            onChange={(e) => {
              setMinAmount(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum amount in INR"
            placeholder="Max ₹"
            value={maxAmount}
            onChange={(e) => {
              setMaxAmount(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
          />
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <select
              aria-label="Sort transactions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Amount: High to Low</option>
              <option value="amount_asc">Amount: Low to High</option>
            </select>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[38px] px-3 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Transaction Table / List */}
      {paginated.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No matching transactions"
          description="No transactions matched your current filters, or you haven't logged any entries yet."
          actionLabel="Record Transaction"
          onAction={() => onOpenModal(activeTab === 'income' ? 'income' : 'expense')}
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-surface-subtle)]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
                {paginated.map((tx) => {
                  const isInc = tx.type === 'income';
                  const isExp = tx.type === 'expense';
                  const accLabel =
                    tx.type === 'transfer'
                      ? `${accountNameMap.get(tx.accountId) || 'Source'} → ${
                          accountNameMap.get(tx.toAccountId ?? 0) || 'Dest'
                        }`
                      : accountNameMap.get(tx.accountId) || 'Account';

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[var(--bg-surface-hover)] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <div className="flex items-center gap-2">
                          {isInc ? (
                            <ArrowDownLeft className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : isExp ? (
                            <ArrowUpRight className="w-4 h-4 text-red-500 shrink-0" />
                          ) : (
                            <ArrowLeftRight className="w-4 h-4 text-sky-500 shrink-0" />
                          )}
                          <span className="font-medium text-[var(--text-primary)]">
                            {tx.title}
                          </span>
                        </div>
                        {(tx.description || tx.notes) && (
                          <div className="text-xs text-[var(--text-muted)] mt-0.5 pl-6 truncate max-w-xs">
                            {tx.description || tx.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {accLabel}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isInc
                            ? 'text-emerald-500'
                            : isExp
                            ? 'text-red-500'
                            : 'text-sky-500'
                        }`}
                      >
                        {isInc ? '+' : isExp ? '-' : ''}
                        {formatINR(tx.amountPaise)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenModal(tx.type, tx)}
                            aria-label={`Edit '${tx.title}'`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => tx.id != null && deleteTransaction(tx.id)}
                            aria-label={`Delete '${tx.title}'`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} records
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
