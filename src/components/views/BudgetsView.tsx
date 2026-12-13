import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, PieChart, Plus, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, type Budget, type Transaction } from '../../types/finance';
import { createBudget, deleteBudget, updateBudget } from '../../db/repository';
import { evaluateBudgetStatus } from '../../engine/calculations';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { formatDisplayDate, getDateRangeForPreset } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

interface BudgetsViewProps {
  budgets: Budget[];
  transactions: Transaction[];
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({ budgets, transactions }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('OVERALL');
  const [period, setPeriod] = useState<'monthly' | 'weekly' | 'custom'>('monthly');
  const [limitInput, setLimitInput] = useState('');
  const [startDate, setStartDate] = useState(getDateRangeForPreset('this_month').startDate);
  const [endDate, setEndDate] = useState(getDateRangeForPreset('this_month').endDate);
  const [error, setError] = useState('');

  const statuses = useMemo(
    () => budgets.map((b) => evaluateBudgetStatus(b, transactions)),
    [budgets, transactions]
  );

  const openCreate = () => {
    const mRange = getDateRangeForPreset('this_month');
    setEditing(null);
    setName('');
    setCategory('Food');
    setPeriod('monthly');
    setLimitInput('');
    setStartDate(mRange.startDate);
    setEndDate(mRange.endDate);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setName(b.name);
    setCategory(b.category);
    setPeriod(b.period);
    setLimitInput(String(paiseToRupees(b.limitPaise)));
    setStartDate(b.startDate);
    setEndDate(b.endDate);
    setError('');
    setModalOpen(true);
  };

  const handlePeriodChange = (p: 'monthly' | 'weekly' | 'custom') => {
    setPeriod(p);
    if (p === 'monthly') {
      const r = getDateRangeForPreset('this_month');
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    } else if (p === 'weekly') {
      const r = getDateRangeForPreset('this_week');
      setStartDate(r.startDate);
      setEndDate(r.endDate);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const limitNum = Number(limitInput);
    if (!Number.isFinite(limitNum) || limitNum <= 0) {
      setError('Budget limit must be greater than ₹0.');
      return;
    }
    try {
      const payload = {
        name: name.trim() || `${category === 'OVERALL' ? 'Overall' : category} ${period} budget`,
        category,
        period,
        limitPaise: rupeesToPaise(limitNum),
        startDate,
        endDate,
      };
      if (editing?.id != null) {
        await updateBudget(editing.id, payload);
      } else {
        await createBudget(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save budget.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Track monthly overall budgets, category limits, and weekly spending caps against real expenses.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Budget</span>
        </button>
      </div>

      {statuses.length === 0 ? (
        <EmptyState
          icon={PieChart}
          title="No budgets configured"
          description="Set a monthly overall budget or category-specific spending limits like Food, Transport, or Entertainment."
          actionLabel="Create First Budget"
          onAction={openCreate}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {statuses.map(({ budget, spentPaise, remainingPaise, utilisationPercent, status }) => {
              const barWidth = Math.min(100, Math.max(0, utilisationPercent));
              const barColor =
                status === 'exceeded'
                  ? 'bg-red-500'
                  : status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
              const statusColor =
                status === 'exceeded'
                  ? 'text-red-500'
                  : status === 'warning'
                  ? 'text-amber-500'
                  : 'text-emerald-500';
              const statusLabel =
                status === 'exceeded'
                  ? 'Overspent'
                  : status === 'warning'
                  ? 'Approaching Limit'
                  : 'On Track';

              return (
                <div
                  key={budget.id}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {budget.name}
                      </h3>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {budget.category === 'OVERALL' ? 'All Categories' : budget.category} ·{' '}
                        <span className="capitalize">{budget.period}</span> ·{' '}
                        <span className="font-mono">
                          {formatDisplayDate(budget.startDate)} – {formatDisplayDate(budget.endDate)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(budget)}
                        aria-label={`Edit budget '${budget.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => budget.id != null && deleteBudget(budget.id)}
                        aria-label={`Delete budget '${budget.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={`font-medium flex items-center gap-1.5 ${statusColor}`}>
                        {status === 'healthy' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        <span>{statusLabel}</span>
                      </span>
                      <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                        {utilisationPercent}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
                    <div>
                      <div className="text-[var(--text-muted)]">Budget</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                        {formatINR(budget.limitPaise)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[var(--text-muted)]">Spent</div>
                      <div className="font-mono font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                        {formatINR(spentPaise)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[var(--text-muted)]">Remaining</div>
                      <div
                        className={`font-mono font-semibold tabular-nums mt-0.5 ${
                          remainingPaise < 0 ? 'text-red-500' : 'text-emerald-500'
                        }`}
                      >
                        {formatINR(remainingPaise)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Budget History & Performance Table */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Budget Performance Ledger
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <th className="py-3 px-4">Budget</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4 text-right">Planned</th>
                    <th className="py-3 px-4 text-right">Actual</th>
                    <th className="py-3 px-4 text-right">Variance</th>
                    <th className="py-3 px-4 text-right">Utilisation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {statuses.map(({ budget, spentPaise, remainingPaise, utilisationPercent, status }) => (
                    <tr key={budget.id}>
                      <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                        {budget.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--text-muted)]">
                        {formatDisplayDate(budget.startDate)} – {formatDisplayDate(budget.endDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatINR(budget.limitPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatINR(spentPaise)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums ${
                          remainingPaise < 0 ? 'text-red-500' : 'text-emerald-500'
                        }`}
                      >
                        {formatINR(remainingPaise)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                          status === 'exceeded'
                            ? 'text-red-500'
                            : status === 'warning'
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {utilisationPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Budget' : 'Create Budget'}
        subtitle="Compare planned limits against actual categorized expenses."
      >
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
          >
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="budget-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Budget Name
            </label>
            <input
              id="budget-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Monthly Food Budget"
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="budget-category"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Category
              </label>
              <select
                id="budget-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="OVERALL">Overall (All Expenses)</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="budget-period"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Budget Period
              </label>
              <select
                id="budget-period"
                value={period}
                onChange={(e) => handlePeriodChange(e.target.value as 'monthly' | 'weekly' | 'custom')}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom Dates</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="budget-limit"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Budget Limit (₹ INR)
              </label>
              <input
                id="budget-limit"
                type="number"
                min="1"
                step="0.01"
                required
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                placeholder="5000"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="budget-start"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Start Date
              </label>
              <input
                id="budget-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="budget-end"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                End Date
              </label>
              <input
                id="budget-end"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              {editing ? 'Update Budget' : 'Save Budget'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
