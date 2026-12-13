import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateBudgetAllocation,
  calculateCompoundInterest,
  calculateEmergencyFund,
  calculateExpenseReduction,
  calculateMonthlySavings,
  calculateSavingsGoalPlan,
  calculateSimpleInterest,
  runWhatIfSimulation,
} from '../../engine/calculators';
import { formatINR, formatINRCompact, rupeesToPaise } from '../../utils/currency';

type CalcId =
  | 'what_if'
  | 'monthly_savings'
  | 'savings_goal'
  | 'budget'
  | 'compound_interest'
  | 'simple_interest'
  | 'emergency_fund'
  | 'expense_reduction';

const CALCULATORS: { id: CalcId; label: string }[] = [
  { id: 'what_if', label: 'What-If Simulator' },
  { id: 'monthly_savings', label: 'Monthly Savings' },
  { id: 'savings_goal', label: 'Savings Goal' },
  { id: 'budget', label: 'Budget Planner' },
  { id: 'compound_interest', label: 'Compound Interest' },
  { id: 'simple_interest', label: 'Simple Interest' },
  { id: 'emergency_fund', label: 'Emergency Fund' },
  { id: 'expense_reduction', label: 'Expense Reduction' },
];

export const CalculatorsView: React.FC<{ initialBalanceRupees?: number }> = ({
  initialBalanceRupees = 50000,
}) => {
  const [active, setActive] = useState<CalcId>('what_if');

  // 1. Monthly Savings state
  const [msIncome, setMsIncome] = useState(80000);
  const [msExpense, setMsExpense] = useState(48000);

  // 2. Savings Goal state
  const [sgTarget, setSgTarget] = useState(500000);
  const [sgSaved, setSgSaved] = useState(100000);
  const [sgContrib, setSgContrib] = useState(20000);

  // 3. Budget Planner state
  const [bpIncome, setBpIncome] = useState(80000);
  const [bpNeeds, setBpNeeds] = useState(50);
  const [bpWants, setBpWants] = useState(30);
  const [bpSavings, setBpSavings] = useState(20);

  // 4. Compound Interest state
  const [ciPrincipal, setCiPrincipal] = useState(100000);
  const [ciMonthly, setCiMonthly] = useState(10000);
  const [ciRate, setCiRate] = useState(12);
  const [ciYears, setCiYears] = useState(10);

  // 5. Simple Interest state
  const [siPrincipal, setSiPrincipal] = useState(100000);
  const [siRate, setSiRate] = useState(7.5);
  const [siYears, setSiYears] = useState(5);

  // 6. Emergency Fund state
  const [efEssential, setEfEssential] = useState(35000);
  const [efMonths, setEfMonths] = useState(6);
  const [efCurrent, setEfCurrent] = useState(70000);

  // 7. Expense Reduction state
  const [erCurrent, setErCurrent] = useState(40000);
  const [erPercent, setErPercent] = useState(15);
  const [erYears, setErYears] = useState(5);

  // 8. What-If Simulator state
  const [wiStartBal, setWiStartBal] = useState(Math.max(0, Math.round(initialBalanceRupees)));
  const [wiBaseIncome, setWiBaseIncome] = useState(80000);
  const [wiBaseExpense, setWiBaseExpense] = useState(50000);
  const [wiIncDelta, setWiIncDelta] = useState(10);
  const [wiExpDelta, setWiExpDelta] = useState(-10);
  const [wiExtraSave, setWiExtraSave] = useState(5000);
  const [wiMonths, setWiMonths] = useState(24);

  const msResult = useMemo(() => calculateMonthlySavings(msIncome, msExpense), [msIncome, msExpense]);
  const sgResult = useMemo(
    () => calculateSavingsGoalPlan(sgTarget, sgSaved, sgContrib),
    [sgTarget, sgSaved, sgContrib]
  );
  const bpResult = useMemo(
    () => calculateBudgetAllocation(bpIncome, bpNeeds, bpWants, bpSavings),
    [bpIncome, bpNeeds, bpWants, bpSavings]
  );
  const ciResult = useMemo(
    () => calculateCompoundInterest(ciPrincipal, ciMonthly, ciRate, ciYears),
    [ciPrincipal, ciMonthly, ciRate, ciYears]
  );
  const siResult = useMemo(
    () => calculateSimpleInterest(siPrincipal, siRate, siYears),
    [siPrincipal, siRate, siYears]
  );
  const efResult = useMemo(
    () => calculateEmergencyFund(efEssential, efMonths, efCurrent),
    [efEssential, efMonths, efCurrent]
  );
  const erResult = useMemo(
    () => calculateExpenseReduction(erCurrent, erPercent, erYears),
    [erCurrent, erPercent, erYears]
  );
  const wiResult = useMemo(
    () =>
      runWhatIfSimulation({
        startingBalance: wiStartBal,
        baselineMonthlyIncome: wiBaseIncome,
        baselineMonthlyExpenses: wiBaseExpense,
        incomeDeltaPercent: wiIncDelta,
        expenseDeltaPercent: wiExpDelta,
        extraMonthlySaving: wiExtraSave,
        months: wiMonths,
      }),
    [wiStartBal, wiBaseIncome, wiBaseExpense, wiIncDelta, wiExpDelta, wiExtraSave, wiMonths]
  );

  return (
    <div className="space-y-6">
      {/* Calculator Selector Tabs */}
      <div
        className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
        role="tablist"
        aria-label="Financial Calculators"
      >
        {CALCULATORS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={active === c.id}
            onClick={() => setActive(c.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active === c.id
                ? 'bg-emerald-600 text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Active Calculator Workspace */}
      {active === 'what_if' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-500 font-medium">
            Hypothetical Projection Only — Simulated scenarios illustrate arithmetic cash-flow effects and are not guaranteed financial outcomes.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                What-If Financial Simulator
              </h2>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Starting Balance (₹)
                </label>
                <input
                  type="number"
                  value={wiStartBal}
                  onChange={(e) => setWiStartBal(Number(e.target.value))}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Monthly Income (₹)
                  </label>
                  <input
                    type="number"
                    value={wiBaseIncome}
                    onChange={(e) => setWiBaseIncome(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Monthly Expense (₹)
                  </label>
                  <input
                    type="number"
                    value={wiBaseExpense}
                    onChange={(e) => setWiBaseExpense(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Income Change (%)
                  </label>
                  <input
                    type="number"
                    value={wiIncDelta}
                    onChange={(e) => setWiIncDelta(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Expense Change (%)
                  </label>
                  <input
                    type="number"
                    value={wiExpDelta}
                    onChange={(e) => setWiExpDelta(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Extra Saving / Mo (₹)
                  </label>
                  <input
                    type="number"
                    value={wiExtraSave}
                    onChange={(e) => setWiExtraSave(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Horizon (Months)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={wiMonths}
                    onChange={(e) => setWiMonths(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--text-muted)]">Baseline Monthly Saving</div>
                  <div className="font-mono text-lg font-bold text-[var(--text-primary)] mt-1">
                    {formatINR(rupeesToPaise(wiResult.baselineMonthlySavings))}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--text-muted)]">Projected Monthly Saving</div>
                  <div className="font-mono text-lg font-bold text-emerald-500 mt-1">
                    {formatINR(rupeesToPaise(wiResult.projectedMonthlySavings))}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-3.5">
                  <div className="text-xs text-[var(--text-muted)]">
                    Hypothetical Balance (Mo {wiMonths})
                  </div>
                  <div className="font-mono text-lg font-bold text-sky-500 mt-1">
                    {formatINR(
                      rupeesToPaise(
                        wiResult.timeline[wiResult.timeline.length - 1]?.simulatedBalance ?? wiStartBal
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={wiResult.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                    <XAxis dataKey="month" tickFormatter={(m) => `M${m}`} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={68} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(v: unknown) => formatINR(Number(v) * 100)}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="baselineBalance" name="Baseline Projection" stroke="#64748B" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="simulatedBalance" name="What-If Projection" stroke="#10B981" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'monthly_savings' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Monthly Savings Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Income (₹)
              </label>
              <input
                type="number"
                value={msIncome}
                onChange={(e) => setMsIncome(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Expenses (₹)
              </label>
              <input
                type="number"
                value={msExpense}
                onChange={(e) => setMsExpense(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Monthly Savings</div>
              <div className="font-mono text-2xl font-bold text-emerald-500 mt-1">
                {formatINR(rupeesToPaise(msResult.monthlySavings))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Annualized Savings</div>
              <div className="font-mono text-xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(msResult.annualSavings))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Savings Rate</div>
              <div className="font-mono text-xl font-bold text-sky-500 mt-1">
                {msResult.savingsRatePercent}%
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'savings_goal' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Savings Goal Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Goal Target (₹)
              </label>
              <input
                type="number"
                value={sgTarget}
                onChange={(e) => setSgTarget(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Already Saved (₹)
              </label>
              <input
                type="number"
                value={sgSaved}
                onChange={(e) => setSgSaved(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Contribution (₹)
              </label>
              <input
                type="number"
                value={sgContrib}
                onChange={(e) => setSgContrib(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Remaining Needed</div>
              <div className="font-mono text-2xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(sgResult.remaining))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Estimated Time to Reach Goal</div>
              <div className="font-mono text-2xl font-bold text-emerald-500 mt-1">
                {sgResult.monthsRequired === null
                  ? 'Enter monthly contribution > ₹0'
                  : `${sgResult.monthsRequired} months (${sgResult.yearsRequired} years)`}
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'budget' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Budget Allocation Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Take-Home Income (₹)
              </label>
              <input
                type="number"
                value={bpIncome}
                onChange={(e) => setBpIncome(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Needs %</label>
                <input
                  type="number"
                  value={bpNeeds}
                  onChange={(e) => setBpNeeds(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Wants %</label>
                <input
                  type="number"
                  value={bpWants}
                  onChange={(e) => setBpWants(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Savings %</label>
                <input
                  type="number"
                  value={bpSavings}
                  onChange={(e) => setBpSavings(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
                />
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Needs Budget</div>
              <div className="font-mono text-xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(bpResult.needsAmount))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Wants Budget</div>
              <div className="font-mono text-xl font-bold text-sky-500 mt-1">
                {formatINR(rupeesToPaise(bpResult.wantsAmount))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Savings & Investments</div>
              <div className="font-mono text-xl font-bold text-emerald-500 mt-1">
                {formatINR(rupeesToPaise(bpResult.savingsAmount))}
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'compound_interest' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Initial Principal (₹)
              </label>
              <input
                type="number"
                value={ciPrincipal}
                onChange={(e) => setCiPrincipal(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Addition (₹)
              </label>
              <input
                type="number"
                value={ciMonthly}
                onChange={(e) => setCiMonthly(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Annual Return (% p.a.)
              </label>
              <input
                type="number"
                step="0.1"
                value={ciRate}
                onChange={(e) => setCiRate(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Years</label>
              <input
                type="number"
                min="1"
                max="50"
                value={ciYears}
                onChange={(e) => setCiYears(Number(e.target.value))}
                className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Total Invested</div>
              <div className="font-mono text-xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(ciResult.totalInvested))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Estimated Compound Interest</div>
              <div className="font-mono text-xl font-bold text-sky-500 mt-1">
                {formatINR(rupeesToPaise(ciResult.interestEarned))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Projected Future Value</div>
              <div className="font-mono text-xl font-bold text-emerald-500 mt-1">
                {formatINR(rupeesToPaise(ciResult.finalAmount))}
              </div>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ciResult.yearlyBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v * 100)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={68} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(v: unknown) => formatINR(Number(v) * 100)}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="invested" name="Total Invested" stroke="#64748B" strokeWidth={2} />
                <Line type="monotone" dataKey="balance" name="Compounded Value" stroke="#10B981" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {active === 'simple_interest' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Simple Interest Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Principal (₹)</label>
              <input
                type="number"
                value={siPrincipal}
                onChange={(e) => setSiPrincipal(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Annual Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={siRate}
                onChange={(e) => setSiRate(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Years</label>
              <input
                type="number"
                value={siYears}
                onChange={(e) => setSiYears(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Total Interest</div>
              <div className="font-mono text-2xl font-bold text-sky-500 mt-1">
                {formatINR(rupeesToPaise(siResult.interest))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Maturity Amount</div>
              <div className="font-mono text-2xl font-bold text-emerald-500 mt-1">
                {formatINR(rupeesToPaise(siResult.totalAmount))}
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'emergency_fund' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Emergency Fund Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Monthly Essential Expenses (₹)
              </label>
              <input
                type="number"
                value={efEssential}
                onChange={(e) => setEfEssential(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Target Months of Coverage
              </label>
              <input
                type="number"
                min="1"
                max="24"
                value={efMonths}
                onChange={(e) => setEfMonths(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Current Emergency Reserve (₹)
              </label>
              <input
                type="number"
                value={efCurrent}
                onChange={(e) => setEfCurrent(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Recommended Target Fund</div>
              <div className="font-mono text-2xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(efResult.recommendedTarget))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Remaining Shortfall</div>
              <div className="font-mono text-2xl font-bold text-amber-500 mt-1">
                {formatINR(rupeesToPaise(efResult.shortfall))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Current Runway</div>
              <div className="font-mono text-xl font-bold text-emerald-500 mt-1">
                {efResult.coverageMonths} months covered
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'expense_reduction' && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Expense Reduction Calculator
            </h2>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Current Monthly Spending (₹)
              </label>
              <input
                type="number"
                value={erCurrent}
                onChange={(e) => setErCurrent(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Target Reduction (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={erPercent}
                onChange={(e) => setErPercent(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Time Horizon (Years)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={erYears}
                onChange={(e) => setErYears(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 font-mono text-sm"
              />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">New Monthly Expense</div>
              <div className="font-mono text-2xl font-bold text-[var(--text-primary)] mt-1">
                {formatINR(rupeesToPaise(erResult.newMonthlyExpense))}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Monthly & Annual Savings</div>
              <div className="font-mono text-xl font-bold text-emerald-500 mt-1">
                {formatINR(rupeesToPaise(erResult.monthlySaved))}/mo ·{' '}
                {formatINR(rupeesToPaise(erResult.annualSaved))}/yr
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] p-4">
              <div className="text-xs text-[var(--text-muted)]">
                Cumulative Savings ({erYears} Years)
              </div>
              <div className="font-mono text-xl font-bold text-sky-500 mt-1">
                {formatINR(rupeesToPaise(erResult.horizonSaved))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
