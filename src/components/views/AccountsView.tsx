import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Landmark, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ACCOUNT_TYPES,
  type Account,
  type AccountType,
  type Transaction,
  type TransactionType,
} from '../../types/finance';
import { createAccount, deleteAccount, updateAccount } from '../../db/repository';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

interface AccountsViewProps {
  accounts: Account[];
  transactions: Transaction[];
  onOpenTransfer: (type?: TransactionType) => void;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  transactions,
  onOpenTransfer,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('savings');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + a.currentBalancePaise, 0),
    [accounts]
  );

  const recentTransfers = useMemo(
    () => transactions.filter((t) => t.type === 'transfer').slice(0, 10),
    [transactions]
  );

  const accountNameMap = useMemo(() => {
    const map = new Map<number, string>();
    accounts.forEach((a) => {
      if (a.id != null) map.set(a.id, a.name);
    });
    return map;
  }, [accounts]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('savings');
    setOpeningBalance('0');
    setDescription('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (acc: Account) => {
    setEditing(acc);
    setName(acc.name);
    setType(acc.type);
    setOpeningBalance(String(paiseToRupees(acc.openingBalancePaise)));
    setDescription(acc.description ?? '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const openingNum = Number(openingBalance || '0');
    if (!Number.isFinite(openingNum)) {
      setError('Opening balance must be a valid number.');
      return;
    }
    try {
      if (editing?.id != null) {
        await updateAccount(editing.id, {
          name,
          type,
          openingBalancePaise: rupeesToPaise(openingNum),
          description,
        });
      } else {
        await createAccount({
          name,
          type,
          openingBalancePaise: rupeesToPaise(openingNum),
          description,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save account.');
    }
  };

  const handleDelete = async (acc: Account) => {
    setDeleteError('');
    if (acc.id == null) return;
    try {
      await deleteAccount(acc.id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete account.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[var(--text-muted)]">Combined Liquid Balance</div>
          <div className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
            {formatINR(totalBalance)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {accounts.length >= 2 && (
            <button
              type="button"
              onClick={() => onOpenTransfer('transfer')}
              className="min-h-[42px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-sm font-medium text-[var(--text-primary)] flex items-center gap-2"
            >
              <ArrowLeftRight className="w-4 h-4 text-sky-500" />
              <span>Transfer Funds</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {deleteError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-500"
        >
          {deleteError}
        </div>
      )}

      {accounts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No accounts added yet"
          description="Add your bank savings account, cash wallet, or UPI-linked balance to start tracking every rupee."
          actionLabel="Add First Account"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {accounts.map((acc) => {
            const typeLabel =
              ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label ?? acc.type;
            return (
              <div
                key={acc.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {acc.name}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{typeLabel}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(acc)}
                        aria-label={`Edit account '${acc.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(acc)}
                        aria-label={`Delete account '${acc.name}'`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {acc.description && (
                    <p className="text-xs text-[var(--text-muted)] mt-2 line-clamp-2">
                      {acc.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex items-end justify-between">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Current Balance</div>
                    <div className="font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
                      {formatINR(acc.currentBalancePaise)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--text-muted)]">Opening</div>
                    <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                      {formatINR(acc.openingBalancePaise)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Transfers Section */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Account Transfers
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Internal transfers reconcile balances without inflating income or expenses.
            </p>
          </div>
        </div>
        {recentTransfers.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-3">
            No transfers recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {recentTransfers.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {accountNameMap.get(t.accountId) || 'Source'} →{' '}
                    {accountNameMap.get(t.toAccountId ?? 0) || 'Destination'}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {t.title} · {formatDisplayDate(t.date)} · {t.paymentMethod}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold text-sky-500 tabular-nums shrink-0">
                  {formatINR(t.amountPaise)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Account Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Account' : 'Create Account'}
        subtitle="Track balances across banks, UPI wallets, and physical cash."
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
              htmlFor="acc-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Account Name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., HDFC Savings, Cash Wallet"
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="acc-type"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Account Type
              </label>
              <select
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="acc-opening"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Opening Balance (₹)
              </label>
              <input
                id="acc-opening"
                type="number"
                step="0.01"
                required
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="acc-desc"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Description (Optional)
            </label>
            <input
              id="acc-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Account purpose or bank branch note"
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
              {editing ? 'Update Account' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
