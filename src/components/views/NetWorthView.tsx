import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import type {
  Account,
  AssetCategory,
  LiabilityCategory,
  NetWorthItem,
  NetWorthSnapshot,
  SavingsGoal,
} from '../../types/finance';
import {
  createNetWorthItem,
  deleteNetWorthItem,
  updateNetWorthItem,
} from '../../db/repository';
import { calculateNetWorth } from '../../engine/calculations';
import { buildNetWorthSeries } from '../../engine/analytics';
import { formatINR, formatINRCompact, paiseToRupees, rupeesToPaise } from '../../utils/currency';
import { Modal } from '../common/Modal';

interface NetWorthViewProps {
  accounts: Account[];
  goals: SavingsGoal[];
  items: NetWorthItem[];
  snapshots: NetWorthSnapshot[];
}

const ASSET_CATEGORIES: AssetCategory[] = [
  'Investments',
  'Savings',
  'Cash',
  'Bank balances',
  'Other assets',
];

const LIABILITY_CATEGORIES: LiabilityCategory[] = [
  'Loans',
  'Credit card dues',
  'Other debts',
];

export const NetWorthView: React.FC<NetWorthViewProps> = ({
  accounts,
  goals,
  items,
  snapshots,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NetWorthItem | null>(null);
  const [kind, setKind] = useState<'asset' | 'liability'>('asset');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory | LiabilityCategory>('Investments');
  const [amountInput, setAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const summary = useMemo(
    () => calculateNetWorth(accounts, goals, items),
    [accounts, goals, items]
  );

  const chartSeries = useMemo(() => buildNetWorthSeries(snapshots), [snapshots]);

  const assets = useMemo(() => items.filter((i) => i.kind === 'asset'), [items]);
  const liabilities = useMemo(() => items.filter((i) => i.kind === 'liability'), [items]);

  const openCreate = (defaultKind: 'asset' | 'liability') => {
    setEditing(null);
    setKind(defaultKind);
    setName('');
    setCategory(defaultKind === 'asset' ? 'Investments' : 'Loans');
    setAmountInput('');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: NetWorthItem) => {
    setEditing(item);
    setKind(item.kind);
    setName(item.name);
    setCategory(item.category);
    setAmountInput(String(paiseToRupees(item.amountPaise)));
    setNotes(item.notes ?? '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const val = Number(amountInput);
    if (!Number.isFinite(val) || val < 0) {
      setError('Amount cannot be negative.');
      return;
    }
    try {
      const payload = {
        name,
        kind,
        category,
        amountPaise: rupeesToPaise(val),
        notes,
      };
      if (editing?.id != null) {
        await updateNetWorthItem(editing.id, payload);
      } else {
        await createNetWorthItem(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save item.');
    }
  };

  const isPotentialDuplicateBankBalance =
    kind === 'asset' && (category === 'Bank balances' || category === 'Cash');

  return (
    <div className="space-y-6">
      {/* Top Net Worth Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Total Assets</div>
          <div className="font-mono text-2xl font-bold text-emerald-500 tabular-nums mt-1.5">
            {formatINR(summary.totalAssetsPaise)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            Accounts {formatINRCompact(summary.trackedAccountsPaise)} · Goals{' '}
            {formatINRCompact(summary.trackedGoalsPaise)} · Manual{' '}
            {formatINRCompact(summary.manualAssetsPaise)}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Total Liabilities</div>
          <div className="font-mono text-2xl font-bold text-red-500 tabular-nums mt-1.5">
            {formatINR(summary.totalLiabilitiesPaise)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            Loans, credit card dues & other debts
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Net Worth (Assets − Liabilities)</span>
            <Wallet className="w-4 h-4 text-sky-500" />
          </div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums mt-1.5 ${
              summary.netWorthPaise >= 0 ? 'text-[var(--text-primary)]' : 'text-red-500'
            }`}
          >
            {formatINR(summary.netWorthPaise)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            Updated automatically on every ledger change
          </div>
        </div>
      </div>

      {/* Duplicate Accounting Safeguard Notice */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-4 py-3 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
        <div>
          Tracked Accounts ({formatINR(summary.trackedAccountsPaise)}) and Savings Goals (
          {formatINR(summary.trackedGoalsPaise)}) are automatically included in Total Assets. To prevent duplicate accounting, only record external assets (such as mutual funds, PPF, FDs, or physical assets) not already tracked as an Account.
        </div>
      </div>

      {/* Historical Net Worth Graph */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
          Historical Net Worth Trajectory
        </h2>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Daily snapshots recorded locally as your balances, investments, and debts evolve.
        </p>
        {chartSeries.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(v * 100)}
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => formatINR(Number(val) * 100)}
                />
                <Area
                  type="monotone"
                  dataKey="netWorth"
                  name="Net Worth"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="url(#nwGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-xs text-[var(--text-muted)]">
            Add an account, asset, or liability to start recording historical net worth snapshots.
          </div>
        )}
      </div>

      {/* Assets & Liabilities Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assets */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Assets</h2>
            <button
              type="button"
              onClick={() => openCreate('asset')}
              className="min-h-[36px] px-3 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-500 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Asset</span>
            </button>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            <div className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-medium text-[var(--text-primary)]">
                  Tracked Accounts ({accounts.length})
                </div>
                <div className="text-[var(--text-muted)]">Auto-synced from Accounts</div>
              </div>
              <div className="font-mono font-semibold text-emerald-500 tabular-nums">
                {formatINR(summary.trackedAccountsPaise)}
              </div>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-medium text-[var(--text-primary)]">
                  Tracked Savings Goals ({goals.length})
                </div>
                <div className="text-[var(--text-muted)]">Auto-synced from Savings Goals</div>
              </div>
              <div className="font-mono font-semibold text-emerald-500 tabular-nums">
                {formatINR(summary.trackedGoalsPaise)}
              </div>
            </div>
            {assets.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-[var(--text-primary)] truncate">
                    {item.name}
                  </div>
                  <div className="text-[var(--text-muted)]">{item.category}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono font-semibold text-emerald-500 tabular-nums">
                    {formatINR(item.amountPaise)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit asset '${item.name}'`}
                    className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => item.id != null && deleteNetWorthItem(item.id)}
                    aria-label={`Delete asset '${item.name}'`}
                    className="p-1.5 text-[var(--text-muted)] hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Liabilities */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Liabilities</h2>
            <button
              type="button"
              onClick={() => openCreate('liability')}
              className="min-h-[36px] px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-500 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Liability</span>
            </button>
          </div>
          {liabilities.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No loans, credit card dues, or debts recorded.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {liabilities.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--text-primary)] truncate">
                      {item.name}
                    </div>
                    <div className="text-[var(--text-muted)]">{item.category}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold text-red-500 tabular-nums">
                      {formatINR(item.amountPaise)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit liability '${item.name}'`}
                      className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => item.id != null && deleteNetWorthItem(item.id)}
                      aria-label={`Delete liability '${item.name}'`}
                      className="p-1.5 text-[var(--text-muted)] hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Asset or Liability Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${kind === 'asset' ? 'Asset' : 'Liability'}` : `Add ${kind === 'asset' ? 'Asset' : 'Liability'}`}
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
              htmlFor="nw-name"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Item Name
            </label>
            <input
              id="nw-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === 'asset' ? 'e.g., PPF Account, Mutual Funds' : 'e.g., Home Loan, Credit Card Dues'}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="nw-cat"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Category
              </label>
              <select
                id="nw-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as AssetCategory | LiabilityCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3 text-sm text-[var(--text-primary)]"
              >
                {(kind === 'asset' ? ASSET_CATEGORIES : LIABILITY_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="nw-amount"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="nw-amount"
                type="number"
                min="0"
                step="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          {isPotentialDuplicateBankBalance && (
            <p className="text-xs text-amber-500">
              Reminder: Bank and Cash balances tracked under Accounts are already counted automatically. Only add separate external balances here.
            </p>
          )}

          <div>
            <label
              htmlFor="nw-notes"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
            >
              Notes (Optional)
            </label>
            <input
              id="nw-notes"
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
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
