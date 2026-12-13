import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  Laptop,
  Pencil,
  Plane,
  Plus,
  Shield,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { Account, SavingsGoal, Transaction } from '../../types/finance';
import {
  createSavingsGoal,
  createTransaction,
  deleteSavingsGoal,
  updateSavingsGoal,
} from '../../db/repository';
import { calculateGoalProgress } from '../../engine/calculations';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { formatDisplayDate, todayISO } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

interface GoalsViewProps {
  goals: SavingsGoal[];
  accounts: Account[];
  transactions: Transaction[];
}

const GOAL_ICONS: { id: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Target', label: 'General Target', icon: Target },
  { id: 'Shield', label: 'Emergency Fund', icon: Shield },
  { id: 'Laptop', label: 'New Computer', icon: Laptop },
  { id: 'GraduationCap', label: 'Education', icon: GraduationCap },
  { id: 'Plane', label: 'Travel', icon: Plane },
  { id: 'Wallet', label: 'Personal Savings', icon: Wallet },
];

export const GoalsView: React.FC<GoalsViewProps> = ({ goals, accounts, transactions }) => {
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialSaved, setInitialSaved] = useState('0');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Target');
  const [error, setError] = useState('');

  // Contribution modal state
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribAccountId, setContribAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [contribDate, setContribDate] = useState(todayISO());
  const [contribNotes, setContribNotes] = useState('');
  const [contribError, setContribError] = useState('');

  const progressList = useMemo(
    () => goals.map((g) => calculateGoalProgress(g, transactions)),
    [goals, transactions]
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setInitialSaved('0');
    setTargetDate('2027-12-31');
    setDescription('');
    setIcon('Target');
    setError('');
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmount(String(paiseToRupees(g.targetAmountPaise)));
    setInitialSaved(String(paiseToRupees(g.initialSavedPaise)));
    setTargetDate(g.targetDate);
    setDescription(g.description ?? '');
    setIcon(g.icon || 'Target');
    setError('');
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const tVal = Number(targetAmount);
    const iVal = Number(initialSaved || '0');
    if (!Number.isFinite(tVal) || tVal <= 0) {
      setError('Target amount must be greater than ₹0.');
      return;
    }
    if (!Number.isFinite(iVal) || iVal < 0) {
      setError('Initial saved amount cannot be negative.');
      return;
    }
    try {
      if (editing?.id != null) {
        await updateSavingsGoal(editing.id, {
          name,
          targetAmountPaise: rupeesToPaise(tVal),
          initialSavedPaise: rupeesToPaise(iVal),
          targetDate,
          description,
          icon,
        });
      } else {
        await createSavingsGoal({
          name,
          targetAmountPaise: rupeesToPaise(tVal),
          initialSavedPaise: rupeesToPaise(iVal),
          targetDate,
          description,
          icon,
        });
      }
      setGoalModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    }
  };

  const openContribute = (g: SavingsGoal) => {
    setContribGoal(g);
    setContribAmount('');
    setContribAccountId(accounts[0]?.id ?? 0);
    setContribDate(todayISO());
    setContribNotes('');
    setContribError('');
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal?.id) return;
    setContribError('');
    const val = Number(contribAmount);
    if (!Number.isFinite(val) || val <= 0) {
      setContribError('Contribution amount must be greater than ₹0.');
      return;
    }
    if (!contribAccountId) {
      setContribError('Please create or select an account to fund this contribution.');
      return;
    }
    try {
      await createTransaction({
        type: 'goal_contribution',
        title: `Contribution to ${contribGoal.name}`,
        amountPaise: rupeesToPaise(val),
        category: 'Savings Goal',
        date: contribDate,
        accountId: contribAccountId,
        goalId: contribGoal.id,
        paymentMethod: 'Bank Transfer',
        notes: contribNotes,
        submissionKey: `goal-${contribGoal.id}-${Date.now()}-${Math.random()}`,
      });
      setContribGoal(null);
    } catch (err) {
      setContribError(err instanceof Error ? err.message : 'Unable to add contribution.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-muted)]">
          Contributions transfer funds from your chosen account into your goal without double counting as an expense.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {progressList.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          description="Plan for an Emergency Fund, New Computer, Education, or Travel and track milestones at 25%, 50%, 75%, and 100%."
          actionLabel="Create First Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {progressList.map(
            ({
              goal,
              percentCompleted,
              remainingPaise,
              milestones,
              estimatedCompletionDate,
            }) => {
              const IconComp =
                GOAL_ICONS.find((i) => i.id === goal.icon)?.icon ?? Target;
              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                        <IconComp className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                          {goal.name}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          Target by {formatDisplayDate(goal.targetDate)} · Created{' '}
                          {formatDisplayDate(goal.creationDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        aria-label={`Edit goal '${goal.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goal.id != null && deleteSavingsGoal(goal.id)}
                        aria-label={`Delete goal '${goal.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="text-xs text-[var(--text-muted)]">{goal.description}</p>
                  )}

                  {/* Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-mono font-semibold text-emerald-500 tabular-nums">
                        {formatINR(goal.currentSavedPaise)} saved
                      </span>
                      <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                        {percentCompleted}% of {formatINR(goal.targetAmountPaise)}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${percentCompleted}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones 25 / 50 / 75 / 100 */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                    {(
                      [
                        { key: '25%', hit: milestones.p25 },
                        { key: '50%', hit: milestones.p50 },
                        { key: '75%', hit: milestones.p75 },
                        { key: '100%', hit: milestones.p100 },
                      ] as const
                    ).map((m) => (
                      <div
                        key={m.key}
                        className={`py-1.5 rounded-lg border flex items-center justify-center gap-1 font-mono ${
                          m.hit
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 font-semibold'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {m.hit && <CheckCircle2 className="w-3 h-3" />}
                        <span>{m.key}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[var(--text-muted)]">
                      <div>
                        Remaining:{' '}
                        <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {formatINR(remainingPaise)}
                        </span>
                      </div>
                      <div className="mt-0.5">
                        {remainingPaise === 0
                          ? 'Goal completed!'
                          : estimatedCompletionDate
                          ? `Est. completion: ${formatDisplayDate(estimatedCompletionDate)}`
                          : 'Add contributions to estimate completion date'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openContribute(goal)}
                      className="min-h-[40px] px-4 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-500 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      + Contribute
                    </button>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
          >
            {error}
          </div>
        )}
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label
              htmlFor="goal-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Goal Name
            </label>
            <input
              id="goal-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Emergency Fund, New Computer"
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="goal-target"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Target Amount (₹)
              </label>
              <input
                id="goal-target"
                type="number"
                min="1"
                step="0.01"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-initial"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Starting Saved Amount (₹)
              </label>
              <input
                id="goal-initial"
                type="number"
                min="0"
                step="0.01"
                value={initialSaved}
                onChange={(e) => setInitialSaved(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-date"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Target Date
              </label>
              <input
                id="goal-date"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-icon"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Goal Icon
              </label>
              <select
                id="goal-icon"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {GOAL_ICONS.map((gi) => (
                  <option key={gi.id} value={gi.id}>
                    {gi.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-desc"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Description (Optional)
            </label>
            <input
              id="goal-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Purpose or target milestone notes"
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              {editing ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contribute to Goal Modal */}
      <Modal
        open={!!contribGoal}
        onClose={() => setContribGoal(null)}
        title={`Contribute to ${contribGoal?.name ?? 'Goal'}`}
        subtitle="Deducts from the selected account and adds to goal savings."
      >
        {contribError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
          >
            {contribError}
          </div>
        )}
        <form onSubmit={handleContribute} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="contrib-amount"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="contrib-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={contribAmount}
                onChange={(e) => setContribAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="contrib-date"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Date
              </label>
              <input
                id="contrib-date"
                type="date"
                required
                value={contribDate}
                onChange={(e) => setContribDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contrib-account"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Source Account
            </label>
            <select
              id="contrib-account"
              required
              value={contribAccountId}
              onChange={(e) => setContribAccountId(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
            >
              {accounts.length === 0 ? (
                <option value={0}>No accounts available — create one first</option>
              ) : (
                accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatINR(a.currentBalancePaise)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="contrib-notes"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Notes (Optional)
            </label>
            <input
              id="contrib-notes"
              type="text"
              value={contribNotes}
              onChange={(e) => setContribNotes(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
            >
              Add Contribution
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
