import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileUp,
  FileText,
  Sliders,
  History,
  Map as MapIcon,
  User,
  LogOut,
  Menu,
  X,
  Play,
  MailCheck,
  RefreshCw,
  Target,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';

interface AppShellProps {
  title: string;
  breadcrumb?: string;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'interviewpilot-sidebar-open';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jd-matcher', label: 'JD Matcher', icon: Target },
  { to: '/interview/configure', label: 'New Interview', icon: Sliders },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/resume/upload', label: 'Resume Upload', icon: FileUp },
  { to: '/resume/analysis', label: 'Resume Analysis', icon: FileText },
  { to: '/history', label: 'Interview History', icon: History },
  { to: '/roadmap', label: 'Learning Roadmap', icon: MapIcon },
  { to: '/profile', label: 'Profile & Settings', icon: User },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/jd-matcher', label: 'JD Match', icon: Target },
  { to: '/interview/configure', label: 'Start', icon: Play },
  { to: '/flashcards', label: 'Cards', icon: Layers },
  { to: '/history', label: 'History', icon: History },
];

export function AppShell({ title, breadcrumb, primaryAction, children }: AppShellProps) {
  const { user, profile, emailVerified, resendVerificationEmail, refreshAuthUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [verifyNotice, setVerifyNotice] = useState('');
  const [checkingVerify, setCheckingVerify] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarOpen));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification link sent. Check your inbox and click Refresh Status.');
    } catch {
      setVerifyNotice('Could not resend email right now. Please try again shortly.');
    }
  };

  const handleRefreshVerify = async () => {
    setCheckingVerify(true);
    try {
      await refreshAuthUser();
    } finally {
      setCheckingVerify(false);
    }
  };

  const displayName = profile?.displayName || user?.displayName || 'Candidate';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isRouteActive = (to: string) =>
    location.pathname === to ||
    (to === '/resume/analysis' && location.pathname.startsWith('/resume/analysis')) ||
    (to === '/history' &&
      (location.pathname.startsWith('/interview/summary') ||
        location.pathname.startsWith('/interview/analysis')));

  const renderSidebarLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.to);

        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              active
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex transition-colors duration-200">
      {/* Desktop Collapsible Side Panel */}
      <aside
        aria-hidden={!sidebarOpen}
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 no-print transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Link
            to="/dashboard"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 pl-1"
          >
            InterviewPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            title="Close side panel"
            aria-label="Close side panel"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {renderSidebarLinks()}

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-2.5">
          <PWAInstallButton variant="sidebar" />
          <ThemeToggle variant="sidebar" />
          <div className="flex items-center gap-3 pt-1">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{displayName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile?.targetRole || 'Software Engineer'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full flex flex-col shadow-2xl z-10 pb-safe border-r border-slate-200 dark:border-slate-800">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                InterviewPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks()}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-2.5">
              <PWAInstallButton variant="sidebar" />
              <ThemeToggle variant="sidebar" />
              <div className="flex items-center gap-3 pt-1">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{displayName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {profile?.targetRole || 'Software Engineer'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ease-in-out ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        <header className="sticky top-0 z-20 h-14 sm:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 no-print transition-colors duration-200">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Mobile drawer button */}
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Desktop side panel open button when closed */}
            {!sidebarOpen && (
              <div className="hidden lg:flex items-center gap-2.5 pr-3 mr-1 border-r border-slate-200 dark:border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Open side panel"
                  aria-label="Open side panel"
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
                <Link
                  to="/dashboard"
                  className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
                >
                  InterviewPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
                </Link>
              </div>
            )}

            <div className="min-w-0">
              {breadcrumb && (
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {breadcrumb}
                </p>
              )}
              <h1 className="text-sm sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>
            <ThemeToggle variant="icon" />
            {primaryAction ?? (
              <Link
                to="/interview/configure"
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Start New Interview</span>
                <span className="sm:hidden">Start</span>
              </Link>
            )}
          </div>
        </header>

        {!emailVerified && user && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <MailCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Verify your email ({user.email}) to save resumes, interviews, and roadmaps—or sign in with Google for instant verified access.
                {verifyNotice ? ` ${verifyNotice}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResend}
                className="px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-100 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
              >
                Resend Email
              </button>
              <button
                type="button"
                disabled={checkingVerify}
                onClick={handleRefreshVerify}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-md whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                Refresh Status
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Responsive Mobile Bottom Tab Bar */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-safe no-print"
        >
          <div className="grid grid-cols-5 h-14">
            {MOBILE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = isRouteActive(tab.to);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full px-1">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
