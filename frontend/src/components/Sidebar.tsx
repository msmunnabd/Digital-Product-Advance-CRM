import React from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Repeat,
  CreditCard,
  FileText,
  TrendingUp,
  BarChart3,
  Calendar,
  CheckSquare,
  StickyNote,
  Settings,
  ShieldCheck,
  Download,
  Store,
  Server,
  ChevronRight,
  ChevronDown,
  Plus,
  HelpCircle,
  X,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  currentSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onQuickAction?: () => void;
  isMobileOpen?: boolean;
  isOpen?: boolean;
  onCloseMobile?: () => void;
  onToggleSidebar?: () => void;
  companySettings?: {
    company_name?: string;
    company_tagline?: string;
    logo_url?: string;
  };
  onLogout?: () => void;
  adminUsername?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onNavigate,
  onQuickAction,
  isMobileOpen = false,
  isOpen = false,
  onCloseMobile,
  onToggleSidebar,
  companySettings,
  onLogout,
  adminUsername,
}) => {
  const activeMobileOpen = isMobileOpen || isOpen;
  const handleClose = onCloseMobile || onToggleSidebar || (() => {});
  const navItems = [
    {
      category: 'MAIN',
      items: [
        { id: 'dashboard' as NavSection, label: 'Dashboard', icon: LayoutDashboard },
        { id: 'customers' as NavSection, label: 'Customers', icon: Users },
        { id: 'subscriptions' as NavSection, label: 'Subscriptions', icon: Repeat },
        { id: 'whatsapp' as NavSection, label: 'Chat', icon: MessageSquare },
        { id: 'inventory' as NavSection, label: 'Accounts & Slots', icon: Server },
        { id: 'products' as NavSection, label: 'Product Catalog', icon: Package },
      ],
    },

    {
      category: 'SETTINGS',
      items: [
        { id: 'settings' as NavSection, label: 'Settings', icon: Settings },
        { id: 'backup' as NavSection, label: 'Backup & Export', icon: Download },
      ],
    },
  ];

  const content = (
    <aside className="w-64 bg-[#111827] dark:bg-slate-950 text-gray-300 flex flex-col flex-shrink-0 h-full overflow-y-auto scrollbar-none border-r border-gray-800">
      {/* Brand Header */}
      <div className="p-4 sm:p-5 flex items-center justify-between border-b border-gray-800/60">
        <div className="flex items-center gap-3 min-w-0">
          {companySettings?.logo_url ? (
            <div className="w-10 h-10 rounded-xl bg-white/10 dark:bg-slate-900 border border-gray-700/60 p-1 flex items-center justify-center shadow-md shadow-blue-500/10 shrink-0 overflow-hidden">
              <img 
                src={companySettings.logo_url} 
                alt="Logo" 
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <Store className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-white font-bold text-sm leading-tight tracking-tight truncate" title={companySettings?.company_name || 'MS Digital Store'}>
              {companySettings?.company_name || 'MS Digital Store'}
            </h1>
            <p className="text-[11px] text-gray-400 font-medium truncate mt-0.5" title={companySettings?.company_tagline || 'Enterprise Admin'}>
              {companySettings?.company_tagline || 'Enterprise Admin'}
            </p>
          </div>
        </div>

        {activeMobileOpen && (
          <button
            onClick={handleClose}
            className="md:hidden text-gray-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Quick Action button */}
      <div className="px-4 pb-2">
        <button
          onClick={() => {
            onQuickAction?.();
            handleClose();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white rounded-xl mb-4 font-semibold text-sm transition-all shadow-sm shadow-blue-600/30"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Quick Action</span>
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="px-3 pb-4 space-y-5 flex-1">
        {navItems.map((group) => (
          <div key={group.category}>
            <p className="px-3 text-[11px] font-bold text-gray-400 dark:text-gray-400 mb-2 uppercase tracking-wider">
              {group.category}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentSection === item.id ||
                  (item.id === 'customers' &&
                    (currentSection === 'customer-profile' ||
                      currentSection === 'create-customer'));

                return (
                  <li key={item.id}>
                    <button
                      onClick={() => {
                        onNavigate(item.id);
                        handleClose();
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                          : 'text-gray-300 hover:bg-gray-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? 'text-white' : 'text-gray-400'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Profile & Logout Footer */}
      <div className="mt-auto p-3.5 border-t border-gray-800 bg-[#0d131f] flex items-center justify-between gap-2">
        <button
          onClick={() => {
            onNavigate('admin-profile');
            handleClose();
          }}
          className={`flex-1 flex items-center gap-2.5 p-1.5 rounded-xl transition-all text-left min-w-0 cursor-pointer ${
            currentSection === 'admin-profile'
              ? 'bg-blue-600/20 border border-blue-500/30 ring-1 ring-blue-500/20'
              : 'hover:bg-gray-800/60'
          }`}
          title="Admin Profile & Change Password"
        >
          <div className="relative shrink-0">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuC_GwvVxaojtMiDvS-XzeXFJdRbr_KGvoNKkNgrEJ28R5FjZe8fyilmwkO7L3Ufx79QDZY2pNJdvwL-IZaXCXjsyuWz6-VGZGO0u1MYGmSCkgrmEZLIXZoFnve2IUS15S1SoAZfvZe2bLk_bJZwJZtbcowBfkeO---fWMZFUjJnmpVhyo5PoHCaBSXO_JmFbHx95PhlIeXd5RbdVnMY-ho33NiS6aA8E6GZoJvWqV9JVCu6A8pK6cXR"
              alt="Md. Munna Islam"
              className="w-8 h-8 rounded-full object-cover border border-gray-700"
            />
            <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border-2 border-[#0d131f] rounded-full"></span>
          </div>
          <div className="overflow-hidden min-w-0">
            <p className="text-white text-xs font-semibold truncate leading-tight">
              {adminUsername || 'Munna Islam'}
            </p>
            <p className="text-[10px] text-emerald-400 font-medium truncate">SuperAdmin (Profile)</p>
          </div>
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-xl transition-colors shrink-0"
            title="Sign Out / Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block h-screen sticky top-0">{content}</div>

      {/* Mobile Drawer */}
      {activeMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={handleClose}
          />
          <div className="relative flex-1 max-w-xs w-full bg-[#111827] h-full shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
