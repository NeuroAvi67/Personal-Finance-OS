import { describe, expect, it } from 'vitest';
import {
  calculateAccountBalanceFromLedger,
  calculateDashboardMetrics,
  calculateGoalProgress,
  calculateMonthlyAnalytics,
  calculateNetWorth,
  calculateWeeklyAnalytics,
  evaluateBudgetStatus,
  filterTransactionsByDateRange,
  sumExpensesPaise,
  sumIncomePaise,
} from './calculations';
import { formatINR, formatINRCompact, parseRupeesInput, rupeesToPaise } from '../utils/currency';
import { advanceRecurringDate, formatDisplayDate, getDateRangeForPreset } from '../utils/dates';
import type { Account, Budget, NetWorthItem, SavingsGoal, Transaction } from '../types/finance';

describe('INR formatting & currency precision', () => {
  it('formats standard Indian Rupee amounts using Lakhs and Crores commas', () => {
    expect(formatINR(rupeesToPaise(500))).toBe('₹500');
    expect(formatINR(rupeesToPaise(5000))).toBe('₹5,000');
    expect(formatINR(rupeesToPaise(50000))).toBe('₹50,000');
    expect(formatINR(rupeesToPaise(100000))).toBe('₹1,00,000');
    expect(formatINR(rupeesToPaise(1000000))).toBe('₹10,00,000');
    expect(formatINR(rupeesToPaise(10000000))).toBe('₹1,00,00,000');
  });

  it('handles zero, negative, and decimal paise values accurately', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(-125050)).toBe('-₹1,250.50');
    expect(formatINR(parseRupeesInput('₹1,23,456.75'))).toBe('₹1,23,456.75');
    expect(formatINRCompact(1_50_00_000 * 100)).toBe('₹1.5 Cr');
    expect(formatINRCompact(2_50_000 * 100)).toBe('₹2.5 L');
  });
});

describe('Date formatting, leap years, month & year boundaries', () => {
  it('formats ISO dates as DD/MM/YYYY', () => {
    expect(formatDisplayDate('2024-02-29')).toBe('29/02/2024');
    expect(formatDisplayDate('2025-12-01')).toBe('01/12/2025');
  });

  it('handles leap year February and month/year boundaries cleanly', () => {
    const leapFeb = getDateRangeForPreset('this_month', new Date('2024-02-15T10:00:00'));
    expect(leapFeb).toEqual({ startDate: '2024-02-01', endDate: '2024-02-29' });

    const janLastMonth = getDateRangeForPreset('last_month', new Date('2025-01-10T10:00:00'));
    expect(janLastMonth).toEqual({ startDate: '2024-12-01', endDate: '2024-12-31' });

    expect(advanceRecurringDate('2024-01-31', 'monthly')).toBe('2024-02-29');
    expect(advanceRecurringDate('2024-02-29', 'annually')).toBe('2025-02-28');
  });
});

describe('Financial calculations engine', () => {
  const accounts: Account[] = [
    {
      id: 1,
      name: 'HDFC Savings',
      type: 'savings',
      openingBalancePaise: 50000_00,
      currentBalancePaise: 0,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 2,
      name: 'Cash Wallet',
      type: 'cash',
      openingBalancePaise: 2000_00,
      currentBalancePaise: 0,
      createdAt: '',
      updatedAt: '',
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 1,
      type: 'income',
      title: 'Monthly Salary',
      amountPaise: 100000_00,
      category: 'Salary',
      date: '2026-03-01',
      accountId: 1,
      paymentMethod: 'Bank Transfer',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 2,
      type: 'expense',
      title: 'Groceries',
      amountPaise: 3200_00,
      category: 'Food',
      date: '2026-03-05',
      accountId: 1,
      paymentMethod: 'UPI',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 3,
      type: 'transfer',
      title: 'ATM Withdrawal',
      amountPaise: 5000_00,
      category: 'Transfer',
      date: '2026-03-06',
      accountId: 1,
      toAccountId: 2,
      paymentMethod: 'Bank Transfer',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 4,
      type: 'goal_contribution',
      title: 'Emergency Fund Deposit',
      amountPaise: 15000_00,
      category: 'Savings Goal',
      date: '2026-03-07',
      accountId: 1,
      goalId: 1,
      paymentMethod: 'Bank Transfer',
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('reconciles account balances accurately without distorting income/expense on transfers or goal contributions', () => {
    const hdfcBalance = calculateAccountBalanceFromLedger(accounts[0], transactions);
    const cashBalance = calculateAccountBalanceFromLedger(accounts[1], transactions);

    // 50,000 + 1,00,000 - 3,200 - 5,000 - 15,000 = 1,26,800
    expect(hdfcBalance).toBe(126800_00);
    // 2,000 + 5,000 = 7,000
    expect(cashBalance).toBe(7000_00);

    // Transfers and goal contributions must NOT distort income or expenses
    expect(sumIncomePaise(transactions)).toBe(100000_00);
    expect(sumExpensesPaise(transactions)).toBe(3200_00);
  });

  it('evaluates budget utilisation and warnings accurately', () => {
    const budget: Budget = {
      id: 1,
      name: 'Monthly Food Budget',
      category: 'Food',
      period: 'monthly',
      limitPaise: 5000_00,
      startDate: '2026-03-01',
      endDate: '2026-03-31',
      createdAt: '',
      updatedAt: '',
    };

    const status = evaluateBudgetStatus(budget, transactions);
    expect(status.spentPaise).toBe(3200_00);
    expect(status.remainingPaise).toBe(1800_00);
    expect(status.utilisationPercent).toBe(64);
    expect(status.status).toBe('healthy');
  });

  it('computes savings goal milestones and net worth without double counting', () => {
    const goal: SavingsGoal = {
      id: 1,
      name: 'Emergency Fund',
      targetAmountPaise: 60000_00,
      initialSavedPaise: 0,
      currentSavedPaise: 15000_00,
      targetDate: '2026-12-31',
      creationDate: '2026-03-01',
      icon: 'Shield',
      createdAt: '',
      updatedAt: '',
    };

    const progress = calculateGoalProgress(goal, transactions, new Date('2026-03-10'));
    expect(progress.percentCompleted).toBe(25);
    expect(progress.remainingPaise).toBe(45000_00);
    expect(progress.milestones.p25).toBe(true);
    expect(progress.milestones.p50).toBe(false);
    expect(progress.estimatedCompletionDate).not.toBeNull();

    const populatedAccounts: Account[] = [
      { ...accounts[0], currentBalancePaise: 126800_00 },
      { ...accounts[1], currentBalancePaise: 7000_00 },
    ];
    const items: NetWorthItem[] = [
      {
        id: 1,
        name: 'Nifty 50 Index Fund',
        kind: 'asset',
        category: 'Investments',
        amountPaise: 40000_00,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 2,
        name: 'Credit Card Bill',
        kind: 'liability',
        category: 'Credit card dues',
        amountPaise: 10000_00,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const nw = calculateNetWorth(populatedAccounts, [goal], items);
    // Assets: 126800 + 7000 + 15000 + 40000 = 188800; Liabilities: 10000 => Net Worth = 178800
    expect(nw.totalAssetsPaise).toBe(188800_00);
    expect(nw.totalLiabilitiesPaise).toBe(10000_00);
    expect(nw.netWorthPaise).toBe(178800_00);
  });

  it('handles empty database gracefully in dashboard, weekly, and monthly analytics', () => {
    const dash = calculateDashboardMetrics({
      accounts: [],
      transactions: [],
      budgets: [],
      goals: [],
      netWorthItems: [],
      startDate: '2026-03-01',
      endDate: '2026-03-31',
      referenceDate: new Date('2026-03-10'),
    });
    expect(dash.totalAvailableBalancePaise).toBe(0);
    expect(dash.savingsRatePercent).toBe(0);
    expect(dash.netWorthPaise).toBe(0);

    const weekly = calculateWeeklyAnalytics([], [], new Date('2026-03-10'));
    expect(weekly.hasPreviousWeekData).toBe(false);
    expect(weekly.expenseChangePercent).toBeNull();

    const monthly = calculateMonthlyAnalytics([], [], new Date('2026-03-10'));
    expect(monthly.hasPreviousMonthData).toBe(false);
    expect(monthly.hasPreviousYearData).toBe(false);
    expect(monthly.highestExpense).toBeNull();
  });

  it('computes accurate week-over-week and month-over-month comparisons when history exists', () => {
    const txs: Transaction[] = [
      {
        id: 10,
        type: 'expense',
        title: 'Last week dining',
        amountPaise: 2000_00,
        category: 'Food',
        date: '2026-03-03', // Tuesday prev week
        accountId: 1,
        paymentMethod: 'UPI',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 11,
        type: 'expense',
        title: 'This week dining',
        amountPaise: 1500_00,
        category: 'Food',
        date: '2026-03-10', // Tuesday current week
        accountId: 1,
        paymentMethod: 'UPI',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const weekly = calculateWeeklyAnalytics(txs, [], new Date('2026-03-11'));
    expect(weekly.hasPreviousWeekData).toBe(true);
    expect(weekly.expenseChangePercent).toBe(-25);
    expect(weekly.summaryText).toContain('25% less');

    expect(filterTransactionsByDateRange(txs, '2026-03-05', '2026-03-15')).toHaveLength(1);
  });
});
