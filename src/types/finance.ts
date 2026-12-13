export type ThemePreference = 'dark' | 'light' | 'system';

export type AccountType = 'cash' | 'savings' | 'current' | 'upi' | 'other';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Other';

export type TransactionType = 'income' | 'expense' | 'transfer' | 'goal_contribution';

export type DateRangePreset =
  | 'today'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Allowance',
  'Gifts',
  'Interest',
  'Other income',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Shopping',
  'Entertainment',
  'Health',
  'Bills',
  'Subscriptions',
  'Personal care',
  'Travel',
  'Gifts',
  'Other',
] as const;

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Other',
];

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'savings', label: 'Savings Account' },
  { value: 'current', label: 'Current Account' },
  { value: 'upi', label: 'UPI-Linked Balance' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

export type AssetCategory =
  | 'Cash'
  | 'Bank balances'
  | 'Savings'
  | 'Investments'
  | 'Other assets';

export type LiabilityCategory =
  | 'Loans'
  | 'Credit card dues'
  | 'Other debts';

export interface Account {
  id?: number;
  name: string;
  type: AccountType;
  openingBalancePaise: number;
  currentBalancePaise: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id?: number;
  type: TransactionType;
  title: string;
  amountPaise: number;
  category: string;
  date: string; // ISO YYYY-MM-DD
  accountId: number;
  toAccountId?: number;
  goalId?: number;
  paymentMethod: PaymentMethod;
  description?: string;
  notes?: string;
  submissionKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id?: number;
  name: string;
  category: string; // 'OVERALL' or expense category
  period: 'monthly' | 'weekly' | 'custom';
  limitPaise: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id?: number;
  name: string;
  targetAmountPaise: number;
  initialSavedPaise: number;
  currentSavedPaise: number;
  targetDate: string; // YYYY-MM-DD
  creationDate: string; // YYYY-MM-DD
  description?: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'quarterly' | 'annually';

export interface RecurringPayment {
  id?: number;
  name: string;
  amountPaise: number;
  frequency: RecurringFrequency;
  nextPaymentDate: string; // YYYY-MM-DD
  category: string;
  accountId: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NetWorthItem {
  id?: number;
  name: string;
  kind: 'asset' | 'liability';
  category: AssetCategory | LiabilityCategory;
  amountPaise: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NetWorthSnapshot {
  id?: number;
  date: string; // YYYY-MM-DD
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
  netWorthPaise: number;
  createdAt: string;
}

export interface AppSetting {
  key: string;
  value: string;
}

export type AppRoute =
  | 'dashboard'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'goals'
  | 'analytics'
  | 'reports'
  | 'recurring'
  | 'calendar'
  | 'net-worth'
  | 'calculators';
