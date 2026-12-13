import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from './db/database';
import App from './App';

// Mock virtual:pwa-register for unit test environment
vi.mock('virtual:pwa-register', () => ({
  registerSW: () => async () => {},
}));

// Mock ResizeObserver for Recharts ResponsiveContainer in jsdom
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

// Mock window.matchMedia & window.scrollTo for jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('dark'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
window.scrollTo = vi.fn();

describe('My Finance OS UI integration', () => {
  beforeEach(async () => {
    await db.accounts.clear();
    await db.transactions.clear();
    await db.budgets.clear();
    await db.savingsGoals.clear();
    await db.recurringPayments.clear();
    await db.netWorthItems.clear();
    await db.netWorthSnapshots.clear();
    window.location.hash = '#/dashboard';
  });

  it('renders empty state for new user and navigates to calculators', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Take Control of Every Rupee')).toBeInTheDocument();
    });

    const calcNavBtn = screen.getAllByRole('button', { name: 'Calculators & Sim' })[0];
    fireEvent.click(calcNavBtn);

    await waitFor(() => {
      expect(screen.getByText('What-If Financial Simulator')).toBeInTheDocument();
    });
  });
});
