import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { MyFinanceOSDatabase } from './database';
import {
  createAccount,
  createBudget,
  createNetWorthItem,
  createSavingsGoal,
  createTransaction,
  deleteTransaction,
  DuplicateSubmissionError,
  updateTransaction,
  ValidationError,
} from './repository';
import { evaluateBudgetStatus } from '../engine/calculations';

describe('IndexedDB Dexie persistence, migrations, and transactional integrity', () => {
  let testDb: MyFinanceOSDatabase;

  beforeEach(async () => {
    testDb = new MyFinanceOSDatabase(`TestFinanceDB_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('persists accounts and transactions, and updates balances accurately across edits and deletions', async () => {
    const bankId = await createAccount(
      { name: 'SBI Savings', type: 'savings', openingBalancePaise: 10000_00 },
      testDb
    );
    const cashId = await createAccount(
      { name: 'Cash', type: 'cash', openingBalancePaise: 1000_00 },
      testDb
    );

    const incId = await createTransaction(
      {
        type: 'income',
        title: 'Freelance Project',
        amountPaise: 25000_00,
        category: 'Freelancing',
        date: '2026-03-02',
        accountId: bankId,
        paymentMethod: 'Bank Transfer',
      },
      testDb
    );

    const expId = await createTransaction(
      {
        type: 'expense',
        title: 'Office Desk',
        amountPaise: 5000_00,
        category: 'Shopping',
        date: '2026-03-03',
        accountId: bankId,
        paymentMethod: 'Debit Card',
      },
      testDb
    );

    await createTransaction(
      {
        type: 'transfer',
        title: 'Wallet Topup',
        amountPaise: 2000_00,
        category: 'Transfer',
        date: '2026-03-04',
        accountId: bankId,
        toAccountId: cashId,
        paymentMethod: 'UPI',
      },
      testDb
    );

    let bank = await testDb.accounts.get(bankId);
    let cash = await testDb.accounts.get(cashId);
    expect(bank?.currentBalancePaise).toBe(28000_00); // 10k + 25k - 5k - 2k
    expect(cash?.currentBalancePaise).toBe(3000_00); // 1k + 2k

    // Edit expense amount from 5000 to 3000
    await updateTransaction(
      expId,
      {
        type: 'expense',
        title: 'Office Desk (Discounted)',
        amountPaise: 3000_00,
        category: 'Shopping',
        date: '2026-03-03',
        accountId: bankId,
        paymentMethod: 'Debit Card',
      },
      testDb
    );
    bank = await testDb.accounts.get(bankId);
    expect(bank?.currentBalancePaise).toBe(30000_00);

    // Delete income transaction
    await deleteTransaction(incId, testDb);
    bank = await testDb.accounts.get(bankId);
    expect(bank?.currentBalancePaise).toBe(5000_00); // 10k - 3k - 2k
  });

  it('prevents accidental duplicate submissions and rejects invalid negative/zero inputs', async () => {
    const accId = await createAccount(
      { name: 'ICICI', type: 'savings', openingBalancePaise: 0 },
      testDb
    );

    await expect(
      createTransaction(
        {
          type: 'expense',
          title: 'Zero item',
          amountPaise: 0,
          category: 'Food',
          date: '2026-03-05',
          accountId: accId,
          paymentMethod: 'UPI',
        },
        testDb
      )
    ).rejects.toThrow(ValidationError);

    await expect(
      createTransaction(
        {
          type: 'expense',
          title: 'Negative item',
          amountPaise: -500,
          category: 'Food',
          date: '2026-03-05',
          accountId: accId,
          paymentMethod: 'UPI',
        },
        testDb
      )
    ).rejects.toThrow(ValidationError);

    await createTransaction(
      {
        type: 'expense',
        title: 'Coffee',
        amountPaise: 250_00,
        category: 'Food',
        date: '2026-03-05',
        accountId: accId,
        paymentMethod: 'UPI',
        submissionKey: 'unique-key-1',
      },
      testDb
    );

    await expect(
      createTransaction(
        {
          type: 'expense',
          title: 'Coffee',
          amountPaise: 250_00,
          category: 'Food',
          date: '2026-03-05',
          accountId: accId,
          paymentMethod: 'UPI',
          submissionKey: 'unique-key-1',
        },
        testDb
      )
    ).rejects.toThrow(DuplicateSubmissionError);
  });

  it('handles savings goal contributions, budgets, and net worth snapshots', async () => {
    const accId = await createAccount(
      { name: 'Axis', type: 'savings', openingBalancePaise: 50000_00 },
      testDb
    );
    const goalId = await createSavingsGoal(
      {
        name: 'Laptop',
        targetAmountPaise: 100000_00,
        targetDate: '2026-12-31',
        icon: 'Laptop',
      },
      testDb
    );

    await createTransaction(
      {
        type: 'goal_contribution',
        title: 'Contribution to Laptop',
        amountPaise: 20000_00,
        category: 'Savings Goal',
        date: '2026-03-05',
        accountId: accId,
        goalId,
        paymentMethod: 'Bank Transfer',
      },
      testDb
    );

    const acc = await testDb.accounts.get(accId);
    const goal = await testDb.savingsGoals.get(goalId);
    expect(acc?.currentBalancePaise).toBe(30000_00);
    expect(goal?.currentSavedPaise).toBe(20000_00);

    await createBudget(
      {
        name: 'Food March',
        category: 'Food',
        period: 'monthly',
        limitPaise: 5000_00,
        startDate: '2026-03-01',
        endDate: '2026-03-31',
      },
      testDb
    );

    const budgets = await testDb.budgets.toArray();
    const txs = await testDb.transactions.toArray();
    // Goal contribution should NOT count toward Food budget or any expense budget
    const bStatus = evaluateBudgetStatus(budgets[0], txs);
    expect(bStatus.spentPaise).toBe(0);

    await createNetWorthItem(
      {
        name: 'Education Loan',
        kind: 'liability',
        category: 'Loans',
        amountPaise: 10000_00,
      },
      testDb
    );

    const snaps = await testDb.netWorthSnapshots.toArray();
    expect(snaps.length).toBeGreaterThanOrEqual(1);
    expect(snaps[0].netWorthPaise).toBe(40000_00); // 30k acc + 20k goal - 10k loan
  });

  it('migrates v1 database cleanly to v2 schema', async () => {
    const dbName = `MigTestDB_${Math.random().toString(36).slice(2)}`;
    const v1 = new Dexie(dbName);
    v1.version(1).stores({
      accounts: '++id, name, type, createdAt',
      transactions: '++id, type, category, date, accountId, toAccountId, goalId, paymentMethod, createdAt',
      budgets: '++id, category, period, startDate, endDate',
      savingsGoals: '++id, name, targetDate, creationDate',
      recurringPayments: '++id, nextPaymentDate, frequency, category, accountId',
      netWorthItems: '++id, kind, category',
      netWorthSnapshots: '++id, &date',
      settings: '&key',
    });
    await v1.open();
    await v1.table('savingsGoals').add({
      name: 'Trip',
      targetAmountPaise: 50000_00,
      currentSavedPaise: 10000_00,
      targetDate: '2026-10-01',
      creationDate: '2026-01-01',
      icon: 'Plane',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    await v1.table('recurringPayments').add({
      name: 'Fiber Internet',
      amountPaise: 999_00,
      frequency: 'monthly',
      nextPaymentDate: '2026-04-01',
      category: 'Bills',
      accountId: 1,
      paymentMethod: 'UPI',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    v1.close();

    const v2 = new MyFinanceOSDatabase(dbName);
    await v2.open();
    const migratedGoal = (await v2.savingsGoals.toArray())[0];
    const migratedRec = (await v2.recurringPayments.toArray())[0];
    expect(migratedGoal.initialSavedPaise).toBe(10000_00);
    expect(migratedRec.active).toBe(true);
    await v2.delete();
  });
});
