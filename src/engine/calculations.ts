import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
  subYears,
} from 'date-fns';
import type {
  Account,
  Budget,
  NetWorthItem,
  RecurringPayment,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { isDateInRange } from '../utils/dates';

export interface DashboardMetrics {
  totalAvailableBalancePaise: number;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  netPeriodSavingsPaise: number;
  totalGoalSavingsPaise: number;
  activeSavingsGoalsCount: number;
  monthlyBudgetLimitPaise: number;
  monthlyBudgetSpentPaise: number;
  monthlyBudgetRemainingPaise: number;
  hasMonthlyBudget: boolean;
  savingsRatePercent: number;
  netWorthPaise: number;
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
}

export interface BudgetStatus {
  budget: Budget;
  spentPaise: number;
  remainingPaise: number;
  utilisationPercent: number;
  status: 'healthy' | 'warning' | 'exceeded';
}

export interface GoalProgress {
  goal: SavingsGoal;
  percentCompleted: number;
  remainingPaise: number;
  milestones: {
    p25: boolean;
    p50: boolean;
    p75: boolean;
    p100: boolean;
  };
  estimatedCompletionDate: string | null;
  monthlyContributionPacePaise: number;
}

export interface WeeklyAnalyticsReport {
  startDate: string;
  endDate: string;
  prevStartDate: string;
  prevEndDate: string;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  weeklySavingsPaise: number;
  averageDailySpendingPaise: number;
  highestSpendingDay: { date: string; amountPaise: number } | null;
  mostExpensiveCategory: { category: string; amountPaise: number } | null;
  transactionCount: number;
  weeklyBudgetLimitPaise: number;
  weeklyBudgetUtilisationPercent: number | null;
  prevWeekExpensesPaise: number;
  prevWeekIncomePaise: number;
  hasPreviousWeekData: boolean;
  expenseChangePercent: number | null;
  summaryText: string;
}

export interface MonthlyAnalyticsReport {
  monthStartDate: string;
  monthEndDate: string;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  monthlySavingsPaise: number;
  savingsRatePercent: number;
  netCashFlowPaise: number;
  categorySpending: { category: string; amountPaise: number; sharePercent: number }[];
  budgetPerformance: BudgetStatus[];
  highestExpense: Transaction | null;
  averageDailyExpensePaise: number;
  goalContributionsPaise: number;
  prevMonthIncomePaise: number;
  prevMonthExpensesPaise: number;
  hasPreviousMonthData: boolean;
  expenseChangePercent: number | null;
  incomeChangePercent: number | null;
  prevYearMonthIncomePaise: number;
  prevYearMonthExpensesPaise: number;
  hasPreviousYearData: boolean;
  yoyExpenseChangePercent: number | null;
}

export interface NetWorthSummary {
  trackedAccountsPaise: number;
  trackedGoalsPaise: number;
  manualAssetsPaise: number;
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
  netWorthPaise: number;
}

export function calculateAccountBalanceFromLedger(
  account: Account,
  transactions: Transaction[]
): number {
  let balance = account.openingBalancePaise;
  const accountId = account.id;
  if (accountId == null) return balance;

  for (const tx of transactions) {
    if (tx.type === 'income' && tx.accountId === accountId) {
      balance += tx.amountPaise;
    } else if (tx.type === 'expense' && tx.accountId === accountId) {
      balance -= tx.amountPaise;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === accountId) {
        balance -= tx.amountPaise;
      }
      if (tx.toAccountId === accountId) {
        balance += tx.amountPaise;
      }
    } else if (tx.type === 'goal_contribution' && tx.accountId === accountId) {
      balance -= tx.amountPaise;
    }
  }
  return balance;
}

export function calculateGoalSavedFromLedger(
  goal: SavingsGoal,
  transactions: Transaction[]
): number {
  let saved = goal.initialSavedPaise || 0;
  if (goal.id == null) return saved;
  for (const tx of transactions) {
    if (tx.type === 'goal_contribution' && tx.goalId === goal.id) {
      saved += tx.amountPaise;
    }
  }
  return saved;
}

export function filterTransactionsByDateRange(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): Transaction[] {
  return transactions.filter((tx) => isDateInRange(tx.date, startDate, endDate));
}

export function sumIncomePaise(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, tx) => (tx.type === 'income' ? sum + tx.amountPaise : sum),
    0
  );
}

export function sumExpensesPaise(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, tx) => (tx.type === 'expense' ? sum + tx.amountPaise : sum),
    0
  );
}

export function calculateSavingsRate(incomePaise: number, expensesPaise: number): number {
  if (incomePaise <= 0) return 0;
  const rate = ((incomePaise - expensesPaise) / incomePaise) * 100;
  return Math.round(rate * 10) / 10;
}

export function evaluateBudgetStatus(
  budget: Budget,
  transactions: Transaction[]
): BudgetStatus {
  const inRange = filterTransactionsByDateRange(transactions, budget.startDate, budget.endDate);
  const spentPaise = inRange.reduce((sum, tx) => {
    if (tx.type !== 'expense') return sum;
    if (budget.category === 'OVERALL' || tx.category === budget.category) {
      return sum + tx.amountPaise;
    }
    return sum;
  }, 0);

  const remainingPaise = budget.limitPaise - spentPaise;
  const utilisationPercent =
    budget.limitPaise > 0
      ? Math.round((spentPaise / budget.limitPaise) * 1000) / 10
      : spentPaise > 0
      ? 100
      : 0;

  let status: BudgetStatus['status'] = 'healthy';
  if (spentPaise > budget.limitPaise) {
    status = 'exceeded';
  } else if (utilisationPercent >= 80) {
    status = 'warning';
  }

  return {
    budget,
    spentPaise,
    remainingPaise,
    utilisationPercent,
    status,
  };
}

export function calculateNetWorth(
  accounts: Account[],
  goals: SavingsGoal[],
  items: NetWorthItem[]
): NetWorthSummary {
  const trackedAccountsPaise = accounts.reduce((sum, a) => sum + a.currentBalancePaise, 0);
  const trackedGoalsPaise = goals.reduce((sum, g) => sum + g.currentSavedPaise, 0);
  const manualAssetsPaise = items
    .filter((i) => i.kind === 'asset')
    .reduce((sum, i) => sum + i.amountPaise, 0);
  const totalLiabilitiesPaise = items
    .filter((i) => i.kind === 'liability')
    .reduce((sum, i) => sum + i.amountPaise, 0);

  const totalAssetsPaise = trackedAccountsPaise + trackedGoalsPaise + manualAssetsPaise;
  const netWorthPaise = totalAssetsPaise - totalLiabilitiesPaise;

  return {
    trackedAccountsPaise,
    trackedGoalsPaise,
    manualAssetsPaise,
    totalAssetsPaise,
    totalLiabilitiesPaise,
    netWorthPaise,
  };
}

export function calculateGoalProgress(
  goal: SavingsGoal,
  transactions: Transaction[],
  referenceDate: Date = new Date()
): GoalProgress {
  const target = Math.max(1, goal.targetAmountPaise);
  const percentRaw = (goal.currentSavedPaise / target) * 100;
  const percentCompleted = Math.min(100, Math.round(percentRaw * 10) / 10);
  const remainingPaise = Math.max(0, goal.targetAmountPaise - goal.currentSavedPaise);

  const milestones = {
    p25: percentRaw >= 25,
    p50: percentRaw >= 50,
    p75: percentRaw >= 75,
    p100: goal.currentSavedPaise >= goal.targetAmountPaise && goal.targetAmountPaise > 0,
  };

  // Estimate completion date based on contributions in the last 90 days (or since creation)
  const ninetyDaysAgo = format(subDays(referenceDate, 90), 'yyyy-MM-dd');
  const contributions = transactions.filter(
    (tx) => tx.type === 'goal_contribution' && tx.goalId === goal.id
  );
  const recentContribs = contributions.filter((tx) => tx.date >= ninetyDaysAgo);
  const usedContribs = recentContribs.length > 0 ? recentContribs : contributions;

  let estimatedCompletionDate: string | null = null;
  let monthlyContributionPacePaise = 0;

  if (remainingPaise === 0 && goal.targetAmountPaise > 0) {
    estimatedCompletionDate = format(referenceDate, 'yyyy-MM-dd');
  } else if (usedContribs.length > 0) {
    const totalContributed = usedContribs.reduce((sum, tx) => sum + tx.amountPaise, 0);
    const earliestDate = usedContribs.reduce(
      (min, tx) => (tx.date < min ? tx.date : min),
      usedContribs[0].date
    );
    const parsedEarliest = parseISO(earliestDate);
    const spanDays = isValid(parsedEarliest)
      ? Math.max(30, differenceInCalendarDays(referenceDate, parsedEarliest) + 1)
      : 30;
    const dailyRate = totalContributed / spanDays;
    monthlyContributionPacePaise = Math.round(dailyRate * 30);

    if (dailyRate > 0) {
      const daysNeeded = Math.ceil(remainingPaise / dailyRate);
      if (daysNeeded <= 36500) {
        estimatedCompletionDate = format(addDays(referenceDate, daysNeeded), 'yyyy-MM-dd');
      }
    }
  }

  return {
    goal,
    percentCompleted,
    remainingPaise,
    milestones,
    estimatedCompletionDate,
    monthlyContributionPacePaise,
  };
}

export function calculateDashboardMetrics(params: {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  netWorthItems: NetWorthItem[];
  startDate: string;
  endDate: string;
  referenceDate?: Date;
}): DashboardMetrics {
  const {
    accounts,
    transactions,
    budgets,
    goals,
    netWorthItems,
    startDate,
    endDate,
    referenceDate = new Date(),
  } = params;

  const periodTxs = filterTransactionsByDateRange(transactions, startDate, endDate);
  const totalAvailableBalancePaise = accounts.reduce(
    (sum, a) => sum + a.currentBalancePaise,
    0
  );
  const totalIncomePaise = sumIncomePaise(periodTxs);
  const totalExpensesPaise = sumExpensesPaise(periodTxs);
  const netPeriodSavingsPaise = totalIncomePaise - totalExpensesPaise;
  const totalGoalSavingsPaise = goals.reduce((sum, g) => sum + g.currentSavedPaise, 0);
  const activeSavingsGoalsCount = goals.filter(
    (g) => g.currentSavedPaise < g.targetAmountPaise
  ).length;

  // Monthly budget remaining for current reference month
  const refMonthStart = format(startOfMonth(referenceDate), 'yyyy-MM-dd');
  const refMonthEnd = format(endOfMonth(referenceDate), 'yyyy-MM-dd');
  const activeMonthBudgets = budgets.filter(
    (b) => b.period === 'monthly' && b.startDate <= refMonthEnd && b.endDate >= refMonthStart
  );
  const overallMonthBudget = activeMonthBudgets.find((b) => b.category === 'OVERALL');

  let monthlyBudgetLimitPaise = 0;
  let monthlyBudgetSpentPaise = 0;
  let hasMonthlyBudget = false;

  if (overallMonthBudget) {
    hasMonthlyBudget = true;
    const status = evaluateBudgetStatus(overallMonthBudget, transactions);
    monthlyBudgetLimitPaise = overallMonthBudget.limitPaise;
    monthlyBudgetSpentPaise = status.spentPaise;
  } else if (activeMonthBudgets.length > 0) {
    hasMonthlyBudget = true;
    for (const b of activeMonthBudgets) {
      const status = evaluateBudgetStatus(b, transactions);
      monthlyBudgetLimitPaise += b.limitPaise;
      monthlyBudgetSpentPaise += status.spentPaise;
    }
  }

  const monthlyBudgetRemainingPaise = monthlyBudgetLimitPaise - monthlyBudgetSpentPaise;
  const savingsRatePercent = calculateSavingsRate(totalIncomePaise, totalExpensesPaise);
  const netWorth = calculateNetWorth(accounts, goals, netWorthItems);

  return {
    totalAvailableBalancePaise,
    totalIncomePaise,
    totalExpensesPaise,
    netPeriodSavingsPaise,
    totalGoalSavingsPaise,
    activeSavingsGoalsCount,
    monthlyBudgetLimitPaise,
    monthlyBudgetSpentPaise,
    monthlyBudgetRemainingPaise,
    hasMonthlyBudget,
    savingsRatePercent,
    netWorthPaise: netWorth.netWorthPaise,
    totalAssetsPaise: netWorth.totalAssetsPaise,
    totalLiabilitiesPaise: netWorth.totalLiabilitiesPaise,
  };
}

export function calculateWeeklyAnalytics(
  transactions: Transaction[],
  budgets: Budget[],
  referenceDate: Date = new Date()
): WeeklyAnalyticsReport {
  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 1 });
  const startDate = format(weekStart, 'yyyy-MM-dd');
  const endDate = format(weekEnd, 'yyyy-MM-dd');

  const prevRef = subWeeks(referenceDate, 1);
  const prevStartDate = format(startOfWeek(prevRef, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const prevEndDate = format(endOfWeek(prevRef, { weekStartsOn: 1 }), 'yyyy-MM-dd');

  const weekTxs = filterTransactionsByDateRange(transactions, startDate, endDate);
  const prevWeekTxs = filterTransactionsByDateRange(transactions, prevStartDate, prevEndDate);

  const totalIncomePaise = sumIncomePaise(weekTxs);
  const totalExpensesPaise = sumExpensesPaise(weekTxs);
  const weeklySavingsPaise = totalIncomePaise - totalExpensesPaise;

  // Average daily spending over elapsed days in current week (or 7 if past week)
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const effectiveEnd = endDate < todayStr ? weekEnd : new Date() < weekStart ? weekStart : new Date();
  const elapsedDays = Math.max(1, Math.min(7, differenceInCalendarDays(effectiveEnd, weekStart) + 1));
  const averageDailySpendingPaise = Math.round(totalExpensesPaise / elapsedDays);

  const expensesOnly = weekTxs.filter((tx) => tx.type === 'expense');
  const dayTotals = new Map<string, number>();
  const categoryTotals = new Map<string, number>();

  for (const tx of expensesOnly) {
    dayTotals.set(tx.date, (dayTotals.get(tx.date) ?? 0) + tx.amountPaise);
    categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + tx.amountPaise);
  }

  let highestSpendingDay: { date: string; amountPaise: number } | null = null;
  for (const [date, amountPaise] of dayTotals.entries()) {
    if (!highestSpendingDay || amountPaise > highestSpendingDay.amountPaise) {
      highestSpendingDay = { date, amountPaise };
    }
  }

  let mostExpensiveCategory: { category: string; amountPaise: number } | null = null;
  for (const [category, amountPaise] of categoryTotals.entries()) {
    if (!mostExpensiveCategory || amountPaise > mostExpensiveCategory.amountPaise) {
      mostExpensiveCategory = { category, amountPaise };
    }
  }

  const weeklyBudgets = budgets.filter(
    (b) => b.period === 'weekly' && b.startDate <= endDate && b.endDate >= startDate
  );
  const overallWeekly = weeklyBudgets.find((b) => b.category === 'OVERALL');
  const weeklyBudgetLimitPaise = overallWeekly
    ? overallWeekly.limitPaise
    : weeklyBudgets.reduce((sum, b) => sum + b.limitPaise, 0);

  const weeklyBudgetUtilisationPercent =
    weeklyBudgetLimitPaise > 0
      ? Math.round((totalExpensesPaise / weeklyBudgetLimitPaise) * 1000) / 10
      : null;

  const prevWeekExpensesPaise = sumExpensesPaise(prevWeekTxs);
  const prevWeekIncomePaise = sumIncomePaise(prevWeekTxs);
  const hasPreviousWeekData = prevWeekTxs.some(
    (tx) => tx.type === 'expense' || tx.type === 'income'
  );

  let expenseChangePercent: number | null = null;
  let summaryText = 'Add transactions across two consecutive weeks to unlock week-over-week spending comparisons.';

  if (hasPreviousWeekData && prevWeekExpensesPaise > 0) {
    const diffPercent =
      ((totalExpensesPaise - prevWeekExpensesPaise) / prevWeekExpensesPaise) * 100;
    expenseChangePercent = Math.round(diffPercent * 10) / 10;
    if (expenseChangePercent < 0) {
      summaryText = `You spent ${Math.abs(expenseChangePercent)}% less this week than last week.`;
    } else if (expenseChangePercent > 0) {
      summaryText = `You spent ${expenseChangePercent}% more this week than last week.`;
    } else {
      summaryText = 'Your spending this week matches last week exactly.';
    }
  } else if (expensesOnly.length > 0) {
    summaryText = 'Insufficient prior-week spending records for a week-over-week percentage comparison.';
  }

  return {
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    totalIncomePaise,
    totalExpensesPaise,
    weeklySavingsPaise,
    averageDailySpendingPaise,
    highestSpendingDay,
    mostExpensiveCategory,
    transactionCount: weekTxs.filter((tx) => tx.type === 'income' || tx.type === 'expense').length,
    weeklyBudgetLimitPaise,
    weeklyBudgetUtilisationPercent,
    prevWeekExpensesPaise,
    prevWeekIncomePaise,
    hasPreviousWeekData,
    expenseChangePercent,
    summaryText,
  };
}

export function calculateMonthlyAnalytics(
  transactions: Transaction[],
  budgets: Budget[],
  referenceDate: Date = new Date()
): MonthlyAnalyticsReport {
  const mStart = startOfMonth(referenceDate);
  const mEnd = endOfMonth(referenceDate);
  const monthStartDate = format(mStart, 'yyyy-MM-dd');
  const monthEndDate = format(mEnd, 'yyyy-MM-dd');

  const prevMonthRef = subMonths(referenceDate, 1);
  const prevStart = format(startOfMonth(prevMonthRef), 'yyyy-MM-dd');
  const prevEnd = format(endOfMonth(prevMonthRef), 'yyyy-MM-dd');

  const prevYearRef = subYears(referenceDate, 1);
  const prevYearStart = format(startOfMonth(prevYearRef), 'yyyy-MM-dd');
  const prevYearEnd = format(endOfMonth(prevYearRef), 'yyyy-MM-dd');

  const monthTxs = filterTransactionsByDateRange(transactions, monthStartDate, monthEndDate);
  const prevMonthTxs = filterTransactionsByDateRange(transactions, prevStart, prevEnd);
  const prevYearTxs = filterTransactionsByDateRange(transactions, prevYearStart, prevYearEnd);

  const totalIncomePaise = sumIncomePaise(monthTxs);
  const totalExpensesPaise = sumExpensesPaise(monthTxs);
  const monthlySavingsPaise = totalIncomePaise - totalExpensesPaise;
  const savingsRatePercent = calculateSavingsRate(totalIncomePaise, totalExpensesPaise);
  const netCashFlowPaise = monthlySavingsPaise;

  const expensesOnly = monthTxs.filter((tx) => tx.type === 'expense');
  const categoryTotals = new Map<string, number>();
  let highestExpense: Transaction | null = null;

  for (const tx of expensesOnly) {
    categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + tx.amountPaise);
    if (!highestExpense || tx.amountPaise > highestExpense.amountPaise) {
      highestExpense = tx;
    }
  }

  const categorySpending = Array.from(categoryTotals.entries())
    .map(([category, amountPaise]) => ({
      category,
      amountPaise,
      sharePercent:
        totalExpensesPaise > 0
          ? Math.round((amountPaise / totalExpensesPaise) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  const monthBudgets = budgets.filter(
    (b) => b.startDate <= monthEndDate && b.endDate >= monthStartDate
  );
  const budgetPerformance = monthBudgets.map((b) => evaluateBudgetStatus(b, transactions));

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const daysElapsed =
    monthEndDate < todayStr
      ? differenceInCalendarDays(mEnd, mStart) + 1
      : Math.max(1, differenceInCalendarDays(new Date(), mStart) + 1);
  const averageDailyExpensePaise = Math.round(totalExpensesPaise / daysElapsed);

  const goalContributionsPaise = monthTxs
    .filter((tx) => tx.type === 'goal_contribution')
    .reduce((sum, tx) => sum + tx.amountPaise, 0);

  const prevMonthIncomePaise = sumIncomePaise(prevMonthTxs);
  const prevMonthExpensesPaise = sumExpensesPaise(prevMonthTxs);
  const hasPreviousMonthData = prevMonthTxs.some(
    (tx) => tx.type === 'income' || tx.type === 'expense'
  );

  const expenseChangePercent =
    hasPreviousMonthData && prevMonthExpensesPaise > 0
      ? Math.round(((totalExpensesPaise - prevMonthExpensesPaise) / prevMonthExpensesPaise) * 1000) / 10
      : null;

  const incomeChangePercent =
    hasPreviousMonthData && prevMonthIncomePaise > 0
      ? Math.round(((totalIncomePaise - prevMonthIncomePaise) / prevMonthIncomePaise) * 1000) / 10
      : null;

  const prevYearMonthIncomePaise = sumIncomePaise(prevYearTxs);
  const prevYearMonthExpensesPaise = sumExpensesPaise(prevYearTxs);
  const hasPreviousYearData = prevYearTxs.some(
    (tx) => tx.type === 'income' || tx.type === 'expense'
  );
  const yoyExpenseChangePercent =
    hasPreviousYearData && prevYearMonthExpensesPaise > 0
      ? Math.round(
          ((totalExpensesPaise - prevYearMonthExpensesPaise) / prevYearMonthExpensesPaise) * 1000
        ) / 10
      : null;

  return {
    monthStartDate,
    monthEndDate,
    totalIncomePaise,
    totalExpensesPaise,
    monthlySavingsPaise,
    savingsRatePercent,
    netCashFlowPaise,
    categorySpending,
    budgetPerformance,
    highestExpense,
    averageDailyExpensePaise,
    goalContributionsPaise,
    prevMonthIncomePaise,
    prevMonthExpensesPaise,
    hasPreviousMonthData,
    expenseChangePercent,
    incomeChangePercent,
    prevYearMonthIncomePaise,
    prevYearMonthExpensesPaise,
    hasPreviousYearData,
    yoyExpenseChangePercent,
  };
}

export function calculateRecurringMonthlyEquivalentPaise(
  payments: RecurringPayment[]
): number {
  return payments
    .filter((p) => p.active)
    .reduce((sum, p) => {
      switch (p.frequency) {
        case 'weekly':
          return sum + Math.round((p.amountPaise * 52) / 12);
        case 'monthly':
          return sum + p.amountPaise;
        case 'quarterly':
          return sum + Math.round(p.amountPaise / 3);
        case 'annually':
          return sum + Math.round(p.amountPaise / 12);
      }
    }, 0);
}
