import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  Landmark,
  PieChart,
  Plus,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  Account,
  AppRoute,
  Budget,
  DateRangePreset,
  NetWorthItem,
  RecurringPayment,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../../types/finance';
import {
  calculateDashboardMetrics,
  calculateGoalProgress,
  filterTransactionsByDateRange,
} from '../../engine/calculations';
import {
  buildDailySpendingSeries,
  buildIncomeVsExpenseMonthlySeries,
} from '../../engine/analytics';
import { formatINR, formatINRCompact } from '../../utils/currency';
import { formatDisplayDate, getDateRangeForPreset, todayISO } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';

interface DashboardViewProps {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  recurringPayments: RecurringPayment[];
  netWorthItems: NetWorthItem[];
  onOpenQuickAdd: (type?: TransactionType) => void;
  onNavigate: (route: AppRoute) => void;
}

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This week' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'this_year', label: 'This year' },
  { id: 'custom', label: 'Custom' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  transactions,
  budgets,
  goals,
  recurringPayments,
  netWorthItems,
  onOpenQuickAdd,
  onNavigate,
}) => {
  const [preset, setPreset] = useState<DateRangePreset>('this_month');
  const [customStart, setCustomStart] = useState(todayISO().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(todayISO());

  const { startDate, endDate } = useMemo(
    () => getDateRangeForPreset(preset, new Date(), customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const metrics = useMemo(
    () =>
      calculateDashboardMetrics({
        accounts,
        transactions,
        budgets,
        goals,
        netWorthItems,
        startDate,
        endDate,
      }),
    [accounts, transactions, budgets, goals, netWorthItems, startDate, endDate]
  );

  const periodTransactions = useMemo(
    () => filterTransactionsByDateRange(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const recentTransactions = useMemo(
    () => periodTransactions.slice(0, 6),
    [periodTransactions]
  );

  const upcomingPayments = useMemo(
    () =>
      recurringPayments
        .filter((p) => p.active)
        .sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))
        .slice(0, 5),
    [recurringPayments]
  );

  const dailySeries = useMemo(
    () => buildDailySpendingSeries(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const monthlyOverview = useMemo(
    () => buildIncomeVsExpenseMonthlySeries(transactions, 6),
    [transactions]
  );

  const accountNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const acc of accounts) {
      if (acc.id != null) map.set(acc.id, acc.name);
    }
    return map;
  }, [accounts]);

  const isBrandNewUser = accounts.length === 0 && transactions.length === 0;

  if (isBrandNewUser) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
          <p className="text-xs font-medium text-emerald-500">
            My Finance OS · Private Local Command Centre
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1.5">
            Take Control of Every Rupee
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1.5 max-w-2xl leading-relaxed">
            Your ledger starts clean. Everything you record stays exclusively inside your browser&apos;s IndexedDB storage—no login, no cloud sync, and no external servers.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mt-4 sm:mt-6">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3.5 sm:p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Step 1</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                Create an Account
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Add your Savings, UPI, or Cash account with its current opening balance.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3.5 sm:p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Step 2</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                Log Income or Expense
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Record your first salary or daily expense to unlock real-time INR analytics.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3.5 sm:p-4">
              <div className="text-xs font-medium text-[var(--text-muted)]">Step 3</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                Set Budgets & Goals
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Track category limits, savings milestones, recurring bills, and net worth.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <Landmark className="w-4 h-4" />
              <span>Create First Account</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('expense')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Transaction</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Date-Range Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Showing financial telemetry · {formatDisplayDate(startDate)} – {formatDisplayDate(endDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
            role="group"
            aria-label="Dashboard date range"
          >
            {PRESETS.map((p) => {
              const active = preset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Custom start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
              />
              <span className="text-xs text-[var(--text-muted)]">to</span>
              <input
                type="date"
                aria-label="Custom end date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-mono text-[var(--text-primary)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Primary KPI Grid (8 core financial indicators) */}
      <section aria-label="Key Financial Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Available Balance</span>
            <Landmark className="w-4 h-4 text-sky-500" />
          </div>
          <div
            data-testid="metric-available-balance"
            className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums"
          >
            {formatINR(metrics.totalAvailableBalancePaise)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Across {accounts.length} account{accounts.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Income</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div
            data-testid="metric-total-income"
            className="mt-2 font-mono text-2xl font-bold text-emerald-500 tabular-nums"
          >
            {formatINR(metrics.totalIncomePaise)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            In selected range
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Expenses</span>
            <ArrowUpRight className="w-4 h-4 text-red-500" />
          </div>
          <div
            data-testid="metric-total-expenses"
            className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums"
          >
            {formatINR(metrics.totalExpensesPaise)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Excludes transfers & goal saves
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Net Worth</span>
            <Wallet className="w-4 h-4 text-sky-500" />
          </div>
          <div
            data-testid="metric-net-worth"
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              metrics.netWorthPaise >= 0 ? 'text-[var(--text-primary)]' : 'text-red-500'
            }`}
          >
            {formatINR(metrics.netWorthPaise)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Assets {formatINRCompact(metrics.totalAssetsPaise)} · Debt {formatINRCompact(metrics.totalLiabilitiesPaise)}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Savings</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div
            data-testid="metric-total-savings"
            className={`mt-2 font-mono text-xl font-bold tabular-nums ${
              metrics.netPeriodSavingsPaise >= 0 ? 'text-emerald-500' : 'text-red-500'
            }`}
          >
            {formatINR(metrics.netPeriodSavingsPaise)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Goal reserves: {formatINR(metrics.totalGoalSavingsPaise)}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Savings Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div
            data-testid="metric-savings-rate"
            className={`mt-2 font-mono text-xl font-bold tabular-nums ${
              metrics.savingsRatePercent >= 20
                ? 'text-emerald-500'
                : metrics.savingsRatePercent >= 0
                ? 'text-amber-500'
                : 'text-red-500'
            }`}
          >
            {metrics.savingsRatePercent}%
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            {metrics.totalIncomePaise > 0
              ? 'Net savings / total income'
              : 'Record income to compute rate'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Budget Remaining</span>
            <PieChart className="w-4 h-4 text-amber-500" />
          </div>
          <div
            data-testid="metric-budget-remaining"
            className={`mt-2 font-mono text-xl font-bold tabular-nums ${
              !metrics.hasMonthlyBudget
                ? 'text-[var(--text-muted)]'
                : metrics.monthlyBudgetRemainingPaise < 0
                ? 'text-red-500'
                : 'text-emerald-500'
            }`}
          >
            {metrics.hasMonthlyBudget
              ? formatINR(metrics.monthlyBudgetRemainingPaise)
              : 'No Budget'}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            {metrics.hasMonthlyBudget
              ? `${formatINR(metrics.monthlyBudgetSpentPaise)} of ${formatINR(metrics.monthlyBudgetLimitPaise)} spent`
              : 'Create a monthly budget in Budgets'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Savings Goals</span>
            <Target className="w-4 h-4 text-sky-500" />
          </div>
          <div
            data-testid="metric-active-goals"
            className="mt-2 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums"
          >
            {metrics.activeSavingsGoalsCount}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            {goals.length} total goal{goals.length === 1 ? '' : 's'} tracked
          </div>
        </div>
      </section>

      {/* Spending Trends & Financial Overview Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Spending Trends
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Daily expense velocity across selected range
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-emerald-500 hover:text-emerald-400"
            >
              Open Analytics →
            </button>
          </div>
          {dailySeries.some((d) => d.expenses > 0 || d.income > 0) ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <defs>
                    <linearGradient id="dashSpendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatINRCompact(v * 100)}
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => formatINR(Number(val) * 100)}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#dashSpendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              No spending entries recorded in this date window yet.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Financial Overview (6 Months)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Monthly income compared with expenses
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-sky-500 hover:text-sky-400"
            >
              Monthly Report →
            </button>
          </div>
          {monthlyOverview.some((m) => m.income > 0 || m.expenses > 0) ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyOverview}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => formatINRCompact(v * 100)}
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => formatINR(Number(val) * 100)}
                  />
                  <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Add income or expense entries to plot your 6-month overview.
            </div>
          )}
        </div>
      </section>

      {/* Bottom Operational Panels: Recent Transactions, Upcoming Payments, Active Goals */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-emerald-500 hover:text-emerald-400"
            >
              View All →
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title="No transactions in this period"
              description="Record an income, expense, or transfer to see your ledger update in real time."
              actionLabel="Add Transaction"
              onAction={() => onOpenQuickAdd('expense')}
            />
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {recentTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const isExpense = tx.type === 'expense';
                const accName = accountNameMap.get(tx.accountId) || 'Account';
                return (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {tx.title}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5 truncate">
                        <span>{tx.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{accName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{formatDisplayDate(tx.date)}</span>
                      </div>
                    </div>
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        isIncome
                          ? 'text-emerald-500'
                          : isExpense
                          ? 'text-red-500'
                          : 'text-sky-500'
                      }`}
                    >
                      {isIncome ? '+' : isExpense ? '-' : ''}
                      {formatINR(tx.amountPaise)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Payments & Active Goals Snapshot */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-sky-500" />
                <span>Upcoming Payments</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('recurring')}
                className="text-xs font-medium text-emerald-500 hover:text-emerald-400"
              >
                Manage →
              </button>
            </div>
            {upcomingPayments.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">
                No recurring subscriptions or bills scheduled yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {upcomingPayments.map((p) => {
                  const overdue = p.nextPaymentDate < todayISO();
                  return (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          <span className={overdue ? 'text-red-500 font-medium' : ''}>
                            {overdue ? 'Overdue · ' : 'Due · '}
                            {formatDisplayDate(p.nextPaymentDate)}
                          </span>
                          {' · '}
                          <span className="capitalize">{p.frequency}</span>
                        </div>
                      </div>
                      <div className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                        {formatINR(p.amountPaise)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" />
                <span>Savings Goals</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-emerald-500 hover:text-emerald-400"
              >
                View All →
              </button>
            </div>
            {goals.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">
                Create savings goals to track milestones and projected completion dates.
              </p>
            ) : (
              <div className="space-y-3">
                {goals.slice(0, 3).map((g) => {
                  const prog = calculateGoalProgress(g, transactions);
                  return (
                    <div key={g.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[var(--text-primary)] truncate">
                          {g.name}
                        </span>
                        <span className="font-mono text-[var(--text-muted)] tabular-nums">
                          {prog.percentCompleted}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${prog.percentCompleted}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
