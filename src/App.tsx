import { useEffect, useState } from 'react';
import type { AppRoute, Transaction, TransactionType } from './types/finance';
import { useTheme } from './hooks/useTheme';
import { useFinanceData } from './hooks/useFinanceData';
import { paiseToRupees } from './utils/currency';
import { AppShell, NAV_ITEMS } from './components/layout/AppShell';
import { QuickAddModal } from './components/common/QuickAddModal';
import { OfflineIndicator, SWUpdateBanner } from './components/common/PWAStatus';
import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { AccountsView } from './components/views/AccountsView';
import { BudgetsView } from './components/views/BudgetsView';
import { GoalsView } from './components/views/GoalsView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { ReportsView } from './components/views/ReportsView';
import { RecurringView } from './components/views/RecurringView';
import { CalendarView } from './components/views/CalendarView';
import { NetWorthView } from './components/views/NetWorthView';
import { CalculatorsView } from './components/views/CalculatorsView';

const VALID_ROUTES = new Set<AppRoute>(NAV_ITEMS.map((i) => i.id));

function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.has(raw) ? raw : 'dashboard';
}

export default function App() {
  const { preference, setPreference } = useTheme();
  const {
    accounts,
    transactions,
    budgets,
    goals,
    recurringPayments,
    netWorthItems,
    netWorthSnapshots,
    isLoading,
  } = useFinanceData();

  const [route, setRoute] = useState<AppRoute>(parseHashRoute);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<TransactionType>('expense');
  const [quickAddDate, setQuickAddDate] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const targetHash = `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuickAdd = (
    type: TransactionType = 'expense',
    editing: Transaction | null = null,
    defaultDate?: string
  ) => {
    setQuickAddType(type);
    setEditingTx(editing);
    setQuickAddDate(defaultDate);
    setQuickAddOpen(true);
  };

  const totalBalanceRupees = paiseToRupees(
    accounts.reduce((sum, a) => sum + a.currentBalancePaise, 0)
  );

  return (
    <>
      <AppShell
        currentRoute={route}
        onNavigate={navigate}
        onQuickAdd={() => openQuickAdd('expense', null)}
        themePreference={preference}
        onThemeChange={setPreference}
      >
        {isLoading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading financial workspace">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((k) => (
                <div
                  key={k}
                  className="h-28 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse"
                />
              ))}
            </div>
            <div className="h-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse" />
          </div>
        ) : (
          <>
            {route === 'dashboard' && (
              <DashboardView
                accounts={accounts}
                transactions={transactions}
                budgets={budgets}
                goals={goals}
                recurringPayments={recurringPayments}
                netWorthItems={netWorthItems}
                onOpenQuickAdd={(t) => openQuickAdd(t ?? 'expense', null)}
                onNavigate={navigate}
              />
            )}

            {route === 'transactions' && (
              <TransactionsView
                accounts={accounts}
                transactions={transactions}
                onOpenModal={(type, editing) => openQuickAdd(type ?? 'expense', editing ?? null)}
              />
            )}

            {route === 'accounts' && (
              <AccountsView
                accounts={accounts}
                transactions={transactions}
                onOpenTransfer={(type) => openQuickAdd(type ?? 'transfer', null)}
              />
            )}

            {route === 'budgets' && (
              <BudgetsView budgets={budgets} transactions={transactions} />
            )}

            {route === 'goals' && (
              <GoalsView
                goals={goals}
                accounts={accounts}
                transactions={transactions}
              />
            )}

            {route === 'analytics' && (
              <AnalyticsView
                transactions={transactions}
                budgets={budgets}
                goals={goals}
                snapshots={netWorthSnapshots}
                onQuickAdd={() => openQuickAdd('expense', null)}
              />
            )}

            {route === 'reports' && (
              <ReportsView transactions={transactions} budgets={budgets} />
            )}

            {route === 'recurring' && (
              <RecurringView payments={recurringPayments} accounts={accounts} />
            )}

            {route === 'calendar' && (
              <CalendarView
                transactions={transactions}
                recurringPayments={recurringPayments}
                onAddOnDate={(type, dateISO) => openQuickAdd(type, null, dateISO)}
              />
            )}

            {route === 'net-worth' && (
              <NetWorthView
                accounts={accounts}
                goals={goals}
                items={netWorthItems}
                snapshots={netWorthSnapshots}
              />
            )}

            {route === 'calculators' && (
              <CalculatorsView initialBalanceRupees={totalBalanceRupees} />
            )}
          </>
        )}
      </AppShell>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
          setQuickAddDate(undefined);
        }}
        accounts={accounts}
        goals={goals}
        initialType={quickAddType}
        editingTransaction={editingTx}
        defaultDate={quickAddDate}
      />

      <OfflineIndicator />
      <SWUpdateBanner />
    </>
  );
}
