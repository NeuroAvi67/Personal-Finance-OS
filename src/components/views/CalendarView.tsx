import React, { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { RecurringPayment, Transaction, TransactionType } from '../../types/finance';
import { formatINR, formatINRCompact } from '../../utils/currency';
import { formatDisplayDate, todayISO } from '../../utils/dates';

interface CalendarViewProps {
  transactions: Transaction[];
  recurringPayments: RecurringPayment[];
  onAddOnDate: (type: TransactionType, dateISO: string) => void;
}

type CalendarMode = 'monthly' | 'weekly' | 'daily';

export const CalendarView: React.FC<CalendarViewProps> = ({
  transactions,
  recurringPayments,
  onAddOnDate,
}) => {
  const [mode, setMode] = useState<CalendarMode>('monthly');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayISO());

  const txByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of transactions) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return map;
  }, [transactions]);

  const billsByDate = useMemo(() => {
    const map = new Map<string, RecurringPayment[]>();
    for (const p of recurringPayments) {
      if (!p.active) continue;
      const list = map.get(p.nextPaymentDate) ?? [];
      list.push(p);
      map.set(p.nextPaymentDate, list);
    }
    return map;
  }, [recurringPayments]);

  const gridDays = useMemo(() => {
    if (mode === 'monthly') {
      const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
      const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    if (mode === 'weekly') {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      const end = endOfWeek(cursorDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    return [parseISO(selectedDate)];
  }, [mode, cursorDate, selectedDate]);

  const stepBackward = () => {
    if (mode === 'monthly') setCursorDate((d) => subMonths(d, 1));
    else if (mode === 'weekly') setCursorDate((d) => subWeeks(d, 1));
    else {
      const prev = format(subDays(parseISO(selectedDate), 1), 'yyyy-MM-dd');
      setSelectedDate(prev);
    }
  };

  const stepForward = () => {
    if (mode === 'monthly') setCursorDate((d) => addMonths(d, 1));
    else if (mode === 'weekly') setCursorDate((d) => addWeeks(d, 1));
    else {
      const next = format(addDays(parseISO(selectedDate), 1), 'yyyy-MM-dd');
      setSelectedDate(next);
    }
  };

  const selectedTxs = txByDate.get(selectedDate) ?? [];
  const selectedBills = billsByDate.get(selectedDate) ?? [];

  const currentMonthPrefix = format(cursorDate, 'yyyy-MM');

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] self-start">
          {(['monthly', 'weekly', 'daily'] as CalendarMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                mode === m
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={stepBackward}
            aria-label="Previous calendar period"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display font-semibold text-sm text-[var(--text-primary)] min-w-[140px] text-center">
            {mode === 'monthly'
              ? format(cursorDate, 'MMMM yyyy')
              : mode === 'weekly'
              ? `Week of ${format(startOfWeek(cursorDate, { weekStartsOn: 1 }), 'dd MMM')}`
              : formatDisplayDate(selectedDate)}
          </span>
          <button
            type="button"
            onClick={stepForward}
            aria-label="Next calendar period"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
          {mode !== 'daily' && (
            <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-[11px] font-medium text-[var(--text-muted)]">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
          )}

          <div className={mode === 'daily' ? 'space-y-2' : 'grid grid-cols-7 gap-1.5'}>
            {gridDays.map((dayObj) => {
              const iso = format(dayObj, 'yyyy-MM-dd');
              const isSelected = iso === selectedDate;
              const isCurrentMonth =
                mode !== 'monthly' || iso.startsWith(currentMonthPrefix);
              const dayTxs = txByDate.get(iso) ?? [];
              const dayBills = billsByDate.get(iso) ?? [];
              const dayInc = dayTxs
                .filter((t) => t.type === 'income')
                .reduce((s, t) => s + t.amountPaise, 0);
              const dayExp = dayTxs
                .filter((t) => t.type === 'expense')
                .reduce((s, t) => s + t.amountPaise, 0);
              const daySave = dayTxs
                .filter((t) => t.type === 'goal_contribution')
                .reduce((s, t) => s + t.amountPaise, 0);

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  aria-label={`Select date ${formatDisplayDate(iso)}`}
                  className={`min-h-[68px] sm:min-h-[82px] rounded-xl border p-2 text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)]'
                  } ${!isCurrentMonth ? 'opacity-40' : ''}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {format(dayObj, 'd')}
                    </span>
                    {dayBills.length > 0 && (
                      <span className="text-[10px] font-medium text-amber-500">
                        {dayBills.length} bill{dayBills.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5 text-[10px] font-mono tabular-nums w-full">
                    {dayInc > 0 && (
                      <div className="text-emerald-500 truncate">+{formatINRCompact(dayInc)}</div>
                    )}
                    {dayExp > 0 && (
                      <div className="text-red-500 truncate">-{formatINRCompact(dayExp)}</div>
                    )}
                    {daySave > 0 && (
                      <div className="text-sky-500 truncate">Goal {formatINRCompact(daySave)}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Detail Drawer */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {formatDisplayDate(selectedDate)}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {selectedTxs.length} transaction{selectedTxs.length === 1 ? '' : 's'} ·{' '}
                {selectedBills.length} due bill{selectedBills.length === 1 ? '' : 's'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddOnDate('expense', selectedDate)}
              className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {selectedBills.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-500">Scheduled Recurring Bills</div>
              {selectedBills.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-[var(--text-primary)]">{b.name}</span>
                  <span className="font-mono font-semibold text-amber-500 tabular-nums">
                    {formatINR(b.amountPaise)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {selectedTxs.length === 0 && selectedBills.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              No transactions or scheduled bills on this date.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {selectedTxs.map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--text-primary)] truncate">
                      {tx.title}
                    </div>
                    <div className="text-[var(--text-muted)]">
                      {tx.category} · {tx.paymentMethod}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      tx.type === 'income'
                        ? 'text-emerald-500'
                        : tx.type === 'expense'
                        ? 'text-red-500'
                        : 'text-sky-500'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                    {formatINR(tx.amountPaise)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
