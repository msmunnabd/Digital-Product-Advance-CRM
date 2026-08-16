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
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onNavigate,
  onQuickAction,
  isMobileOpen = false,
  isOpen = false,
  onCloseMobile,
  onToggleSidebar,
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
      <div className="p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-white font-bold text-base leading-tight tracking-tight">
              MS Digital CRM
            </h1>
            <p className="text-xs text-gray-400 font-medium">Enterprise Admin</p>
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

      {/* Profile Footer */}
      <div className="mt-auto p-3.5 border-t border-gray-800 bg-[#0d131f]">
        <button
          onClick={() => {
            onNavigate('customer-profile');
            handleClose();
          }}
          className="w-full flex items-center justify-between hover:bg-gray-800/60 p-2 rounded-xl transition-colors text-left"
        >
          <div className="flex items-center gap-3 relative">
            <div className="relative">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuC_GwvVxaojtMiDvS-XzeXFJdRbr_KGvoNKkNgrEJ28R5FjZe8fyilmwkO7L3Ufx79QDZY2pNJdvwL-IZaXCXjsyuWz6-VGZGO0u1MYGmSCkgrmEZLIXZoFnve2IUS15S1SoAZfvZe2bLk_bJZwJZtbcowBfkeO---fWMZFUjJnmpVhyo5PoHCaBSXO_JmFbHx95PhlIeXd5RbdVnMY-ho33NiS6aA8E6GZoJvWqV9JVCu6A8pK6cXR"
                alt="Md. Munna Islam"
                className="w-9 h-9 rounded-full object-cover border border-gray-700"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-[#0d131f] rounded-full"></span>
            </div>
            <div className="overflow-hidden">
              <p className="text-white text-xs font-semibold truncate leading-tight">
                Md. Munna Islam
              </p>
              <p className="text-[11px] text-gray-400 truncate">Admin / MD</p>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        </button>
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
