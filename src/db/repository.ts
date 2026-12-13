import { db, MyFinanceOSDatabase } from './database';
import {
  calculateAccountBalanceFromLedger,
  calculateGoalSavedFromLedger,
  calculateNetWorth,
} from '../engine/calculations';
import type {
  Account,
  AccountType,
  Budget,
  NetWorthItem,
  PaymentMethod,
  RecurringPayment,
  SavingsGoal,
  TransactionType,
} from '../types/finance';
import { advanceRecurringDate, todayISO } from '../utils/dates';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class DuplicateSubmissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateSubmissionError';
  }
}

function nowISO(): string {
  return new Date().toISOString();
}

export async function recomputeAllDerivedBalances(database: MyFinanceOSDatabase = db) {
  const [accounts, goals, transactions, netWorthItems] = await Promise.all([
    database.accounts.toArray(),
    database.savingsGoals.toArray(),
    database.transactions.toArray(),
    database.netWorthItems.toArray(),
  ]);

  const updatedAccounts = accounts.map((acc) => ({
    ...acc,
    currentBalancePaise: calculateAccountBalanceFromLedger(acc, transactions),
  }));

  const updatedGoals = goals.map((goal) => ({
    ...goal,
    currentSavedPaise: calculateGoalSavedFromLedger(goal, transactions),
  }));

  for (const acc of updatedAccounts) {
    if (acc.id != null) {
      await database.accounts.update(acc.id, {
        currentBalancePaise: acc.currentBalancePaise,
      });
    }
  }

  for (const goal of updatedGoals) {
    if (goal.id != null) {
      await database.savingsGoals.update(goal.id, {
        currentSavedPaise: goal.currentSavedPaise,
      });
    }
  }

  const nwSummary = calculateNetWorth(updatedAccounts, updatedGoals, netWorthItems);
  const date = todayISO();
  const existingSnap = await database.netWorthSnapshots.where('date').equals(date).first();
  if (existingSnap?.id != null) {
    await database.netWorthSnapshots.update(existingSnap.id, {
      totalAssetsPaise: nwSummary.totalAssetsPaise,
      totalLiabilitiesPaise: nwSummary.totalLiabilitiesPaise,
      netWorthPaise: nwSummary.netWorthPaise,
    });
  } else {
    await database.netWorthSnapshots.add({
      date,
      totalAssetsPaise: nwSummary.totalAssetsPaise,
      totalLiabilitiesPaise: nwSummary.totalLiabilitiesPaise,
      netWorthPaise: nwSummary.netWorthPaise,
      createdAt: nowISO(),
    });
  }
}

// --- ACCOUNTS ---

export async function createAccount(
  input: {
    name: string;
    type: AccountType;
    openingBalancePaise: number;
    description?: string;
  },
  database: MyFinanceOSDatabase = db
): Promise<number> {
  const name = input.name.trim();
  if (!name) throw new ValidationError('Account name is required.');
  if (!Number.isFinite(input.openingBalancePaise)) {
    throw new ValidationError('Opening balance must be a valid amount.');
  }

  const ts = nowISO();
  return database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const id = await database.accounts.add({
        name,
        type: input.type,
        openingBalancePaise: Math.round(input.openingBalancePaise),
        currentBalancePaise: Math.round(input.openingBalancePaise),
        description: input.description?.trim() || '',
        createdAt: ts,
        updatedAt: ts,
      });
      await recomputeAllDerivedBalances(database);
      return id as number;
    }
  );
}

export async function updateAccount(
  id: number,
  input: Partial<Pick<Account, 'name' | 'type' | 'openingBalancePaise' | 'description'>>,
  database: MyFinanceOSDatabase = db
) {
  if (input.name !== undefined && !input.name.trim()) {
    throw new ValidationError('Account name cannot be empty.');
  }
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const existing = await database.accounts.get(id);
      if (!existing) throw new ValidationError('Account not found.');
      await database.accounts.update(id, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.openingBalancePaise !== undefined
          ? { openingBalancePaise: Math.round(input.openingBalancePaise) }
          : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        updatedAt: nowISO(),
      });
      await recomputeAllDerivedBalances(database);
    }
  );
}

export async function deleteAccount(id: number, database: MyFinanceOSDatabase = db) {
  const linkedCount = await database.transactions
    .filter((tx) => tx.accountId === id || tx.toAccountId === id)
    .count();
  if (linkedCount > 0) {
    throw new ValidationError(
      `Cannot delete account with ${linkedCount} linked transaction(s). Reassign or delete those transactions first.`
    );
  }
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      await database.accounts.delete(id);
      await recomputeAllDerivedBalances(database);
    }
  );
}

// --- TRANSACTIONS (INCOME, EXPENSE, TRANSFER, GOAL CONTRIBUTION) ---

export interface TransactionInput {
  type: TransactionType;
  title: string;
  amountPaise: number;
  category: string;
  date: string;
  accountId: number;
  toAccountId?: number;
  goalId?: number;
  paymentMethod: PaymentMethod;
  description?: string;
  notes?: string;
  submissionKey?: string;
}

function validateTransactionInput(input: TransactionInput) {
  if (!input.title.trim()) throw new ValidationError('Title is required.');
  if (!Number.isFinite(input.amountPaise) || input.amountPaise <= 0) {
    throw new ValidationError('Amount must be greater than ₹0.');
  }
  if (!input.date) throw new ValidationError('Date is required.');
  if (!input.accountId) throw new ValidationError('Please select an account.');
  if (input.type === 'transfer') {
    if (!input.toAccountId) throw new ValidationError('Please select a destination account.');
    if (input.toAccountId === input.accountId) {
      throw new ValidationError('Source and destination accounts must be different.');
    }
  }
  if (input.type === 'goal_contribution' && !input.goalId) {
    throw new ValidationError('Please select a savings goal.');
  }
}

export async function createTransaction(
  input: TransactionInput,
  database: MyFinanceOSDatabase = db
): Promise<number> {
  validateTransactionInput(input);
  const roundedAmount = Math.round(input.amountPaise);
  const title = input.title.trim();

  return database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      if (input.submissionKey) {
        const dup = await database.transactions
          .where('submissionKey')
          .equals(input.submissionKey)
          .first();
        if (dup) {
          throw new DuplicateSubmissionError('Duplicate submission prevented.');
        }
      }

      // Guard against rapid identical submissions within 5 seconds
      const fiveSecondsAgo = new Date(Date.now() - 5000).toISOString();
      const recentMatch = await database.transactions
        .filter(
          (tx) =>
            tx.createdAt >= fiveSecondsAgo &&
            tx.type === input.type &&
            tx.title === title &&
            tx.amountPaise === roundedAmount &&
            tx.date === input.date &&
            tx.accountId === input.accountId
        )
        .first();
      if (recentMatch) {
        throw new DuplicateSubmissionError(
          'Identical transaction was just recorded. Duplicate prevented.'
        );
      }

      const sourceAccount = await database.accounts.get(input.accountId);
      if (!sourceAccount) throw new ValidationError('Selected account does not exist.');
      if (input.type === 'transfer' && input.toAccountId) {
        const dest = await database.accounts.get(input.toAccountId);
        if (!dest) throw new ValidationError('Destination account does not exist.');
      }
      if (input.type === 'goal_contribution' && input.goalId) {
        const goal = await database.savingsGoals.get(input.goalId);
        if (!goal) throw new ValidationError('Selected savings goal does not exist.');
      }

      const ts = nowISO();
      const id = await database.transactions.add({
        type: input.type,
        title,
        amountPaise: roundedAmount,
        category: input.category || (input.type === 'transfer' ? 'Transfer' : 'Other'),
        date: input.date,
        accountId: input.accountId,
        toAccountId: input.toAccountId,
        goalId: input.goalId,
        paymentMethod: input.paymentMethod,
        description: input.description?.trim() || '',
        notes: input.notes?.trim() || '',
        submissionKey: input.submissionKey,
        createdAt: ts,
        updatedAt: ts,
      });

      await recomputeAllDerivedBalances(database);
      return id as number;
    }
  );
}

export async function updateTransaction(
  id: number,
  input: TransactionInput,
  database: MyFinanceOSDatabase = db
) {
  validateTransactionInput(input);
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const existing = await database.transactions.get(id);
      if (!existing) throw new ValidationError('Transaction not found.');

      await database.transactions.update(id, {
        type: input.type,
        title: input.title.trim(),
        amountPaise: Math.round(input.amountPaise),
        category: input.category,
        date: input.date,
        accountId: input.accountId,
        toAccountId: input.toAccountId,
        goalId: input.goalId,
        paymentMethod: input.paymentMethod,
        description: input.description?.trim() || '',
        notes: input.notes?.trim() || '',
        updatedAt: nowISO(),
      });

      await recomputeAllDerivedBalances(database);
    }
  );
}

export async function deleteTransaction(id: number, database: MyFinanceOSDatabase = db) {
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      await database.transactions.delete(id);
      await recomputeAllDerivedBalances(database);
    }
  );
}

// --- BUDGETS ---

export async function createBudget(
  input: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>,
  database: MyFinanceOSDatabase = db
): Promise<number> {
  if (!input.name.trim()) throw new ValidationError('Budget name is required.');
  if (input.limitPaise <= 0) throw new ValidationError('Budget limit must be greater than ₹0.');
  if (input.startDate > input.endDate) {
    throw new ValidationError('Budget start date must be on or before end date.');
  }
  const ts = nowISO();
  return (await database.budgets.add({
    ...input,
    name: input.name.trim(),
    limitPaise: Math.round(input.limitPaise),
    createdAt: ts,
    updatedAt: ts,
  })) as number;
}

export async function updateBudget(
  id: number,
  input: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>,
  database: MyFinanceOSDatabase = db
) {
  if (!input.name.trim()) throw new ValidationError('Budget name is required.');
  if (input.limitPaise <= 0) throw new ValidationError('Budget limit must be greater than ₹0.');
  if (input.startDate > input.endDate) {
    throw new ValidationError('Budget start date must be on or before end date.');
  }
  await database.budgets.update(id, {
    ...input,
    name: input.name.trim(),
    limitPaise: Math.round(input.limitPaise),
    updatedAt: nowISO(),
  });
}

export async function deleteBudget(id: number, database: MyFinanceOSDatabase = db) {
  await database.budgets.delete(id);
}

// --- SAVINGS GOALS ---

export async function createSavingsGoal(
  input: {
    name: string;
    targetAmountPaise: number;
    initialSavedPaise?: number;
    targetDate: string;
    description?: string;
    icon: string;
  },
  database: MyFinanceOSDatabase = db
): Promise<number> {
  if (!input.name.trim()) throw new ValidationError('Goal name is required.');
  if (input.targetAmountPaise <= 0) {
    throw new ValidationError('Target amount must be greater than ₹0.');
  }
  const initSaved = Math.max(0, Math.round(input.initialSavedPaise ?? 0));
  const ts = nowISO();

  return database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const id = await database.savingsGoals.add({
        name: input.name.trim(),
        targetAmountPaise: Math.round(input.targetAmountPaise),
        initialSavedPaise: initSaved,
        currentSavedPaise: initSaved,
        targetDate: input.targetDate,
        creationDate: todayISO(),
        description: input.description?.trim() || '',
        icon: input.icon || 'Target',
        createdAt: ts,
        updatedAt: ts,
      });
      await recomputeAllDerivedBalances(database);
      return id as number;
    }
  );
}

export async function updateSavingsGoal(
  id: number,
  input: Partial<
    Pick<SavingsGoal, 'name' | 'targetAmountPaise' | 'initialSavedPaise' | 'targetDate' | 'description' | 'icon'>
  >,
  database: MyFinanceOSDatabase = db
) {
  if (input.name !== undefined && !input.name.trim()) {
    throw new ValidationError('Goal name cannot be empty.');
  }
  if (input.targetAmountPaise !== undefined && input.targetAmountPaise <= 0) {
    throw new ValidationError('Target amount must be greater than ₹0.');
  }
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      await database.savingsGoals.update(id, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.targetAmountPaise !== undefined
          ? { targetAmountPaise: Math.round(input.targetAmountPaise) }
          : {}),
        ...(input.initialSavedPaise !== undefined
          ? { initialSavedPaise: Math.max(0, Math.round(input.initialSavedPaise)) }
          : {}),
        ...(input.targetDate !== undefined ? { targetDate: input.targetDate } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        updatedAt: nowISO(),
      });
      await recomputeAllDerivedBalances(database);
    }
  );
}

export async function deleteSavingsGoal(id: number, database: MyFinanceOSDatabase = db) {
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const contribTxs = await database.transactions
        .filter((tx) => tx.type === 'goal_contribution' && tx.goalId === id)
        .toArray();
      for (const tx of contribTxs) {
        if (tx.id != null) await database.transactions.delete(tx.id);
      }
      await database.savingsGoals.delete(id);
      await recomputeAllDerivedBalances(database);
    }
  );
}

// --- RECURRING PAYMENTS ---

export async function createRecurringPayment(
  input: Omit<RecurringPayment, 'id' | 'createdAt' | 'updatedAt'>,
  database: MyFinanceOSDatabase = db
): Promise<number> {
  if (!input.name.trim()) throw new ValidationError('Payment name is required.');
  if (input.amountPaise <= 0) throw new ValidationError('Amount must be greater than ₹0.');
  if (!input.accountId) throw new ValidationError('Please select an account.');
  const ts = nowISO();
  return (await database.recurringPayments.add({
    ...input,
    name: input.name.trim(),
    amountPaise: Math.round(input.amountPaise),
    createdAt: ts,
    updatedAt: ts,
  })) as number;
}

export async function updateRecurringPayment(
  id: number,
  input: Partial<Omit<RecurringPayment, 'id' | 'createdAt' | 'updatedAt'>>,
  database: MyFinanceOSDatabase = db
) {
  if (input.name !== undefined && !input.name.trim()) {
    throw new ValidationError('Payment name cannot be empty.');
  }
  await database.recurringPayments.update(id, {
    ...input,
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.amountPaise !== undefined ? { amountPaise: Math.round(input.amountPaise) } : {}),
    updatedAt: nowISO(),
  });
}

export async function deleteRecurringPayment(id: number, database: MyFinanceOSDatabase = db) {
  await database.recurringPayments.delete(id);
}

/**
 * Allows the user to manually mark a recurring payment as paid today/on due date:
 * logs an explicit expense transaction and advances nextPaymentDate.
 * Never runs automatically in the background.
 */
export async function recordRecurringPaymentAsPaid(
  paymentId: number,
  paidDate: string = todayISO(),
  database: MyFinanceOSDatabase = db
) {
  const payment = await database.recurringPayments.get(paymentId);
  if (!payment) throw new ValidationError('Recurring payment not found.');

  await createTransaction(
    {
      type: 'expense',
      title: payment.name,
      amountPaise: payment.amountPaise,
      category: payment.category,
      date: paidDate,
      accountId: payment.accountId,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes ? `Recurring (${payment.frequency}): ${payment.notes}` : `Recurring (${payment.frequency})`,
      submissionKey: `rec-${payment.id}-${payment.nextPaymentDate}-${Date.now()}`,
    },
    database
  );

  await database.recurringPayments.update(paymentId, {
    nextPaymentDate: advanceRecurringDate(payment.nextPaymentDate, payment.frequency),
    updatedAt: nowISO(),
  });
}

// --- NET WORTH ITEMS ---

export async function createNetWorthItem(
  input: Omit<NetWorthItem, 'id' | 'createdAt' | 'updatedAt'>,
  database: MyFinanceOSDatabase = db
): Promise<number> {
  if (!input.name.trim()) throw new ValidationError('Item name is required.');
  if (input.amountPaise < 0) throw new ValidationError('Amount cannot be negative.');
  const ts = nowISO();
  return database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      const id = await database.netWorthItems.add({
        ...input,
        name: input.name.trim(),
        amountPaise: Math.round(input.amountPaise),
        notes: input.notes?.trim() || '',
        createdAt: ts,
        updatedAt: ts,
      });
      await recomputeAllDerivedBalances(database);
      return id as number;
    }
  );
}

export async function updateNetWorthItem(
  id: number,
  input: Partial<Omit<NetWorthItem, 'id' | 'createdAt' | 'updatedAt'>>,
  database: MyFinanceOSDatabase = db
) {
  if (input.name !== undefined && !input.name.trim()) {
    throw new ValidationError('Item name cannot be empty.');
  }
  if (input.amountPaise !== undefined && input.amountPaise < 0) {
    throw new ValidationError('Amount cannot be negative.');
  }
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      await database.netWorthItems.update(id, {
        ...input,
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.amountPaise !== undefined ? { amountPaise: Math.round(input.amountPaise) } : {}),
        updatedAt: nowISO(),
      });
      await recomputeAllDerivedBalances(database);
    }
  );
}

export async function deleteNetWorthItem(id: number, database: MyFinanceOSDatabase = db) {
  await database.transaction(
    'rw',
    [database.accounts, database.transactions, database.savingsGoals, database.netWorthItems, database.netWorthSnapshots],
    async () => {
      await database.netWorthItems.delete(id);
      await recomputeAllDerivedBalances(database);
    }
  );
}
