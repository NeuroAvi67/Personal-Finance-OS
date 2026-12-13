import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ArrowDownLeft, ArrowUpRight, Plus, Target } from 'lucide-react';
import {
  ACCOUNT_TYPES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type Account,
  type AccountType,
  type PaymentMethod,
  type SavingsGoal,
  type Transaction,
  type TransactionType,
} from '../../types/finance';
import {
  createAccount,
  createTransaction,
  updateTransaction,
} from '../../db/repository';
import { paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { todayISO } from '../../utils/dates';
import { Modal } from './Modal';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  accounts: Account[];
  goals: SavingsGoal[];
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  defaultDate?: string;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  onClose,
  accounts,
  goals,
  initialType = 'expense',
  editingTransaction = null,
  defaultDate,
}) => {
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(defaultDate || todayISO());
  const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);
  const [toAccountId, setToAccountId] = useState<number>(accounts[1]?.id ?? 0);
  const [goalId, setGoalId] = useState<number>(goals[0]?.id ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [submissionKey, setSubmissionKey] = useState(() => `sub-${Date.now()}-${Math.random()}`);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline quick account creation if user has no accounts yet
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<AccountType>('savings');
  const [newAccOpening, setNewAccOpening] = useState('0');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSubmitting(false);
    setSubmissionKey(`sub-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    if (editingTransaction) {
      setTxType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmountInput(String(paiseToRupees(editingTransaction.amountPaise)));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setAccountId(editingTransaction.accountId);
      setToAccountId(editingTransaction.toAccountId ?? accounts[1]?.id ?? 0);
      setGoalId(editingTransaction.goalId ?? goals[0]?.id ?? 0);
      setPaymentMethod(editingTransaction.paymentMethod);
      setDescription(editingTransaction.description ?? '');
      setNotes(editingTransaction.notes ?? '');
      setShowNewAccount(false);
    } else {
      setTxType(initialType);
      setTitle('');
      setAmountInput('');
      setCategory(
        initialType === 'income'
          ? INCOME_CATEGORIES[0]
          : initialType === 'expense'
          ? EXPENSE_CATEGORIES[0]
          : initialType === 'transfer'
          ? 'Transfer'
          : 'Savings Goal'
      );
      setDate(defaultDate || todayISO());
      setAccountId(accounts[0]?.id ?? 0);
      setToAccountId(accounts.find((a) => a.id !== accounts[0]?.id)?.id ?? 0);
      setGoalId(goals[0]?.id ?? 0);
      setPaymentMethod(initialType === 'income' ? 'Bank Transfer' : 'UPI');
      setDescription('');
      setNotes('');
      setShowNewAccount(accounts.length === 0);
    }
  }, [open, editingTransaction, initialType, accounts, goals, defaultDate]);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setTxType(nextType);
    setError('');
    if (nextType === 'income') {
      setCategory(INCOME_CATEGORIES[0]);
    } else if (nextType === 'expense') {
      setCategory(EXPENSE_CATEGORIES[0]);
    } else if (nextType === 'transfer') {
      setCategory('Transfer');
      if (!toAccountId || toAccountId === accountId) {
        const other = accounts.find((a) => a.id !== accountId);
        if (other?.id) setToAccountId(other.id);
      }
    } else if (nextType === 'goal_contribution') {
      setCategory('Savings Goal');
      if (!goalId && goals[0]?.id) setGoalId(goals[0].id);
    }
  };

  const handleQuickCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const openingNum = Number(newAccOpening || '0');
      if (Number.isNaN(openingNum)) {
        setError('Opening balance must be a valid number.');
        return;
      }
      const createdId = await createAccount({
        name: newAccName,
        type: newAccType,
        openingBalancePaise: rupeesToPaise(openingNum),
        description: 'Created from quick transaction form',
      });
      setAccountId(createdId);
      setNewAccName('');
      setNewAccOpening('0');
      setShowNewAccount(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter an amount greater than ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: txType,
        title: title.trim() || (txType === 'transfer' ? 'Account Transfer' : txType === 'goal_contribution' ? 'Goal Contribution' : ''),
        amountPaise: rupeesToPaise(parsedAmount),
        category,
        date,
        accountId,
        toAccountId: txType === 'transfer' ? toAccountId : undefined,
        goalId: txType === 'goal_contribution' ? goalId : undefined,
        paymentMethod,
        description,
        notes,
        submissionKey: editingTransaction ? undefined : submissionKey,
      };

      if (editingTransaction?.id != null) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await createTransaction(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
      setSubmitting(false);
    }
  };

  const typeTabs: { id: TransactionType; label: string; icon: React.ReactNode }[] = [
    { id: 'expense', label: 'Expense', icon: <ArrowUpRight className="w-4 h-4" /> },
    { id: 'income', label: 'Income', icon: <ArrowDownLeft className="w-4 h-4" /> },
    { id: 'transfer', label: 'Transfer', icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: 'goal_contribution', label: 'Goal Save', icon: <Target className="w-4 h-4" /> },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
      subtitle="All records are stored privately on your device in IndexedDB."
    >
      {!editingTransaction && (
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)] mb-4"
          role="tablist"
          aria-label="Transaction Type"
        >
          {typeTabs.map((t) => {
            const active = txType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTypeSwitch(t.id)}
                className={`min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm border border-[var(--border-hairline)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500"
        >
          {error}
        </div>
      )}

      {showNewAccount ? (
        <form onSubmit={handleQuickCreateAccount} className="space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Create your first account
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Every income, expense, or transfer links to an account so balances stay reconciled.
            </p>
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g., HDFC Savings, Cash Wallet"
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Account Type
                  </label>
                  <select
                    value={newAccType}
                    onChange={(e) => setNewAccType(e.target.value as AccountType)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  >
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Opening Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newAccOpening}
                    onChange={(e) => setNewAccOpening(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-4">
              {accounts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowNewAccount(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)]"
                >
                  Back
                </button>
              )}
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
              >
                Create Account & Continue
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="tx-title"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                {txType === 'income'
                  ? 'Income Title'
                  : txType === 'expense'
                  ? 'Expense Title'
                  : txType === 'transfer'
                  ? 'Transfer Label'
                  : 'Contribution Title'}
              </label>
              <input
                id="tx-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  txType === 'income'
                    ? 'e.g., Monthly Salary, UI Design Project'
                    : txType === 'expense'
                    ? 'e.g., Grocery Run, Metro Card Topup'
                    : txType === 'transfer'
                    ? 'e.g., Savings to UPI Wallet'
                    : 'e.g., Monthly Emergency Fund Deposit'
                }
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Amount (₹ INR)
              </label>
              <input
                id="tx-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {(txType === 'income' || txType === 'expense') && (
              <div>
                <label
                  htmlFor="tx-category"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  Category
                </label>
                <select
                  id="tx-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="tx-account"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {txType === 'transfer' ? 'From Account' : 'Account'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewAccount(true)}
                  className="text-[11px] font-medium text-emerald-500 hover:text-emerald-400 flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> New Account
                </button>
              </div>
              <select
                id="tx-account"
                required
                value={accountId}
                onChange={(e) => setAccountId(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {txType === 'transfer' && (
              <div>
                <label
                  htmlFor="tx-to-account"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  To Account
                </label>
                <select
                  id="tx-to-account"
                  required
                  value={toAccountId}
                  onChange={(e) => setToAccountId(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value={0}>Select destination account</option>
                  {accounts
                    .filter((a) => a.id !== accountId)
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {txType === 'goal_contribution' && (
              <div>
                <label
                  htmlFor="tx-goal"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  Savings Goal
                </label>
                <select
                  id="tx-goal"
                  required
                  value={goalId}
                  onChange={(e) => setGoalId(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value={0}>Select savings goal</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="tx-method"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Payment Method
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {txType === 'income' && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="tx-description"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  Description
                </label>
                <input
                  id="tx-description"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Source, client, or payout reference"
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="tx-notes"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Optional Notes
              </label>
              <textarea
                id="tx-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional details or context..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {txType === 'transfer' && (
            <p className="text-xs text-[var(--text-muted)]">
              Transfers move funds between accounts without inflating your income or expenses.
            </p>
          )}
          {txType === 'goal_contribution' && (
            <p className="text-xs text-[var(--text-muted)]">
              Goal contributions allocate funds from your account into your goal without double counting as an expense.
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {submitting
                ? 'Saving...'
                : editingTransaction
                ? 'Save Changes'
                : 'Save Transaction'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
