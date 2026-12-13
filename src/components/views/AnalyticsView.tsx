import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addMonths, format, startOfMonth, subMonths } from 'date-fns';
import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  Budget,
  DateRangePreset,
  NetWorthSnapshot,
  SavingsGoal,
  Transaction,
} from '../../types/finance';
import {
  buildBudgetPerformanceSeries,
  buildDailySpendingSeries,
  buildExpenseDistribution,
  buildIncomeVsExpenseMonthlySeries,
  buildIncomeVsExpenseWeeklySeries,
  buildNetWorthSeries,
  buildPaymentMethodDistribution,
  buildSavingsGoalChartSeries,
  buildSpendingHeatmap,
} from '../../engine/analytics';
import { filterTransactionsByDateRange } from '../../engine/calculations';
import { formatINR, formatINRCompact } from '../../utils/currency';
import { formatDisplayDate, getDateRangeForPreset, todayISO } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';

interface AnalyticsViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  snapshots: NetWorthSnapshot[];
  onQuickAdd: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  transactions,
  budgets,
  goals,
  snapshots,
  onQuickAdd,
}) => {
  const [preset, setPreset] = useState<DateRangePreset>('this_month');
  const [customStart, setCustomStart] = useState(todayISO().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(todayISO());
  const [compareMode, setCompareMode] = useState<'monthly' | 'weekly'>('monthly');
  const [heatmapMonth, setHeatmapMonth] = useState(() => startOfMonth(new Date()));

  const { startDate, endDate } = useMemo(
    () => getDateRangeForPreset(preset, new Date(), customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const scopedTransactions = useMemo(
    () => filterTransactionsByDateRange(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const incomeVsExpenseSeries = useMemo(
    () =>
      compareMode === 'monthly'
        ? buildIncomeVsExpenseMonthlySeries(transactions, 6)
        : buildIncomeVsExpenseWeeklySeries(transactions, 8),
    [transactions, compareMode]
  );

  const monthlyCashFlow = useMemo(
    () => buildIncomeVsExpenseMonthlySeries(transactions, 6),
    [transactions]
  );

  const expenseDistribution = useMemo(
    () => buildExpenseDistribution(scopedTransactions),
    [scopedTransactions]
  );

  const paymentMethodDist = useMemo(
    () => buildPaymentMethodDistribution(scopedTransactions),
    [scopedTransactions]
  );

  const dailySpending = useMemo(
    () => buildDailySpendingSeries(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const budgetPerf = useMemo(
    () => buildBudgetPerformanceSeries(budgets, transactions),
    [budgets, transactions]
  );

  const netWorthSeries = useMemo(() => buildNetWorthSeries(snapshots), [snapshots]);

  const goalSeries = useMemo(
    () => buildSavingsGoalChartSeries(goals, transactions),
    [goals, transactions]
  );

  const heatmapDays = useMemo(
    () => buildSpendingHeatmap(transactions, heatmapMonth),
    [transactions, heatmapMonth]
  );

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-hairline)',
    borderRadius: '12px',
    fontSize: '12px',
  };

  if (transactions.length === 0 && budgets.length === 0 && goals.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No financial data to visualise yet"
        description="Once you record income, expenses, budgets, or savings goals, all 10 interactive analytics visualisations will populate automatically."
        actionLabel="Record First Transaction"
        onAction={onQuickAdd}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Analytics Date Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-muted)]">
          Distribution & daily charts scoped to {formatDisplayDate(startDate)} –{' '}
          {formatDisplayDate(endDate)}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            {(
              [
                { id: 'this_week', label: 'This Week' },
                { id: 'this_month', label: 'This Month' },
                { id: 'last_month', label: 'Last Month' },
                { id: 'this_year', label: 'This Year' },
                { id: 'custom', label: 'Custom' },
              ] as { id: DateRangePreset; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  preset === p.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Analytics start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-mono"
              />
              <input
                type="date"
                aria-label="Analytics end date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-mono"
              />
            </div>
          )}
        </div>
      </div>

      {/* 1 & 2: Income vs Expenses Line + Expense Distribution Doughnut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                1. Income vs Expenses
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {compareMode === 'monthly' ? '6-month comparison' : '8-week comparison'}
              </p>
            </div>
            <div className="flex p-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setCompareMode('weekly')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                  compareMode === 'weekly'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('monthly')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                  compareMode === 'monthly'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={incomeVsExpenseSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="income" name="Income" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#EF4444" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              2. Expense Distribution
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Category-wise breakdown</p>
          </div>
          {expenseDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[var(--text-muted)]">
              No expenses in selected date range.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseDistribution}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {expenseDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {expenseDistribution.map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="text-[var(--text-secondary)] truncate">{c.name}</span>
                    </div>
                    <span className="font-mono text-[var(--text-primary)] tabular-nums shrink-0">
                      {c.percent}% · {formatINR(c.paise)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3 & 4: Savings Trend Line + Monthly Cash Flow Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">3. Savings Trend</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Historical monthly net savings (Income − Expenses)
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyCashFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">4. Monthly Cash Flow</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Inflows vs outflows across recent months
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCashFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#38BDF8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5 & 6: Daily Spending Area + Budget Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">5. Daily Spending</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Daily expense pulse in range</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySpending}>
                <defs>
                  <linearGradient id="dailyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                <Area type="monotone" dataKey="expenses" name="Daily Expense" stroke="#10B981" fill="url(#dailyAreaGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            6. Budget Performance
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Planned budget vs actual spending</p>
          {budgetPerf.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Create budgets in the Budgets view to visualise performance.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetPerf}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="budget" name="Budget Limit" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name="Actual Spent" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 7 & 8: Net Worth Trend + Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">7. Net Worth Trend</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Historical Assets − Liabilities</p>
          {netWorthSeries.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Net worth snapshots begin once an account or asset is added.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={netWorthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={64} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                  <Line type="monotone" dataKey="netWorth" name="Net Worth" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            8. Payment Method Distribution
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Expense split across UPI, Cards, Cash & Transfers
          </p>
          {paymentMethodDist.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              No payment method breakdown in selected date range.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={paymentMethodDist} dataKey="value" nameKey="name" outerRadius={82}>
                      {paymentMethodDist.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {paymentMethodDist.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="text-[var(--text-secondary)]">{m.name}</span>
                    </div>
                    <span className="font-mono text-[var(--text-primary)] tabular-nums">
                      {m.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 9 & 10: Spending Heatmap + Savings Goals Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                9. Spending Heatmap
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Daily intensity for {format(heatmapMonth, 'MMMM yyyy')}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous heatmap month"
                onClick={() => setHeatmapMonth((m) => subMonths(m, 1))}
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next heatmap month"
                onClick={() => setHeatmapMonth((m) => addMonths(m, 1))}
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {heatmapDays.map((day) => {
              const bgClass =
                day.level === 4
                  ? 'bg-emerald-500 text-white'
                  : day.level === 3
                  ? 'bg-emerald-500/70 text-white'
                  : day.level === 2
                  ? 'bg-emerald-500/40 text-[var(--text-primary)]'
                  : day.level === 1
                  ? 'bg-emerald-500/20 text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]';
              return (
                <div
                  key={day.date}
                  title={`${formatDisplayDate(day.date)}: ${formatINR(day.amountPaise)}`}
                  className={`rounded-lg p-2 text-center border border-[var(--border-hairline)] ${bgClass}`}
                >
                  <div className="font-mono text-[11px] font-semibold">
                    {day.date.slice(8)}
                  </div>
                  <div className="font-mono text-[9px] truncate mt-0.5">
                    {day.amountPaise > 0 ? formatINRCompact(day.amountPaise) : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            10. Savings Goals Completion
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Saved vs remaining per goal</p>
          {goalSeries.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Create savings goals to track completion charts.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={goalSeries} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: unknown) => formatINR(Number(v) * 100)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="saved" name="Saved" stackId="g" fill="#10B981" />
                  <Bar dataKey="remaining" name="Remaining" stackId="g" fill="#334155" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
