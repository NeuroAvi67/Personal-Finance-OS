import React, { useMemo, useState } from 'react';
import { Check, Pause, Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type Account,
  type PaymentMethod,
  type RecurringFrequency,
  type RecurringPayment,
} from '../../types/finance';
import {
  createRecurringPayment,
  deleteRecurringPayment,
  recordRecurringPaymentAsPaid,
  updateRecurringPayment,
} from '../../db/repository';
import { calculateRecurringMonthlyEquivalentPaise } from '../../engine/calculations';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { formatDisplayDate, todayISO } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

interface RecurringViewProps {
  payments: RecurringPayment[];
  accounts: Account[];
}

export const RecurringView: React.FC<RecurringViewProps> = ({ payments, accounts }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringPayment | null>(null);
  const [name, setName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDate, setNextDate] = useState(todayISO());
  const [category, setCategory] = useState<string>('Subscriptions');
  const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const today = todayISO();
  const monthlyEquivalent = useMemo(
    () => calculateRecurringMonthlyEquivalentPaise(payments),
    [payments]
  );

  const overduePayments = useMemo(
    () => payments.filter((p) => p.active && p.nextPaymentDate < today),
    [payments, today]
  );

  const accountMap = useMemo(() => {
    const map = new Map<number, string>();
    accounts.forEach((a) => {
      if (a.id != null) map.set(a.id, a.name);
    });
    return map;
  }, [accounts]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAmountInput('');
    setFrequency('monthly');
    setNextDate(todayISO());
    setCategory('Subscriptions');
    setAccountId(accounts[0]?.id ?? 0);
    setPaymentMethod('UPI');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p: RecurringPayment) => {
    setEditing(p);
    setName(p.name);
    setAmountInput(String(paiseToRupees(p.amountPaise)));
    setFrequency(p.frequency);
    setNextDate(p.nextPaymentDate);
    setCategory(p.category);
    setAccountId(p.accountId);
    setPaymentMethod(p.paymentMethod);
    setNotes(p.notes ?? '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Amount must be greater than ₹0.');
      return;
    }
    if (!accountId) {
      setError('Please create or select an account first.');
      return;
    }
    try {
      const payload = {
        name,
        amountPaise: rupeesToPaise(amt),
        frequency,
        nextPaymentDate: nextDate,
        category,
        accountId,
        paymentMethod,
        notes,
        active: editing ? editing.active : true,
      };
      if (editing?.id != null) {
        await updateRecurringPayment(editing.id, payload);
      } else {
        await createRecurringPayment(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save recurring payment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Monthly Recurring Equivalent</div>
            <div className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
              {formatINR(monthlyEquivalent)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Overdue Items</div>
            <div
              className={`font-mono text-2xl font-bold tabular-nums mt-0.5 ${
                overduePayments.length > 0 ? 'text-red-500' : 'text-emerald-500'
              }`}
            >
              {overduePayments.length}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Recurring Bill</span>
        </button>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Payments are tracked for visibility and never initiated automatically. Use &ldquo;Log Paid&rdquo; when you pay a bill to record the expense and advance its next due date.
      </p>

      {payments.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring payments or subscriptions"
          description="Track rent, broadband, mobile recharge, insurance, and streaming subscriptions in one place."
          actionLabel="Add First Recurring Bill"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {payments.map((p) => {
            const isOverdue = p.active && p.nextPaymentDate < today;
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {p.name}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {p.category} · <span className="capitalize">{p.frequency}</span> ·{' '}
                        {accountMap.get(p.accountId) || 'Account'}
                      </p>
                    </div>
                    <div className="font-mono text-base font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                      {formatINR(p.amountPaise)}
                    </div>
                  </div>
                  {p.notes && (
                    <p className="text-xs text-[var(--text-muted)] mt-2">{p.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span
                      className={
                        !p.active
                          ? 'text-[var(--text-muted)]'
                          : isOverdue
                          ? 'text-red-500 font-semibold'
                          : 'text-[var(--text-secondary)]'
                      }
                    >
                      {!p.active
                        ? 'Paused'
                        : isOverdue
                        ? `Overdue · ${formatDisplayDate(p.nextPaymentDate)}`
                        : `Next · ${formatDisplayDate(p.nextPaymentDate)}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {p.active && (
                      <button
                        type="button"
                        onClick={() => p.id != null && recordRecurringPaymentAsPaid(p.id)}
                        aria-label={`Log paid for '${p.name}'`}
                        className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-500 text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Log Paid</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        p.id != null && updateRecurringPayment(p.id, { active: !p.active })
                      }
                      aria-label={p.active ? `Pause '${p.name}'` : `Resume '${p.name}'`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {p.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit '${p.name}'`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => p.id != null && deleteRecurringPayment(p.id)}
                      aria-label={`Delete '${p.name}'`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Recurring Payment' : 'Add Recurring Payment'}
      >
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
          >
            {error}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="rec-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Payment Name
            </label>
            <input
              id="rec-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Home Rent, Fiber Broadband"
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="rec-amount"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="rec-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="rec-freq"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Frequency
              </label>
              <select
                id="rec-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annually">Annually</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="rec-date"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Next Payment Date
              </label>
              <input
                id="rec-date"
                type="date"
                required
                value={nextDate}
                onChange={(e) => setNextDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="rec-cat"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Category
              </label>
              <select
                id="rec-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="rec-acc"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Account
              </label>
              <select
                id="rec-acc"
                value={accountId}
                onChange={(e) => setAccountId(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {accounts.length === 0 ? (
                  <option value={0}>Create an account first</option>
                ) : (
                  accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label
                htmlFor="rec-method"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Payment Method
              </label>
              <select
                id="rec-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="rec-notes"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Notes (Optional)
            </label>
            <input
              id="rec-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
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
              Save Recurring Bill
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
