import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import type {
  Budget,
  NetWorthSnapshot,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import {
  calculateGoalProgress,
  evaluateBudgetStatus,
  filterTransactionsByDateRange,
  sumExpensesPaise,
  sumIncomePaise,
} from './calculations';

export interface IncomeVsExpensePoint {
  label: string;
  income: number; // in Rupees for chart display
  expenses: number;
  savings: number;
}

export interface CategorySlice {
  name: string;
  value: number; // in Rupees
  paise: number;
  percent: number;
  color: string;
}

export interface DailySpendingPoint {
  date: string;
  label: string;
  expenses: number; // in Rupees
  income: number;
}

export interface BudgetComparisonPoint {
  name: string;
  budget: number; // in Rupees
  actual: number;
  utilisation: number;
}

export interface HeatmapDay {
  date: string;
  amountPaise: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export const CHART_PALETTE = [
  '#10B981', // Emerald
  '#38BDF8', // Sky Blue
  '#6366F1', // Indigo
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Violet
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#EF4444', // Crimson
  '#64748B', // Slate
];

export function buildIncomeVsExpenseMonthlySeries(
  transactions: Transaction[],
  monthsCount = 6,
  referenceDate: Date = new Date()
): IncomeVsExpensePoint[] {
  const points: IncomeVsExpensePoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const mDate = subMonths(referenceDate, i);
    const start = format(startOfMonth(mDate), 'yyyy-MM-dd');
    const end = format(endOfMonth(mDate), 'yyyy-MM-dd');
    const slice = filterTransactionsByDateRange(transactions, start, end);
    const inc = sumIncomePaise(slice);
    const exp = sumExpensesPaise(slice);
    points.push({
      label: format(mDate, 'MMM yy'),
      income: Math.round(inc / 100),
      expenses: Math.round(exp / 100),
      savings: Math.round((inc - exp) / 100),
    });
  }
  return points;
}

export function buildIncomeVsExpenseWeeklySeries(
  transactions: Transaction[],
  weeksCount = 8,
  referenceDate: Date = new Date()
): IncomeVsExpensePoint[] {
  const points: IncomeVsExpensePoint[] = [];
  for (let i = weeksCount - 1; i >= 0; i--) {
    const wDate = subWeeks(referenceDate, i);
    const start = format(startOfWeek(wDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const end = format(endOfWeek(wDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const slice = filterTransactionsByDateRange(transactions, start, end);
    const inc = sumIncomePaise(slice);
    const exp = sumExpensesPaise(slice);
    points.push({
      label: format(parseISO(start), 'dd MMM'),
      income: Math.round(inc / 100),
      expenses: Math.round(exp / 100),
      savings: Math.round((inc - exp) / 100),
    });
  }
  return points;
}

export function buildExpenseDistribution(transactions: Transaction[]): CategorySlice[] {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const total = expenses.reduce((sum, t) => sum + t.amountPaise, 0);
  const byCat = new Map<string, number>();

  for (const tx of expenses) {
    byCat.set(tx.category, (byCat.get(tx.category) ?? 0) + tx.amountPaise);
  }

  return Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, paise], idx) => ({
      name,
      value: Math.round((paise / 100) * 100) / 100,
      paise,
      percent: total > 0 ? Math.round((paise / total) * 1000) / 10 : 0,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));
}

export function buildPaymentMethodDistribution(transactions: Transaction[]): CategorySlice[] {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const total = expenses.reduce((sum, t) => sum + t.amountPaise, 0);
  const byMethod = new Map<string, number>();

  for (const tx of expenses) {
    byMethod.set(tx.paymentMethod, (byMethod.get(tx.paymentMethod) ?? 0) + tx.amountPaise);
  }

  return Array.from(byMethod.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, paise], idx) => ({
      name,
      value: Math.round((paise / 100) * 100) / 100,
      paise,
      percent: total > 0 ? Math.round((paise / total) * 1000) / 10 : 0,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));
}

export function buildDailySpendingSeries(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): DailySpendingPoint[] {
  const s = parseISO(startDate);
  const e = parseISO(endDate);
  if (!isValid(s) || !isValid(e) || s > e) return [];

  const intervals = eachDayOfInterval({ start: s, end: e }).slice(-60);
  const expMap = new Map<string, number>();
  const incMap = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === 'expense') {
      expMap.set(tx.date, (expMap.get(tx.date) ?? 0) + tx.amountPaise);
    } else if (tx.type === 'income') {
      incMap.set(tx.date, (incMap.get(tx.date) ?? 0) + tx.amountPaise);
    }
  }

  return intervals.map((d) => {
    const iso = format(d, 'yyyy-MM-dd');
    return {
      date: iso,
      label: format(d, 'dd MMM'),
      expenses: Math.round((expMap.get(iso) ?? 0) / 100),
      income: Math.round((incMap.get(iso) ?? 0) / 100),
    };
  });
}

export function buildBudgetPerformanceSeries(
  budgets: Budget[],
  transactions: Transaction[]
): BudgetComparisonPoint[] {
  return budgets.map((b) => {
    const status = evaluateBudgetStatus(b, transactions);
    return {
      name: b.name,
      budget: Math.round(b.limitPaise / 100),
      actual: Math.round(status.spentPaise / 100),
      utilisation: status.utilisationPercent,
    };
  });
}

export function buildNetWorthSeries(snapshots: NetWorthSnapshot[]) {
  return [...snapshots]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) => ({
      date: s.date,
      label: format(parseISO(s.date), 'dd MMM'),
      netWorth: Math.round(s.netWorthPaise / 100),
      assets: Math.round(s.totalAssetsPaise / 100),
      liabilities: Math.round(s.totalLiabilitiesPaise / 100),
    }));
}

export function buildSpendingHeatmap(
  transactions: Transaction[],
  monthDate: Date = new Date()
): HeatmapDay[] {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  const days = eachDayOfInterval({ start, end });

  const totals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense') {
      totals.set(tx.date, (totals.get(tx.date) ?? 0) + tx.amountPaise);
    }
  }

  const monthAmounts = days.map((d) => totals.get(format(d, 'yyyy-MM-dd')) ?? 0);
  const maxSpend = Math.max(0, ...monthAmounts);

  return days.map((d) => {
    const iso = format(d, 'yyyy-MM-dd');
    const amountPaise = totals.get(iso) ?? 0;
    let level: HeatmapDay['level'] = 0;
    if (amountPaise > 0 && maxSpend > 0) {
      const ratio = amountPaise / maxSpend;
      if (ratio >= 0.75) level = 4;
      else if (ratio >= 0.5) level = 3;
      else if (ratio >= 0.25) level = 2;
      else level = 1;
    }
    return { date: iso, amountPaise, level };
  });
}

export function buildSavingsGoalChartSeries(
  goals: SavingsGoal[],
  transactions: Transaction[]
) {
  return goals.map((g) => {
    const prog = calculateGoalProgress(g, transactions);
    return {
      name: g.name,
      saved: Math.round(g.currentSavedPaise / 100),
      remaining: Math.round(prog.remainingPaise / 100),
      percent: prog.percentCompleted,
    };
  });
}
