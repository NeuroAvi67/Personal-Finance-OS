import Dexie, { type EntityTable } from 'dexie';
import type {
  Account,
  AppSetting,
  Budget,
  NetWorthItem,
  NetWorthSnapshot,
  RecurringPayment,
  SavingsGoal,
  Transaction,
} from '../types/finance';

export class MyFinanceOSDatabase extends Dexie {
  accounts!: EntityTable<Account, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  budgets!: EntityTable<Budget, 'id'>;
  savingsGoals!: EntityTable<SavingsGoal, 'id'>;
  recurringPayments!: EntityTable<RecurringPayment, 'id'>;
  netWorthItems!: EntityTable<NetWorthItem, 'id'>;
  netWorthSnapshots!: EntityTable<NetWorthSnapshot, 'id'>;
  settings!: EntityTable<AppSetting, 'key'>;

  constructor(name = 'MyFinanceOSDB') {
    super(name);

    this.version(1).stores({
      accounts: '++id, name, type, createdAt',
      transactions: '++id, type, category, date, accountId, toAccountId, goalId, paymentMethod, createdAt',
      budgets: '++id, category, period, startDate, endDate',
      savingsGoals: '++id, name, targetDate, creationDate',
      recurringPayments: '++id, nextPaymentDate, frequency, category, accountId',
      netWorthItems: '++id, kind, category',
      netWorthSnapshots: '++id, &date',
      settings: '&key',
    });

    // Version 2 migration: add submissionKey index for duplicate-submission prevention
    // and active index for recurring payments, normalizing missing fields safely.
    this.version(2)
      .stores({
        accounts: '++id, name, type, createdAt',
        transactions:
          '++id, type, category, date, accountId, toAccountId, goalId, paymentMethod, submissionKey, createdAt',
        budgets: '++id, category, period, startDate, endDate',
        savingsGoals: '++id, name, targetDate, creationDate',
        recurringPayments: '++id, nextPaymentDate, frequency, category, accountId, active',
        netWorthItems: '++id, kind, category',
        netWorthSnapshots: '++id, &date',
        settings: '&key',
      })
      .upgrade(async (tx) => {
        await tx
          .table('recurringPayments')
          .toCollection()
          .modify((item: Partial<RecurringPayment>) => {
            if (typeof item.active !== 'boolean') {
              item.active = true;
            }
          });
        await tx
          .table('savingsGoals')
          .toCollection()
          .modify((goal: Partial<SavingsGoal>) => {
            if (typeof goal.initialSavedPaise !== 'number') {
              goal.initialSavedPaise = goal.currentSavedPaise ?? 0;
            }
          });
      });
  }
}

export const db = new MyFinanceOSDatabase();
