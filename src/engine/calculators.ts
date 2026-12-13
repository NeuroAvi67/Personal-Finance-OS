export interface CompoundInterestResult {
  finalAmount: number;
  totalInvested: number;
  interestEarned: number;
  yearlyBreakdown: { year: number; balance: number; invested: number; interest: number }[];
}

export function calculateMonthlySavings(monthlyIncome: number, monthlyExpenses: number) {
  const savings = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? (savings / monthlyIncome) * 100 : 0;
  return {
    monthlySavings: savings,
    annualSavings: savings * 12,
    savingsRatePercent: Math.round(savingsRate * 10) / 10,
  };
}

export function calculateSavingsGoalPlan(
  targetAmount: number,
  currentSaved: number,
  monthlyContribution: number
) {
  const remaining = Math.max(0, targetAmount - currentSaved);
  if (remaining === 0) {
    return { remaining: 0, monthsRequired: 0, yearsRequired: 0 };
  }
  if (monthlyContribution <= 0) {
    return { remaining, monthsRequired: null, yearsRequired: null };
  }
  const monthsRequired = Math.ceil(remaining / monthlyContribution);
  return {
    remaining,
    monthsRequired,
    yearsRequired: Math.round((monthsRequired / 12) * 10) / 10,
  };
}

export function calculateBudgetAllocation(
  monthlyIncome: number,
  needsPercent = 50,
  wantsPercent = 30,
  savingsPercent = 20
) {
  const total = needsPercent + wantsPercent + savingsPercent;
  const norm = total > 0 ? 100 / total : 0;
  return {
    needsAmount: Math.round(monthlyIncome * ((needsPercent * norm) / 100)),
    wantsAmount: Math.round(monthlyIncome * ((wantsPercent * norm) / 100)),
    savingsAmount: Math.round(monthlyIncome * ((savingsPercent * norm) / 100)),
  };
}

export function calculateCompoundInterest(
  principal: number,
  monthlyContribution: number,
  annualRatePercent: number,
  years: number,
  compoundingPerYear = 12
): CompoundInterestResult {
  const safeYears = Math.max(1, Math.min(50, Math.round(years)));
  const r = annualRatePercent / 100;
  const monthlyRate = r / 12;
  const yearlyBreakdown: CompoundInterestResult['yearlyBreakdown'] = [];

  let balance = principal;
  let invested = principal;

  // Simulate month-by-month with exact compounding periods
  const monthsPerCompound = Math.max(1, Math.round(12 / compoundingPerYear));
  let accruedPeriodInterest = 0;

  for (let m = 1; m <= safeYears * 12; m++) {
    balance += monthlyContribution;
    invested += monthlyContribution;
    accruedPeriodInterest += balance * monthlyRate;

    if (m % monthsPerCompound === 0) {
      balance += accruedPeriodInterest;
      accruedPeriodInterest = 0;
    }

    if (m % 12 === 0) {
      const year = m / 12;
      const totalBal = Math.round(balance + accruedPeriodInterest);
      yearlyBreakdown.push({
        year,
        balance: totalBal,
        invested: Math.round(invested),
        interest: Math.round(totalBal - invested),
      });
    }
  }

  const finalAmount = Math.round(balance + accruedPeriodInterest);
  return {
    finalAmount,
    totalInvested: Math.round(invested),
    interestEarned: Math.round(finalAmount - invested),
    yearlyBreakdown,
  };
}

export function calculateSimpleInterest(
  principal: number,
  annualRatePercent: number,
  years: number
) {
  const interest = (principal * annualRatePercent * years) / 100;
  return {
    principal,
    interest: Math.round(interest),
    totalAmount: Math.round(principal + interest),
  };
}

export function calculateEmergencyFund(
  monthlyEssentialExpenses: number,
  monthsCover: number,
  currentEmergencySavings: number
) {
  const recommendedTarget = monthlyEssentialExpenses * monthsCover;
  const shortfall = Math.max(0, recommendedTarget - currentEmergencySavings);
  const coverageMonths =
    monthlyEssentialExpenses > 0
      ? Math.round((currentEmergencySavings / monthlyEssentialExpenses) * 10) / 10
      : 0;
  return {
    recommendedTarget,
    shortfall,
    coverageMonths,
  };
}

export function calculateExpenseReduction(
  currentMonthlyExpense: number,
  reductionPercent: number,
  years = 5
) {
  const monthlySaved = Math.round((currentMonthlyExpense * reductionPercent) / 100);
  return {
    newMonthlyExpense: Math.max(0, currentMonthlyExpense - monthlySaved),
    monthlySaved,
    annualSaved: monthlySaved * 12,
    horizonSaved: monthlySaved * 12 * years,
  };
}

export interface WhatIfSimulationResult {
  baselineMonthlySavings: number;
  projectedMonthlySavings: number;
  monthlyDelta: number;
  timeline: { month: number; baselineBalance: number; simulatedBalance: number }[];
}

export function runWhatIfSimulation(params: {
  startingBalance: number;
  baselineMonthlyIncome: number;
  baselineMonthlyExpenses: number;
  incomeDeltaPercent: number;
  expenseDeltaPercent: number;
  extraMonthlySaving: number;
  months: number;
}): WhatIfSimulationResult {
  const {
    startingBalance,
    baselineMonthlyIncome,
    baselineMonthlyExpenses,
    incomeDeltaPercent,
    expenseDeltaPercent,
    extraMonthlySaving,
    months,
  } = params;

  const safeMonths = Math.max(1, Math.min(120, Math.round(months)));
  const baselineMonthlySavings = baselineMonthlyIncome - baselineMonthlyExpenses;
  const simIncome = baselineMonthlyIncome * (1 + incomeDeltaPercent / 100);
  const simExpenses = baselineMonthlyExpenses * (1 + expenseDeltaPercent / 100);
  const projectedMonthlySavings = Math.round(simIncome - simExpenses + extraMonthlySaving);

  const timeline: WhatIfSimulationResult['timeline'] = [];
  let baseBal = startingBalance;
  let simBal = startingBalance;

  for (let m = 1; m <= safeMonths; m++) {
    baseBal += baselineMonthlySavings;
    simBal += projectedMonthlySavings;
    timeline.push({
      month: m,
      baselineBalance: Math.round(baseBal),
      simulatedBalance: Math.round(simBal),
    });
  }

  return {
    baselineMonthlySavings: Math.round(baselineMonthlySavings),
    projectedMonthlySavings,
    monthlyDelta: projectedMonthlySavings - Math.round(baselineMonthlySavings),
    timeline,
  };
}
