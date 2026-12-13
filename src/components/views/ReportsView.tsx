import React, { useMemo, useState } from 'react';
import { addMonths, addWeeks, format, subMonths, subWeeks } from 'date-fns';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import type { Budget, Transaction } from '../../types/finance';
import {
  calculateMonthlyAnalytics,
  calculateWeeklyAnalytics,
} from '../../engine/calculations';
import { formatINR } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';

interface ReportsViewProps {
  transactions: Transaction[];
  budgets: Budget[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ transactions, budgets }) => {
  const [tab, setTab] = useState<'weekly' | 'monthly'>('weekly');
  const [weekRef, setWeekRef] = useState(() => new Date());
  const [monthRef, setMonthRef] = useState(() => new Date());

  const weekly = useMemo(
    () => calculateWeeklyAnalytics(transactions, budgets, weekRef),
    [transactions, budgets, weekRef]
  );

  const monthly = useMemo(
    () => calculateMonthlyAnalytics(transactions, budgets, monthRef),
    [transactions, budgets, monthRef]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] self-start"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'weekly'}
            onClick={() => setTab('weekly')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium transition-colors ${
              tab === 'weekly'
                ? 'bg-emerald-600 text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Weekly Analytics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'monthly'}
            onClick={() => setTab('monthly')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium transition-colors ${
              tab === 'monthly'
                ? 'bg-emerald-600 text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Monthly Analytics
          </button>
        </div>

        {tab === 'weekly' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekRef((d) => subWeeks(d, 1))}
              aria-label="Previous week"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-xs text-[var(--text-primary)] px-2">
              {formatDisplayDate(weekly.startDate)} – {formatDisplayDate(weekly.endDate)}
            </span>
            <button
              type="button"
              onClick={() => setWeekRef((d) => addWeeks(d, 1))}
              aria-label="Next week"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMonthRef((d) => subMonths(d, 1))}
              aria-label="Previous month"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-display font-semibold text-sm text-[var(--text-primary)] px-2 min-w-[120px] text-center">
              {format(monthRef, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setMonthRef((d) => addMonths(d, 1))}
              aria-label="Next month"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {tab === 'weekly' ? (
        <div className="space-y-6">
          {/* Weekly Summary Banner */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Weekly Performance Summary
              </h2>
              <p
                className={`text-sm mt-1 font-medium ${
                  weekly.expenseChangePercent == null
                    ? 'text-[var(--text-secondary)]'
                    : weekly.expenseChangePercent < 0
                    ? 'text-emerald-500'
                    : weekly.expenseChangePercent > 0
                    ? 'text-red-500'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {weekly.summaryText}
              </p>
              {weekly.hasPreviousWeekData && (
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Prior week ({formatDisplayDate(weekly.prevStartDate)} –{' '}
                  {formatDisplayDate(weekly.prevEndDate)}): Expenses{' '}
                  {formatINR(weekly.prevWeekExpensesPaise)} · Income{' '}
                  {formatINR(weekly.prevWeekIncomePaise)}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Total Weekly Income</div>
              <div className="font-mono text-xl font-bold text-emerald-500 tabular-nums mt-1">
                {formatINR(weekly.totalIncomePaise)}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Total Weekly Expenses</div>
              <div className="font-mono text-xl font-bold text-red-500 tabular-nums mt-1">
                {formatINR(weekly.totalExpensesPaise)}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Weekly Savings</div>
              <div
                className={`font-mono text-xl font-bold tabular-nums mt-1 ${
                  weekly.weeklySavingsPaise >= 0 ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {formatINR(weekly.weeklySavingsPaise)}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Average Daily Spending</div>
              <div className="font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
                {formatINR(weekly.averageDailySpendingPaise)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Highest Spending Day</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                {weekly.highestSpendingDay
                  ? `${formatDisplayDate(weekly.highestSpendingDay.date)} (${formatINR(
                      weekly.highestSpendingDay.amountPaise
                    )})`
                  : 'No expenses'}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Most Expensive Category</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                {weekly.mostExpensiveCategory
                  ? `${weekly.mostExpensiveCategory.category} (${formatINR(
                      weekly.mostExpensiveCategory.amountPaise
                    )})`
                  : 'No expenses'}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Transactions Logged</div>
              <div className="font-mono text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
                {weekly.transactionCount}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Weekly Budget Utilisation</div>
              <div className="font-mono text-lg font-bold text-[var(--text-primary)] mt-1 tabular-nums">
                {weekly.weeklyBudgetUtilisationPercent !== null
                  ? `${weekly.weeklyBudgetUtilisationPercent}%`
                  : 'No weekly budget'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Monthly Income</div>
              <div className="font-mono text-xl font-bold text-emerald-500 tabular-nums mt-1">
                {formatINR(monthly.totalIncomePaise)}
              </div>
              {monthly.incomeChangePercent !== null && (
                <div
                  className={`text-xs mt-1 ${
                    monthly.incomeChangePercent >= 0 ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  {monthly.incomeChangePercent >= 0 ? '+' : ''}
                  {monthly.incomeChangePercent}% vs previous month
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Monthly Expenses</div>
              <div className="font-mono text-xl font-bold text-red-500 tabular-nums mt-1">
                {formatINR(monthly.totalExpensesPaise)}
              </div>
              {monthly.expenseChangePercent !== null && (
                <div
                  className={`text-xs mt-1 ${
                    monthly.expenseChangePercent <= 0 ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  {monthly.expenseChangePercent > 0 ? '+' : ''}
                  {monthly.expenseChangePercent}% vs previous month
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Monthly Savings & Rate</div>
              <div
                className={`font-mono text-xl font-bold tabular-nums mt-1 ${
                  monthly.monthlySavingsPaise >= 0 ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {formatINR(monthly.monthlySavingsPaise)}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1">
                Savings Rate: {monthly.savingsRatePercent}%
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Avg Daily & Goal Contrib</div>
              <div className="font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
                {formatINR(monthly.averageDailyExpensePaise)} / day
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1">
                Goal Contributions: {formatINR(monthly.goalContributionsPaise)}
              </div>
            </div>
          </div>

          {/* Year-over-Year & Highest Expense */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Highest Single Expense
              </h3>
              {monthly.highestExpense ? (
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {monthly.highestExpense.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {monthly.highestExpense.category} ·{' '}
                      {formatDisplayDate(monthly.highestExpense.date)}
                    </div>
                  </div>
                  <div className="font-mono text-base font-bold text-red-500 tabular-nums">
                    {formatINR(monthly.highestExpense.amountPaise)}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] mt-2">
                  No expenses logged for this month.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Year-over-Year Comparison
              </h3>
              {monthly.hasPreviousYearData ? (
                <div className="mt-2 text-xs text-[var(--text-secondary)] space-y-1">
                  <div>
                    Same month last year: Income{' '}
                    <span className="font-mono font-semibold">
                      {formatINR(monthly.prevYearMonthIncomePaise)}
                    </span>{' '}
                    · Expenses{' '}
                    <span className="font-mono font-semibold">
                      {formatINR(monthly.prevYearMonthExpensesPaise)}
                    </span>
                  </div>
                  {monthly.yoyExpenseChangePercent !== null && (
                    <div
                      className={
                        monthly.yoyExpenseChangePercent <= 0 ? 'text-emerald-500' : 'text-red-500'
                      }
                    >
                      Expenses {monthly.yoyExpenseChangePercent > 0 ? '+' : ''}
                      {monthly.yoyExpenseChangePercent}% year-over-year
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] mt-2">
                  Year-over-year comparisons appear once records exist from the same month in the prior year.
                </p>
              )}
            </div>
          </div>

          {/* Category-wise Breakdown Table */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              Category-Wise Spending
            </h3>
            {monthly.categorySpending.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No categorized expenses this month.</p>
            ) : (
              <div className="space-y-3">
                {monthly.categorySpending.map((c) => (
                  <div key={c.category}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[var(--text-primary)]">{c.category}</span>
                      <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                        {formatINR(c.amountPaise)} ({c.sharePercent}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${Math.min(100, c.sharePercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
