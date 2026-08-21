import React, { useState, useEffect } from 'react';
import { 
  Repeat, 
  Bell, 
  CheckCircle2, 
  AlertTriangle, 
  Edit3, 
  Trash2, 
  Plus, 
  X, 
  Search, 
  Filter, 
  FileText, 
  Eye, 
  Mail, 
  Building2, 
  Package, 
  Box, 
  Send, 
  DollarSign, 
  TrendingUp, 
  User, 
  ShieldCheck, 
  Calendar,
  Sparkles,
  MessageSquare,
  Smartphone
} from 'lucide-react';
import { SubscriptionItem, Customer, CurrencySymbol } from '../types';
import { MasterProductEditModal } from './MasterProductEditModal';
import { SendEmailModal } from './SendEmailModal';
import { SendWhatsAppModal } from './SendWhatsAppModal';
import { fetchWithAuth } from '../utils/api';

const WhatsAppIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="currentColor" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

const formatWhatsAppLink = (phone: string, message: string) => {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('01')) {
    cleaned = '880' + cleaned.substring(1);
  }
  const encodedMsg = encodeURIComponent(message);
  return `https://wa.me/${cleaned}${encodedMsg ? `?text=${encodedMsg}` : ''}`;
};

interface SubscriptionsViewProps {
  subscriptions: SubscriptionItem[];
  customers: Customer[];
  currency: CurrencySymbol;
  onRefresh: () => void;
  onOpenCustomerProfile?: (customer: Customer, productId?: string) => void;
  onCreateInvoice?: () => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  subscriptions,
  customers,
  currency,
  onRefresh,
  onOpenCustomerProfile,
  onCreateInvoice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [filterType, setFilterType] = useState('All');
  const [filterPayment, setFilterPayment] = useState('All');

  const [products, setProducts] = useState<any[]>([]);
  const [editingProduct, setEditingProduct] = useState<{ type: 'subscription'; data: any } | null>(null);
  const [emailingItem, setEmailingItem] = useState<{ customer: Customer; product: any } | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Form data for creating a new subscription
  const [formData, setFormData] = useState({
    customerId: '',
    service: '',
    plan: '',
    activationDate: new Date().toISOString().split('T')[0],
    renewalDate: '',
    amount: 0,
    paidAmount: 0,
    dueAmount: 0,
    status: 'ACTIVE',
    assignedEmail: '',
    supplierName: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchWithAuth('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setProducts(data);
      })
      .catch(err => console.error('Error fetching products:', err));
  }, []);

  const formatDate = (dateStr: string) => {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toISOString().split('T')[0];
    } catch (e) {
      return dateStr;
    }
  };

  // Helper to calculate paid, due, payment status
  const calculateSubscriptionDetails = (s: SubscriptionItem) => {
    const rawPaid = s.paidAmount !== undefined && s.paidAmount !== null ? s.paidAmount : ((s as any).paid_amount !== undefined && (s as any).paid_amount !== null ? (s as any).paid_amount : null);
    const rawDue = s.dueAmount !== undefined && s.dueAmount !== null ? s.dueAmount : ((s as any).due_amount !== undefined && (s as any).due_amount !== null ? (s as any).due_amount : null);
    const totalAmount = Number(s.amount || 0);

    let paid = rawPaid !== null ? Number(rawPaid) : null;
    let due = rawDue !== null ? Number(rawDue) : null;

    if (paid === null && due === null) {
      if (s.status === 'ACTIVE') {
        paid = totalAmount;
        due = 0;
      } else {
        paid = 0;
        due = totalAmount;
      }
    } else if (paid === null) {
      paid = Math.max(0, totalAmount - (due || 0));
    } else if (due === null) {
      due = Math.max(0, totalAmount - (paid || 0));
    } else if (paid === 0 && due === 0 && totalAmount > 0) {
      if (s.status === 'ACTIVE') {
        paid = totalAmount;
        due = 0;
      } else {
        due = totalAmount;
        paid = 0;
      }
    }

    const isPaid = (due === 0) || s.status === 'ACTIVE';
    const paymentStatus = isPaid ? 'Paid' : 'Unpaid';

    return {
      totalAmount,
      paid: paid ?? 0,
      due: due ?? 0,
      isPaid,
      paymentStatus
    };
  };

  // KPI summary calculations
  const totalCount = subscriptions.length;
  const activeCount = subscriptions.filter(s => s.status === 'ACTIVE').length;
  const dueSoonCount = subscriptions.filter(s => s.status === 'DUE SOON').length;
  const expiredCount = subscriptions.filter(s => s.status === 'EXPIRED').length;

  const totalPaidRevenue = subscriptions.reduce((sum, s) => {
    const { paid } = calculateSubscriptionDetails(s);
    return sum + paid;
  }, 0);

  const totalDueBalance = subscriptions.reduce((sum, s) => {
    const { due } = calculateSubscriptionDetails(s);
    return sum + due;
  }, 0);

  // Filter subscriptions
  const filteredSubscriptions = subscriptions.filter((sub) => {
    const customer = customers.find(c => c.id === sub.customerId || (c as any).id === (sub as any).customer_id);
    const customerName = (customer ? customer.name : (sub.customerName || '')).toLowerCase();
    const serviceName = (sub.service || '').toLowerCase();
    const assignedEmail = (sub.assignedEmail || '').toLowerCase();
    const supplierName = (sub.supplierName || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = 
      customerName.includes(q) ||
      serviceName.includes(q) ||
      assignedEmail.includes(q) ||
      supplierName.includes(q);

    // Status filter
    let matchesStatus = true;
    if (statusFilter !== 'ALL') {
      matchesStatus = sub.status === statusFilter;
    }

    // Payment filter
    const { paymentStatus } = calculateSubscriptionDetails(sub);
    let matchesPayment = true;
    if (filterPayment === 'Paid') matchesPayment = paymentStatus === 'Paid';
    if (filterPayment === 'Unpaid') matchesPayment = paymentStatus === 'Unpaid';

    return matchesSearch && matchesStatus && matchesPayment;
  });

  const [whatsAppItem, setWhatsAppItem] = useState<{
    customer: any;
    product: any;
  } | null>(null);

  const handleOpenWhatsApp = (sub: SubscriptionItem, customer?: Customer) => {
    const { totalAmount, paid, due, paymentStatus } = calculateSubscriptionDetails(sub);
    const cust = customer || {
      id: sub.customerId,
      name: sub.customerName || 'Customer',
      type: 'Customer' as const,
      phones: [],
      emails: [sub.assignedEmail].filter(Boolean) as string[],
      totalOrders: 0,
      totalSpent: 0,
      dueAmount: 0,
      status: 'Active' as const,
      initials: (sub.customerName || 'C').substring(0, 2).toUpperCase(),
      createdAt: new Date().toISOString()
    };

    setWhatsAppItem({
      customer: cust,
      product: {
        ...sub,
        id: sub.id,
        name: sub.service,
        productStatus: 'Subscription',
        amount: totalAmount,
        paidAmount: paid,
        dueAmount: due,
        paymentStatus: paymentStatus,
        activationDate: sub.activationDate,
        renewalDate: sub.renewalDate,
        expireDate: sub.renewalDate,
        status: sub.status,
        assignedEmail: sub.assignedEmail,
        supplierName: sub.supplierName,
        originalData: sub
      }
    });
  };

  const handleOpenEmailModal = (sub: SubscriptionItem, customer?: Customer) => {
    const { totalAmount, paid, due, paymentStatus } = calculateSubscriptionDetails(sub);
    const cust = customer || {
      id: sub.customerId,
      name: sub.customerName || 'Customer',
      type: 'Customer' as const,
      phones: [],
      emails: [sub.assignedEmail].filter(Boolean) as string[],
      totalOrders: 0,
      totalSpent: 0,
      dueAmount: 0,
      status: 'Active' as const,
      initials: (sub.customerName || 'C').substring(0, 2).toUpperCase(),
      createdAt: new Date().toISOString()
    };

    setEmailingItem({
      customer: cust,
      product: {
        ...sub,
        id: sub.id,
        name: sub.service,
        productStatus: 'Subscription',
        amount: totalAmount,
        paidAmount: paid,
        dueAmount: due,
        paymentStatus: paymentStatus,
        activationDate: sub.activationDate,
        renewalDate: sub.renewalDate,
        expireDate: sub.renewalDate,
        status: sub.status,
        assignedEmail: sub.assignedEmail,
        supplierName: sub.supplierName,
        originalData: sub
      }
    });
  };

  const handleOpenEditModal = (sub: SubscriptionItem, customer?: Customer) => {
    const { totalAmount, paid, due, paymentStatus } = calculateSubscriptionDetails(sub);
    setEditingProduct({
      type: 'subscription',
      data: {
        ...sub,
        id: sub.id,
        name: sub.service,
        purchaseDate: sub.activationDate,
        expireDate: sub.renewalDate,
        amount: totalAmount,
        paidAmount: paid,
        dueAmount: due,
        paymentStatus: paymentStatus,
        serviceAccountId: sub.serviceAccountId,
        assignedEmail: sub.assignedEmail,
        supplierId: sub.supplierId,
        supplierName: sub.supplierName,
        customerId: sub.customerId || customer?.id
      }
    });
  };

  const handleDeleteSubscription = async (sub: SubscriptionItem) => {
    if (!window.confirm(`Are you sure you want to delete "${sub.service}" subscription? This action cannot be undone.`)) return;
    try {
      const res = await fetchWithAuth(`/api/subscriptions/${sub.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onRefresh();
      } else {
        const err = await res.json();
        alert(`Failed to delete subscription: ${err.error || 'Server error'}`);
      }
    } catch (error: any) {
      console.error('Failed to delete subscription', error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleCreateSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || !formData.service) {
      alert('Please select a customer and service name.');
      return;
    }
    setIsSubmitting(true);
    try {
      const newId = `sub-${Date.now()}`;
      const payload = {
        id: newId,
        customerId: formData.customerId,
        service: formData.service,
        plan: formData.plan,
        activationDate: formData.activationDate,
        renewalDate: formData.renewalDate,
        amount: Number(formData.amount || 0),
        paidAmount: Number(formData.paidAmount || 0),
        dueAmount: Number(formData.dueAmount || 0),
        status: formData.status,
        assignedEmail: formData.assignedEmail,
        supplierName: formData.supplierName,
      };

      const res = await fetchWithAuth('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsCreateModalOpen(false);
        setFormData({
          customerId: '',
          service: '',
          plan: '',
          activationDate: new Date().toISOString().split('T')[0],
          renewalDate: '',
          amount: 0,
          paidAmount: 0,
          dueAmount: 0,
          status: 'ACTIVE',
          assignedEmail: '',
          supplierName: '',
        });
        onRefresh();
      } else {
        const err = await res.json();
        alert(`Failed to create subscription: ${err.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      console.error('Error creating subscription:', err);
      alert(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1650px] mx-auto animate-in fade-in duration-200">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Repeat className="w-6 h-6 text-blue-500" />
            Subscriptions & Recurring Revenue
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Monitor SaaS product subscriptions, expiration timelines, customer payments, invoices & direct actions
          </p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-blue-500/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Subscription
        </button>
      </div>

      {/* KPI Stats Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
            <span className="text-xs font-semibold">Total Active Subs</span>
            <Box className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-xl font-bold text-gray-900 dark:text-white font-mono">{totalCount}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="text-xs font-semibold">Active Status</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">{activeCount}</p>
        </div>

        <div className={`p-4 rounded-2xl border transition-all ${
          dueSoonCount > 0 
            ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-400/80 dark:border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.25)]' 
            : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800'
        }`}>
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 mb-1">
            <span className="text-xs font-semibold">Expiring / Due Soon</span>
            <AlertTriangle className={`w-4 h-4 ${dueSoonCount > 0 ? 'animate-bounce text-amber-500' : ''}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono">{dueSoonCount}</p>
            {dueSoonCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 animate-pulse">
                Action Req.
              </span>
            )}
          </div>
        </div>

        <div className={`p-4 rounded-2xl border transition-all ${
          expiredCount > 0 
            ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-400/80 dark:border-rose-500/60 shadow-[0_0_15px_rgba(239,68,68,0.25)]' 
            : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800'
        }`}>
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 mb-1">
            <span className="text-xs font-semibold">Expired</span>
            <Bell className={`w-4 h-4 ${expiredCount > 0 ? 'animate-pulse text-rose-500' : ''}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono">{expiredCount}</p>
            {expiredCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-200/60 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 animate-pulse">
                Renewal Due
              </span>
            )}
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-1">
            <span className="text-xs font-semibold">Total Revenue (Paid)</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
            {currency}{totalPaidRevenue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Main Subscriptions Table Container */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        
        {/* Table Top Toolbar */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2 whitespace-nowrap">
              <Box className="w-4 h-4 text-blue-500" /> All Subscriptions & Services
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              {filteredSubscriptions.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search product, customer, email, supplier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-2.5 py-1.5 rounded-lg text-xs shadow-xs">
              <Filter className="w-3 h-3 text-blue-500 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-gray-900 dark:text-gray-100 font-bold cursor-pointer text-xs pr-1"
              >
                <option value="ALL" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">All Statuses</option>
                <option value="ACTIVE" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">ACTIVE</option>
                <option value="DUE SOON" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">DUE SOON</option>
                <option value="EXPIRED" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">EXPIRED</option>
                <option value="CANCELLED" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">CANCELLED</option>
              </select>
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-2.5 py-1.5 rounded-lg text-xs shadow-xs">
              <Filter className="w-3 h-3 text-blue-500 shrink-0" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-gray-900 dark:text-gray-100 font-bold cursor-pointer text-xs pr-1"
              >
                <option value="All" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">All Types</option>
                <option value="Subscription" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Subscription</option>
              </select>
            </div>

            {/* Payment Filter */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-2.5 py-1.5 rounded-lg text-xs shadow-xs">
              <Filter className="w-3 h-3 text-blue-500 shrink-0" />
              <select
                value={filterPayment}
                onChange={(e) => setFilterPayment(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-gray-900 dark:text-gray-100 font-bold cursor-pointer text-xs pr-1"
              >
                <option value="All" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">All Payments</option>
                <option value="Paid" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Paid</option>
                <option value="Unpaid" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Unpaid</option>
              </select>
            </div>
          </div>
        </div>

        {/* The Exact Table Representation */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4 text-center">Type</th>
                <th className="py-3.5 px-4">Purchase Date</th>
                <th className="py-3.5 px-4">Expire Date</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4 text-right">Due</th>
                <th className="py-3.5 px-4 text-center">Payment</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Invoice</th>
                <th className="py-3.5 px-4 text-center">Connect & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
              {filteredSubscriptions.map((sub) => {
                const customer = customers.find(c => c.id === sub.customerId || (c as any).id === (sub as any).customer_id);
                const productObj = products.find(prod => prod.name === sub.service || prod.name?.toLowerCase() === sub.service?.toLowerCase());
                const { totalAmount, paid, due, isPaid, paymentStatus } = calculateSubscriptionDetails(sub);
                const isDueSoon = sub.status === 'DUE SOON';
                const isExpired = sub.status === 'EXPIRED';

                return (
                  <tr 
                    key={sub.id} 
                    className={`transition-all ${
                      isDueSoon
                        ? 'due-soon-row hover:bg-amber-500/15'
                        : isExpired
                        ? 'expired-row hover:bg-rose-500/15'
                        : 'hover:bg-gray-50/60 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    
                    {/* 1. PRODUCT NAME (Icon + Product Name + Customer Link + Email + Supplier) */}
                    <td className="py-4 px-4 font-bold text-gray-900 dark:text-white">
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          {productObj?.image_url ? (
                            <img
                              src={productObj.image_url}
                              alt=""
                              className={`w-8 h-8 rounded-lg object-cover bg-white border p-0.5 shadow-xs ${
                                isDueSoon
                                  ? 'border-amber-400 dark:border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                                  : isExpired
                                  ? 'border-rose-400 dark:border-rose-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                                  : 'border-gray-200 dark:border-slate-700'
                              }`}
                            />
                          ) : (
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                              isDueSoon
                                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                                : isExpired
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                                : 'bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400'
                            }`}>
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                          {isDueSoon && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                          )}
                          {isExpired && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${
                              isDueSoon 
                                ? 'text-amber-700 dark:text-amber-300' 
                                : isExpired 
                                ? 'text-rose-700 dark:text-rose-300' 
                                : ''
                            }`}>
                              {sub.service}
                            </span>
                            {customer && (
                              <button
                                onClick={() => onOpenCustomerProfile?.(customer, sub.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                                title="View Customer Profile"
                              >
                                <User className="w-3 h-3 text-blue-500" /> {customer.name}
                              </button>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {sub.assignedEmail && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 rounded font-mono font-medium">
                                <Mail className="w-2.5 h-2.5" /> {sub.assignedEmail}
                              </span>
                            )}
                            {sub.supplierName && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800/60 px-1.5 py-0.5 rounded font-semibold">
                                <Building2 className="w-2.5 h-2.5 text-purple-500" /> Supplier: {sub.supplierName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. TYPE */}
                    <td className="py-4 px-4 text-center">
                      <span className="bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300 px-2 py-0.5 rounded font-bold uppercase text-[10px]">
                        SUBSCRIPTION
                      </span>
                    </td>

                    {/* 3. PURCHASE DATE */}
                    <td className="py-4 px-4 font-mono text-gray-500 dark:text-gray-400">
                      {formatDate(sub.activationDate)}
                    </td>

                    {/* 4. EXPIRE DATE */}
                    <td className={`py-4 px-4 font-mono font-bold ${
                      isDueSoon 
                        ? 'text-amber-600 dark:text-amber-400' 
                        : isExpired 
                        ? 'text-rose-600 dark:text-rose-400' 
                        : 'text-gray-500 dark:text-gray-400'
                    }`}>
                      {formatDate(sub.renewalDate)}
                    </td>

                    {/* 5. PAID */}
                    <td className="py-4 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {currency}{Number(paid).toLocaleString()}
                    </td>

                    {/* 6. DUE */}
                    <td className="py-4 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                      {currency}{Number(due).toLocaleString()}
                    </td>

                    {/* 7. PAYMENT BADGE */}
                    <td className="py-4 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                        paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                          : 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                      }`}>
                        {paymentStatus}
                      </span>
                    </td>

                    {/* 8. STATUS BADGE WITH PROFESSIONAL ROTATING BEAM */}
                    <td className="py-4 px-4 text-center">
                      {isDueSoon ? (
                        <span className="pro-beam-badge-amber">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                          <span>DUE SOON</span>
                        </span>
                      ) : isExpired ? (
                        <span className="pro-beam-badge-rose">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                          <span>EXPIRED</span>
                        </span>
                      ) : (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                          sub.status === 'ACTIVE'
                            ? 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800'
                            : 'bg-gray-100 text-gray-600 border-gray-300 dark:bg-slate-800 dark:text-gray-400 dark:border-slate-700'
                        }`}>
                          {sub.status}
                        </span>
                      )}
                    </td>

                    {/* 9. INVOICE BUTTON */}
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={() => window.open(`/invoice/${sub.id}`, '_blank')}
                        className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                        title="View / Print Invoice"
                      >
                        <FileText className="w-3 h-3" /> Invoice
                      </button>
                    </td>

                    {/* 10. CONNECT & ACTIONS (WhatsApp, Email, Reminder, Edit, Delete) */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        {/* WhatsApp Button */}
                        <button
                          onClick={() => handleOpenWhatsApp(sub, customer)}
                          title={`Chat on WhatsApp (Customer: ${customer?.name || 'Customer'}, Phone: ${customer?.phones?.[0] || 'None'})`}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                          <span className="hidden md:inline">WhatsApp</span>
                        </button>

                        {/* Email Action Button (Opens Template Picker Modal) */}
                        <button 
                          onClick={() => handleOpenEmailModal(sub, customer)}
                          title={`Send Email (Choose Template) - ${customer?.emails?.[0] || sub.assignedEmail || 'Customer'}`}
                          className="px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg text-xs font-bold transition-all active:scale-95 inline-flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span className="hidden lg:inline">Email</span>
                        </button>

                        {/* Quick Renewal Reminder Button */}
                        <button 
                          onClick={() => handleOpenEmailModal(sub, customer)}
                          title={`Send Email Reminder (${customer?.emails?.[0] || sub.assignedEmail || 'Customer'})`}
                          className="px-2 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                        </button>

                        {/* Edit Product Button */}
                        <button 
                          onClick={() => handleOpenEditModal(sub, customer)}
                          title="Edit Subscription"
                          className="px-2 py-1.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>

                        {/* Delete Subscription Button */}
                        <button 
                          onClick={() => handleDeleteSubscription(sub)}
                          title="Delete Subscription"
                          className="px-2 py-1.5 bg-red-50 dark:bg-red-950/40 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                  </tr>
                );
              })}

              {filteredSubscriptions.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-14 text-center text-gray-500 dark:text-gray-400">
                    <Box className="w-8 h-8 mx-auto mb-2 text-gray-400 opacity-60" />
                    <p className="font-semibold text-sm">No subscriptions found</p>
                    <p className="text-xs text-gray-400 mt-1">Try adjusting your search query or filters</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      <MasterProductEditModal
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        productType="subscription"
        productData={editingProduct?.data}
        onSave={() => {
          setEditingProduct(null);
          onRefresh();
        }}
      />

      {/* Send Email Template Picker Modal */}
      <SendEmailModal
        isOpen={!!emailingItem}
        onClose={() => setEmailingItem(null)}
        customer={emailingItem?.customer}
        product={emailingItem?.product}
        currency={currency}
      />

      {/* Create Subscription Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-500" /> Create New Subscription
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubscription} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Customer Select */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Select Customer *
                </label>
                <select
                  required
                  value={formData.customerId}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">Choose a customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.emails?.[0] || c.phones?.[0] || 'No contact info'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Service Name / Product */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Product / Service Name *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Google AI Pro, ChatGPT Plus, Canva Pro"
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {products.length > 0 && (
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          const selected = products.find(p => p.name === e.target.value);
                          setFormData({
                            ...formData,
                            service: selected?.name || e.target.value,
                            amount: selected?.price ? Number(selected.price) : formData.amount,
                            paidAmount: selected?.price ? Number(selected.price) : formData.paidAmount,
                            dueAmount: 0
                          });
                        }
                      }}
                      className="px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold cursor-pointer shrink-0"
                    >
                      <option value="">Quick Pick</option>
                      {products.map((p, idx) => (
                        <option key={idx} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Plan Details & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Plan Details
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1 Month, Annual, Shared Slot"
                    value={formData.plan}
                    onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Initial Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DUE SOON">DUE SOON</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                </div>
              </div>

              {/* Purchase Date & Renewal Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Purchase Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.activationDate}
                    onChange={(e) => setFormData({ ...formData, activationDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Expire / Renewal Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.renewalDate}
                    onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Amount, Paid & Due */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-50 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Total Amount ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => {
                      const amt = parseFloat(e.target.value) || 0;
                      const paid = parseFloat(formData.paidAmount as any) || 0;
                      setFormData({ ...formData, amount: amt, dueAmount: Math.max(0, amt - paid) });
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                    Paid Amount ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.paidAmount}
                    onChange={(e) => {
                      const paid = parseFloat(e.target.value) || 0;
                      const amt = parseFloat(formData.amount as any) || 0;
                      setFormData({ ...formData, paidAmount: paid, dueAmount: Math.max(0, amt - paid) });
                    }}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 focus:ring-2 focus:ring-emerald-500 outline-none font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1.5">
                    Due Amount ({currency})
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={formData.dueAmount}
                    className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-slate-700 rounded-lg bg-gray-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400 outline-none font-mono font-bold cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Assigned Email & Supplier */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Assigned Account Email
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. user@gmail.com"
                    value={formData.assignedEmail}
                    onChange={(e) => setFormData({ ...formData, assignedEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MS Official, FastStore"
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Creating...' : 'Create Subscription'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* SEND WHATSAPP MODAL */}
      {whatsAppItem && (
        <SendWhatsAppModal
          isOpen={!!whatsAppItem}
          onClose={() => setWhatsAppItem(null)}
          customer={whatsAppItem.customer}
          product={whatsAppItem.product}
          currency={currency}
        />
      )}

    </div>
  );
};
