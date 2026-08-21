import React, { useState, useMemo } from 'react';
import {
  X,
  Bell,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
  ShieldAlert,
  CreditCard,
  Package,
  Layers,
  ArrowRight,
  Mail,
  MessageCircle,
  ExternalLink,
  Trash2,
  CheckCheck,
  Calendar,
  DollarSign,
  User,
  Sparkles
} from 'lucide-react';
import { Customer, SubscriptionItem, OrderItem, ServiceAccount, PaymentItem, CurrencySymbol, NavSection } from '../types';
import { fetchWithAuth } from '../utils/api';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  customers?: Customer[];
  subscriptions?: SubscriptionItem[];
  orders?: OrderItem[];
  serviceAccounts?: ServiceAccount[];
  payments?: PaymentItem[];
  currency?: CurrencySymbol;
  onNavigate?: (section: NavSection, customerId?: string) => void;
  onRefresh?: () => void;
}

export type NotificationCategory = 'all' | 'expiry' | 'due' | 'stock' | 'payments';

export interface DynamicNotification {
  id: string;
  category: 'expiry' | 'due' | 'stock' | 'payments';
  severity: 'urgent' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  timestamp: string;
  timeAgo: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  productName?: string;
  amount?: number;
  actionType?: 'customer' | 'inventory' | 'subscription';
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  customers = [],
  subscriptions = [],
  orders = [],
  serviceAccounts = [],
  payments = [],
  currency = '৳',
  onNavigate,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<NotificationCategory>('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dismissed_notification_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Calculate dynamic notifications from live database props
  const allNotifications = useMemo(() => {
    const list: DynamicNotification[] = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 1. Subscription Expiry & Renewal Alerts
    subscriptions.forEach((sub) => {
      if (!sub.renewalDate || sub.renewalDate === '-' || sub.renewalDate === 'N/A') return;
      const rDate = new Date(sub.renewalDate);
      if (isNaN(rDate.getTime())) return;
      
      const targetDate = new Date(rDate.getFullYear(), rDate.getMonth(), rDate.getDate());
      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      const cust = customers.find(c => c.id === sub.customerId);
      const custName = cust?.name || 'Customer';
      const serviceName = (sub as any).serviceName || sub.service || 'Subscription';

      if (diffDays < 0) {
        // Expired
        list.push({
          id: `exp-${sub.id}`,
          category: 'expiry',
          severity: 'urgent',
          title: 'Subscription Expired',
          description: `${serviceName} for ${custName} expired ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''} ago (${sub.renewalDate}).`,
          timestamp: sub.renewalDate,
          timeAgo: `${Math.abs(diffDays)}d overdue`,
          customerId: sub.customerId,
          customerName: custName,
          customerPhone: cust?.phones?.[0],
          customerEmail: cust?.emails?.[0],
          productName: serviceName,
          actionType: 'customer'
        });
      } else if (diffDays <= 5) {
        // Expiring Soon (0 to 5 days)
        const isToday = diffDays === 0;
        list.push({
          id: `exp-soon-${sub.id}`,
          category: 'expiry',
          severity: isToday || diffDays <= 2 ? 'urgent' : 'warning',
          title: isToday ? 'Expiring Today' : `Expiring in ${diffDays} Day${diffDays > 1 ? 's' : ''}`,
          description: `${serviceName} for ${custName} renewal date is ${sub.renewalDate}.`,
          timestamp: sub.renewalDate,
          timeAgo: isToday ? 'Today' : `in ${diffDays}d`,
          customerId: sub.customerId,
          customerName: custName,
          customerPhone: cust?.phones?.[0],
          customerEmail: cust?.emails?.[0],
          productName: serviceName,
          actionType: 'customer'
        });
      }
    });

    // 2. Customer Due Balance Alerts
    customers.forEach((cust) => {
      const due = Number(cust.dueAmount || 0);
      if (due > 0) {
        list.push({
          id: `due-${cust.id}`,
          category: 'due',
          severity: 'warning',
          title: 'Outstanding Due Balance',
          description: `${cust.name} has an unpaid due balance of ${currency}${due.toLocaleString()}.`,
          timestamp: cust.createdAt || new Date().toISOString(),
          timeAgo: 'Pending',
          customerId: cust.id,
          customerName: cust.name,
          customerPhone: cust.phones?.[0],
          customerEmail: cust.emails?.[0],
          amount: due,
          actionType: 'customer'
        });
      }
    });

    // 3. Inventory Stock / Account Capacity Alerts
    serviceAccounts.forEach((acc) => {
      const total = Number(acc.totalSlots || 0);
      const used = Number(acc.usedSlots || 0);
      const available = total - used;
      const sName = (acc as any).serviceName || (acc as any).platform || 'Service Account';
      const email = acc.email || (acc as any).accountEmail || 'Account';

      if (total > 0 && available <= 0) {
        list.push({
          id: `stock-full-${acc.id}`,
          category: 'stock',
          severity: 'urgent',
          title: 'Service Account Full (0 Slots)',
          description: `${sName} (${email}) has reached maximum capacity (${used}/${total} slots used).`,
          timestamp: new Date().toISOString(),
          timeAgo: 'Full',
          productName: sName,
          actionType: 'inventory'
        });
      } else if (total > 0 && available === 1) {
        list.push({
          id: `stock-low-${acc.id}`,
          category: 'stock',
          severity: 'warning',
          title: 'Low Stock (1 Slot Remaining)',
          description: `Only 1 slot left for ${sName} (${email}).`,
          timestamp: new Date().toISOString(),
          timeAgo: '1 Slot',
          productName: sName,
          actionType: 'inventory'
        });
      }
    });

    // 4. Recent Payment Transactions
    payments.slice(0, 8).forEach((p) => {
      const cust = customers.find(c => c.id === p.customerId);
      const custName = cust?.name || p.customerName || 'Customer';
      list.push({
        id: `pay-${p.id}`,
        category: 'payments',
        severity: 'success',
        title: 'Payment Received',
        description: `${custName} made a payment of ${currency}${Number(p.amount || 0).toLocaleString()}${p.method ? ` via ${p.method}` : ''}.`,
        timestamp: p.date,
        timeAgo: p.date ? new Date(p.date).toLocaleDateString() : 'Recent',
        customerId: p.customerId,
        customerName: custName,
        amount: Number(p.amount || 0),
        actionType: 'customer'
      });
    });

    // Sort by severity (urgent > warning > info > success)
    const severityOrder = { urgent: 0, warning: 1, info: 2, success: 3 };
    return list.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }, [customers, subscriptions, orders, serviceAccounts, payments, currency]);

  // Active (non-dismissed) notifications
  const activeNotifications = useMemo(() => {
    return allNotifications.filter(n => !dismissedIds.includes(n.id));
  }, [allNotifications, dismissedIds]);

  // Filtered by current tab
  const filteredNotifications = useMemo(() => {
    if (activeTab === 'all') return activeNotifications;
    return activeNotifications.filter(n => n.category === activeTab);
  }, [activeNotifications, activeTab]);

  const counts = useMemo(() => {
    return {
      all: activeNotifications.length,
      expiry: activeNotifications.filter(n => n.category === 'expiry').length,
      due: activeNotifications.filter(n => n.category === 'due').length,
      stock: activeNotifications.filter(n => n.category === 'stock').length,
      payments: activeNotifications.filter(n => n.category === 'payments').length,
    };
  }, [activeNotifications]);

  const handleDismiss = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    localStorage.setItem('dismissed_notification_ids', JSON.stringify(updated));
  };

  const handleClearAll = () => {
    const allIds = allNotifications.map(n => n.id);
    setDismissedIds(allIds);
    localStorage.setItem('dismissed_notification_ids', JSON.stringify(allIds));
  };

  const handleActionClick = (n: DynamicNotification) => {
    if (n.actionType === 'customer' && n.customerId && onNavigate) {
      onNavigate('customer-profile', n.customerId);
      onClose();
    } else if (n.actionType === 'inventory' && onNavigate) {
      onNavigate('inventory');
      onClose();
    }
  };

  const handleWhatsApp = (phone?: string, text?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!phone) {
      alert('No phone number recorded for this customer.');
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const encoded = encodeURIComponent(text || 'Hello from MS Digital Store.');
    window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
  };

  const handleSendEmailPrompt = async (email?: string, subject?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!email) {
      alert('No email address recorded for this customer.');
      return;
    }
    const userConfirm = window.confirm(`Send automated reminder email to ${email}?`);
    if (!userConfirm) return;

    try {
      const res = await fetchWithAuth('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email.trim(),
          subject: subject || 'Reminder from MS Digital Store',
          text: `Dear Customer,\nThis is a reminder regarding your active digital services with MS Digital Store. Please contact us to complete renewals.\n\nThank you!`,
          html: `<p>Dear Customer,</p><p>This is a reminder regarding your active digital services with <strong>MS Digital Store</strong>. Please contact us or login to complete renewals.</p><p>Thank you!</p>`
        })
      });
      const data = await res.json();
      if (res.ok) alert(`Reminder email sent successfully to ${email}!`);
      else alert(`Failed to send email: ${data.error || 'Server error'}`);
    } catch (err: any) {
      alert(`Error sending email: ${err.message}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-2xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-gray-200 dark:border-slate-800 flex flex-col transition-all">
        
        {/* Top Header */}
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-gray-50/80 to-white dark:from-slate-800/60 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs border border-blue-100 dark:border-blue-900/50">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white text-base">
                  Action Center
                </h3>
                {counts.all > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500 text-white animate-pulse">
                    {counts.all}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Live alerts, renewals & payment updates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeNotifications.length > 0 && (
              <button
                onClick={handleClearAll}
                title="Mark all as read"
                className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-xs flex items-center gap-1 font-semibold"
              >
                <CheckCheck className="w-4 h-4" />
                <span className="text-[11px] hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-gray-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-gray-50/50 dark:bg-slate-900/50">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>All</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300'}`}>
              {counts.all}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('expiry')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'expiry'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Expiring</span>
            {counts.expiry > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'expiry' ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'}`}>
                {counts.expiry}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('due')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'due'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Due</span>
            {counts.due > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'due' ? 'bg-white/20 text-white' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'}`}>
                {counts.due}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('stock')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'stock'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Stock</span>
            {counts.stock > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'stock' ? 'bg-white/20 text-white' : 'bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400'}`}>
                {counts.stock}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'payments'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payments</span>
            {counts.payments > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'payments' ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'}`}>
                {counts.payments}
              </span>
            )}
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredNotifications.map((n) => {
            const isUrgent = n.severity === 'urgent';
            const isWarning = n.severity === 'warning';
            const isSuccess = n.severity === 'success';

            return (
              <div
                key={n.id}
                onClick={() => handleActionClick(n)}
                className={`group relative p-4 rounded-2xl border transition-all cursor-pointer ${
                  isUrgent
                    ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-900/50 hover:border-rose-300 dark:hover:border-rose-700'
                    : isWarning
                    ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/50 hover:border-amber-300 dark:hover:border-amber-700'
                    : isSuccess
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/50 hover:border-emerald-300 dark:hover:border-emerald-700'
                    : 'bg-gray-50/60 dark:bg-slate-800/50 border-gray-200/80 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'
                } hover:shadow-md`}
              >
                {/* Top Row: Category Icon + Title + Time + Dismiss */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {isUrgent && (
                      <div className="p-1 rounded-md bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {isWarning && (
                      <div className="p-1 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400">
                        <AlertCircle className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {isSuccess && (
                      <div className="p-1 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <span className="font-bold text-gray-900 dark:text-white text-xs tracking-tight">
                      {n.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                      isUrgent
                        ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300'
                        : isWarning
                        ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300'
                        : isSuccess
                        ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-gray-400'
                    }`}>
                      {n.timeAgo}
                    </span>
                    <button
                      onClick={(e) => handleDismiss(n.id, e)}
                      title="Dismiss notification"
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5 rounded-md transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-3">
                  {n.description}
                </p>

                {/* Action Buttons Row */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100/80 dark:border-slate-800/80 text-xs">
                  <div className="flex items-center gap-1.5">
                    {n.customerPhone && (
                      <button
                        onClick={(e) => handleWhatsApp(
                          n.customerPhone,
                          `Dear ${n.customerName || 'Customer'},\nThis is a friendly reminder from MS Digital Store regarding your ${n.productName || 'services'}. Please feel free to reach out to us.\nThank you!`,
                          e
                        )}
                        title="Send WhatsApp Message"
                        className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </button>
                    )}

                    {n.customerEmail && (
                      <button
                        onClick={(e) => handleSendEmailPrompt(
                          n.customerEmail,
                          `Reminder: ${n.title} - MS Digital Store`,
                          e
                        )}
                        title="Send Email Reminder"
                        className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Email</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-bold text-[11px] group-hover:translate-x-0.5 transition-transform">
                    <span>{n.actionType === 'inventory' ? 'View Stock' : 'View Profile'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </div>
            );
          })}

          {filteredNotifications.length === 0 && (
            <div className="py-16 text-center flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-gray-50 dark:bg-slate-800 flex items-center justify-center text-gray-400 mb-3 border border-gray-100 dark:border-slate-700">
                <Sparkles className="w-6 h-6 text-emerald-500" />
              </div>
              <h4 className="font-bold text-gray-800 dark:text-gray-200 text-sm">
                All Caught Up!
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs">
                No active notifications or pending alerts in this category.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Footer Info */}
        <div className="p-3 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/80 text-center">
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Powered by MS Digital Store Smart CRM
          </p>
        </div>

      </div>
    </div>
  );
};
