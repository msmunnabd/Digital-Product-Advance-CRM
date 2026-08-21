import React, { useState, useEffect } from 'react';
import {
  Menu,
  Search,
  Calendar,
  SlidersHorizontal,
  Plus,
  Bell,
  Sun,
  Moon,
  HelpCircle,
  ChevronRight,
  UserCheck,
  LogOut,
  User,
  Settings,
} from 'lucide-react';
import { NavSection, CurrencySymbol } from '../types';

interface HeaderProps {
  currentSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onToggleMobileMenu?: () => void;
  onAddNewClick?: () => void;
  onQuickAction?: () => void;
  isDarkMode?: boolean;
  darkMode?: boolean;
  onToggleDarkMode: () => void;
  currency?: CurrencySymbol;
  onCurrencyChange?: (currency: CurrencySymbol) => void;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  selectedCustomerName?: string;
  onLogout?: () => void;
  adminUsername?: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentSection,
  onNavigate,
  onToggleMobileMenu,
  onAddNewClick,
  onQuickAction,
  isDarkMode,
  darkMode,
  onToggleDarkMode,
  currency = '৳',
  onCurrencyChange,
  unreadCount = 3,
  onOpenNotifications,
  searchQuery = '',
  onSearchChange,
  selectedCustomerName,
  onLogout,
  adminUsername,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeDarkMode = isDarkMode ?? darkMode ?? false;
  const handleToggleMobile = onToggleMobileMenu || onQuickAction || (() => {});

  const getBreadcrumbs = () => {
    switch (currentSection) {
      case 'dashboard':
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Dashboard</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
              Welcome back, Md. Munna Islam 👋
            </p>
          </div>
        );
      case 'admin-profile':
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Admin Profile & Security</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
              Manage credentials, update details & change password
            </p>
          </div>
        );
      case 'invoice-settings':
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Invoice Settings</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
              Configure invoice templates, branding & tax information
            </p>
          </div>
        );
      case 'customers':
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Customers</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
              Manage client records & subscriptions
            </p>
          </div>
        );
      case 'create-customer':
        return (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <button
              onClick={() => onNavigate('customers')}
              className="hover:text-blue-600 transition-colors font-medium"
            >
              Customers
            </button>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="font-bold text-gray-900 dark:text-white">
              Create New Customer
            </span>
          </div>
        );
      case 'customer-profile':
        return (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <button
              onClick={() => onNavigate('customers')}
              className="hover:text-blue-600 transition-colors font-medium"
            >
              Customers
            </button>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="font-bold text-gray-900 dark:text-white truncate">
              {selectedCustomerName || 'Md. Munna Islam'}
            </span>
          </div>
        );
      default:
        return (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white capitalize">
              {currentSection.replace('-', ' ')}
            </h2>
          </div>
        );
    }
  };

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 py-3.5 flex-shrink-0 z-20 shadow-xs sticky top-0 transition-colors">
      <div className="flex items-center gap-3 sm:gap-4 flex-1">
        <button
          onClick={handleToggleMobile}
          className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white md:hidden p-1.5 rounded-lg border border-gray-200 dark:border-slate-700"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {getBreadcrumbs()}

      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Live Date and Time */}
        <div className="hidden lg:flex items-center gap-2 border border-blue-200 dark:border-blue-800/50 rounded-xl px-4 py-1.5 bg-blue-50/50 dark:bg-blue-900/20 text-xs font-semibold text-blue-700 dark:text-blue-400">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span>
            {currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            <span className="mx-2 text-blue-300 dark:text-blue-600">|</span>
            {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>

        {/* Date Filter pill */}
        <div className="hidden xl:flex items-center gap-2 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-800 text-xs font-medium text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
          <span>May 1, 2025 - May 31, 2025</span>
          <Calendar className="w-3.5 h-3.5 text-gray-400 ml-1" />
        </div>

        {/* Customize Button */}
        <button className="hidden sm:flex items-center gap-2 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs">
          <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
          <span>Customize</span>
        </button>

        {/* Add New Primary Button with dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all shadow-xs"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add New</span>
          </button>

          {showAddMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 py-1.5 z-30 animate-in fade-in slide-in-from-top-2 duration-150">
              <button
                onClick={() => {
                  setShowAddMenu(false);
                  onNavigate('create-customer');
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>New Customer</span>
              </button>
              <button
                onClick={() => {
                  setShowAddMenu(false);
                  onAddNewClick();
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>New Sale / Order</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 border-l border-gray-200 dark:border-slate-700 pl-2 sm:pl-3 ml-1">
          {/* Dark mode toggle */}
          <button
            onClick={onToggleDarkMode}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            title="Toggle theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <button
            onClick={onOpenNotifications}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors hidden sm:block"
            title="Help & Documentation"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Profile Dropdown with Logout */}
          <div className="relative ml-1">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="focus:outline-none ring-2 ring-transparent hover:ring-blue-500 rounded-full transition-all flex items-center gap-1.5 p-0.5 cursor-pointer"
              title="Account Options"
            >
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCc0YJXkE4AZUylcDpRgT6JBMRoMHX-RYCR7k_98_ecgVfTRn165g2XEAfuByV-nqPr3M6u3YdmVv9qZ9H6r6_yFW57njz-pvDHNM2MbBfNg5B-_PYooaDwGbcFaA4aGG3xb_egsjxXO3Vx0Dn4Jp9vXUTCeftE1Iw6sa63082GZ1Cmu35sn3_7ZCghTEMvq8LWeHG450EEhyNNyoRFXwg0_uwQllQAv6CW4RU3TNmZLSPqrGsWPjyS"
                alt="User Avatar"
                className="w-8 h-8 rounded-full border border-gray-200 dark:border-slate-700 object-cover shadow-2xs"
              />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-700 py-2 z-40 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-700">
                  <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {adminUsername || 'Munna Islam'}
                  </p>
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold mt-0.5">
                    SuperAdmin
                  </p>
                  <p className="text-[10px] text-gray-400 truncate mt-0.5">
                    munnaislam22022@gmail.com
                  </p>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onNavigate('admin-profile');
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-500 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-blue-400" />
                    <span>Admin Profile & Password</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onNavigate('settings');
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-gray-400" />
                    <span>Company & System Settings</span>
                  </button>
                </div>

                {onLogout && (
                  <div className="pt-1 border-t border-gray-100 dark:border-slate-700">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out / Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
