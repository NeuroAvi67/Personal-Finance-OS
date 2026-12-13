import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Calculator,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  PieChart,
  Plus,
  Repeat,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import type { AppRoute, ThemePreference } from '../../types/finance';
import { PWAInstallButton } from '../common/PWAStatus';

interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onQuickAdd: () => void;
  themePreference: ThemePreference;
  onThemeChange: (pref: ThemePreference) => void;
  children: React.ReactNode;
}

export const NAV_ITEMS: {
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'insights' | 'planning';
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, group: 'core' },
  { id: 'transactions', label: 'Income & Expenses', shortLabel: 'Ledger', icon: ArrowLeftRight, group: 'core' },
  { id: 'accounts', label: 'Accounts', shortLabel: 'Accounts', icon: Landmark, group: 'core' },
  { id: 'budgets', label: 'Budgets', shortLabel: 'Budgets', icon: PieChart, group: 'core' },
  { id: 'goals', label: 'Savings Goals', shortLabel: 'Goals', icon: Target, group: 'core' },
  { id: 'analytics', label: 'Analytics Centre', shortLabel: 'Analytics', icon: BarChart3, group: 'insights' },
  { id: 'reports', label: 'Weekly & Monthly', shortLabel: 'Reports', icon: FileText, group: 'insights' },
  { id: 'recurring', label: 'Recurring Bills', shortLabel: 'Bills', icon: Repeat, group: 'planning' },
  { id: 'calendar', label: 'Financial Calendar', shortLabel: 'Calendar', icon: CalendarDays, group: 'planning' },
  { id: 'net-worth', label: 'Net Worth Tracker', shortLabel: 'Net Worth', icon: Wallet, group: 'planning' },
  { id: 'calculators', label: 'Calculators & Sim', shortLabel: 'Calc', icon: Calculator, group: 'planning' },
];

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  onNavigate,
  onQuickAdd,
  themePreference,
  onThemeChange,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeItem = NAV_ITEMS.find((i) => i.id === currentRoute) ?? NAV_ITEMS[0];

  const cycleTheme = () => {
    const order: ThemePreference[] = ['dark', 'light', 'system'];
    const idx = order.indexOf(themePreference);
    onThemeChange(order[(idx + 1) % order.length]);
  };

  const ThemeIcon =
    themePreference === 'dark' ? Moon : themePreference === 'light' ? Sun : Monitor;

  const mobileBottomItems: AppRoute[] = ['dashboard', 'transactions', 'budgets', 'analytics'];

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] truncate whitespace-nowrap">
                My Finance OS
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(['core', 'insights', 'planning'] as const).map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            const groupTitle =
              group === 'core' ? 'Workspace' : group === 'insights' ? 'Intelligence' : 'Planning Tools';
            return (
              <div key={group}>
                {!sidebarCollapsed && (
                  <p className="px-2.5 mb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                    {groupTitle}
                  </p>
                )}
                <ul className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = currentRoute === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate(item.id)}
                          title={sidebarCollapsed ? item.label : undefined}
                          aria-current={active ? 'page' : undefined}
                          className={`w-full min-h-[40px] flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                            sidebarCollapsed ? 'justify-center' : ''
                          } ${
                            active
                              ? 'bg-emerald-500/12 text-emerald-500'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer: Theme + PWA Install */}
        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2">
          {!sidebarCollapsed && <PWAInstallButton />}
          {!sidebarCollapsed ? (
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]"
              role="group"
              aria-label="Theme selection"
            >
              {(['dark', 'light', 'system'] as ThemePreference[]).map((mode) => {
                const Icon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Monitor;
                const active = themePreference === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onThemeChange(mode)}
                    aria-pressed={active}
                    className={`min-h-[34px] flex items-center justify-center gap-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{mode}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Switch theme (current: ${themePreference})`}
              className="w-full min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Clean 3-zone header contract) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-semibold text-base lg:text-lg text-[var(--text-primary)] truncate whitespace-nowrap">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${themePreference}. Click to switch`}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onQuickAdd}
              className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid grid-cols-5 items-center px-1"
      >
        {mobileBottomItems.slice(0, 2).map((routeId) => {
          const item = NAV_ITEMS.find((i) => i.id === routeId)!;
          const Icon = item.icon;
          const active = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-emerald-500' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}

        {/* Center Quick-Add Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label="Quick add transaction"
            className="w-12 h-12 -mt-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/30 flex items-center justify-center transition-transform active:scale-95"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {mobileBottomItems.slice(2, 4).map((routeId) => {
          const item = NAV_ITEMS.find((i) => i.id === routeId)!;
          const Icon = item.icon;
          const active = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-emerald-500' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-slate-950/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-600/15 text-emerald-500 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-[var(--text-primary)]">
                    My Finance OS
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Take Control of Every Rupee
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = currentRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-emerald-500/12 text-emerald-500'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
              <PWAInstallButton />
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface-subtle)]">
                {(['dark', 'light', 'system'] as ThemePreference[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onThemeChange(mode)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium capitalize ${
                      themePreference === mode
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
