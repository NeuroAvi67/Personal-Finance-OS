import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';

export function useFinanceData() {
  const accounts = useLiveQuery(() => db.accounts.orderBy('id').toArray(), []);
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('date').reverse().toArray(),
    []
  );
  const budgets = useLiveQuery(() => db.budgets.orderBy('id').toArray(), []);
  const goals = useLiveQuery(() => db.savingsGoals.orderBy('id').toArray(), []);
  const recurringPayments = useLiveQuery(
    () => db.recurringPayments.orderBy('nextPaymentDate').toArray(),
    []
  );
  const netWorthItems = useLiveQuery(() => db.netWorthItems.orderBy('id').toArray(), []);
  const netWorthSnapshots = useLiveQuery(
    () => db.netWorthSnapshots.orderBy('date').toArray(),
    []
  );

  const isLoading =
    accounts === undefined ||
    transactions === undefined ||
    budgets === undefined ||
    goals === undefined ||
    recurringPayments === undefined ||
    netWorthItems === undefined ||
    netWorthSnapshots === undefined;

  return {
    accounts: accounts ?? [],
    transactions: transactions ?? [],
    budgets: budgets ?? [],
    goals: goals ?? [],
    recurringPayments: recurringPayments ?? [],
    netWorthItems: netWorthItems ?? [],
    netWorthSnapshots: netWorthSnapshots ?? [],
    isLoading,
  };
}
