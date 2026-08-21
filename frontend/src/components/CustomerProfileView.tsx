import React, { useState, useEffect, useRef } from 'react';
import {
  Edit3, Contact, Tv, ArrowRight, Folder, ShoppingCart, 
  Wallet, TrendingUp, History, Mail, Phone, CheckCircle2, 
  ExternalLink, Plus, Trash2, Facebook, Youtube, Globe, 
  CreditCard, Repeat, AlertTriangle, FileText, Copy, Bell, 
  X, MapPin, Box, Upload, Save, Filter, Package, Send, AlertCircle, DollarSign, Calendar, Clock, Gift, Shield, ChevronDown, Check, Search, Star, ArrowUp, MessageSquare, Building2
} from 'lucide-react';
import {
  Customer, SubscriptionItem, PurchaseHistoryItem, ActivityTimelineItem,
  CurrencySymbol, OrderItem, ServiceAccount, InvoiceItem
} from '../types';
import { MasterProductEditModal } from './MasterProductEditModal';
import { AddPaymentModal } from './AddPaymentModal';
import { AddProductModal } from './AddProductModal';
import { SendEmailModal } from './SendEmailModal';
import { SendWhatsAppModal } from './SendWhatsAppModal';
import { fetchWithAuth } from '../utils/api';

type TabType = 'Overview' | 'All Product';

interface CustomerProfileViewProps {
  customer: Customer;
  subscriptions: SubscriptionItem[];
  purchases: PurchaseHistoryItem[];
  activities: ActivityTimelineItem[];
  currency: CurrencySymbol;
  onEditProfile: (customer: Customer) => void;
  onDeleteProfile: (customerId: string) => void;
  onNewSale: (customerId: string) => void;
  onCreateInvoice?: () => void;
  onSendReminder: (customerId: string) => void;
  orders?: OrderItem[];
  serviceAccounts?: ServiceAccount[];
  onRefresh?: () => void;
  initialProductId?: string;
  onClearInitialProduct?: () => void;
}

// Crisp WhatsApp SVG Icon Component
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

const formatWhatsAppLink = (phoneStr: string, message: string = '') => {
  let cleaned = (phoneStr || '').replace(/[^0-9]/g, '');
  if (cleaned.startsWith('01') && cleaned.length === 11) {
    cleaned = '88' + cleaned;
  }
  const encodedMsg = encodeURIComponent(message);
  return `https://wa.me/${cleaned}${encodedMsg ? `?text=${encodedMsg}` : ''}`;
};

export const CustomerProfileView: React.FC<CustomerProfileViewProps> = ({
  customer, subscriptions, purchases, activities, currency,
  onEditProfile, onDeleteProfile, onNewSale, onCreateInvoice,
  onSendReminder, orders = [], serviceAccounts = [], onRefresh, initialProductId
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialProductId ? 'All Product' : 'Overview');
  const [isReminderSent, setIsReminderSent] = useState(false);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState(customer.notes || '');
  const [isUploading, setIsUploading] = useState(false);
  const [emailingProduct, setEmailingProduct] = useState<any>(null);
  const [whatsAppProduct, setWhatsAppProduct] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    fetchWithAuth('/api/products')
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.error(err));
  }, []);

  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

  const [filterPayment, setFilterPayment] = useState('All');
  const [filterProductStatus, setFilterProductStatus] = useState('All');

  const [editingProduct, setEditingProduct] = useState<{type: 'subscription'|'one-time', data: any} | null>(null);

  const primaryPhone = customer.phones?.[0] || '';
  const primaryEmail = customer.emails?.[0] || '';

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

  useEffect(() => {
    setEditedNotes(customer.notes || '');
  }, [customer.notes]);

  const customerSubs = subscriptions.filter(s => s.customerId === customer.id || (s as any).customer_id === customer.id);
  const activeSubs = customerSubs.filter(s => s.status !== 'CANCELLED');
  const customerOrders = orders.filter(o => o.customerId === customer.id || (o as any).customer_id === customer.id);
  const customerTimeline = activities.filter(a => a.customerId === customer.id || (a as any).customer_id === customer.id);
  const assignedAccounts = serviceAccounts.filter(acc =>
    acc.assignedCustomers?.some(c => (typeof c === 'string' ? c === customer.name : (c.id === customer.id || c.name === customer.name)))
  );

  const lastOpenedProductIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialProductId && lastOpenedProductIdRef.current !== initialProductId) {
      const sub = subscriptions.find(s => (s.customerId === customer.id || (s as any).customer_id === customer.id) && s.id === initialProductId);
      if (sub) {
        lastOpenedProductIdRef.current = initialProductId;
        setEditingProduct({ type: 'subscription', data: sub });
      } else {
        const order = orders.find(o => (o.customerId === customer.id || (o as any).customer_id === customer.id) && o.id === initialProductId);
        if (order) {
          lastOpenedProductIdRef.current = initialProductId;
          setEditingProduct({ type: 'one-time', data: order });
        }
      }
    }
  }, [initialProductId, customer.id, subscriptions, orders]);

  const handleCloseEditModal = () => {
    setEditingProduct(null);
  };

  const allProducts = [
    ...customerSubs.map(s => {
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

      return {
        id: s.id,
        type: 'subscription',
        name: s.service,
        productStatus: 'Subscription',
        purchaseDate: s.activationDate,
        expireDate: s.renewalDate,
        amount: totalAmount,
        paidAmount: paid ?? 0,
        dueAmount: due ?? 0,
        paymentStatus: isPaid ? 'Paid' : 'Unpaid',
        status: s.status,
        assignedEmail: s.assignedEmail,
        supplierId: s.supplierId,
        supplierName: s.supplierName,
        originalData: {
          ...s,
          paidAmount: paid ?? 0,
          dueAmount: due ?? 0
        }
      };
    }),
    ...customerOrders.map(o => {
      const rawPaid = o.paidAmount !== undefined && o.paidAmount !== null ? o.paidAmount : ((o as any).paid_amount !== undefined && (o as any).paid_amount !== null ? (o as any).paid_amount : null);
      const rawDue = o.dueAmount !== undefined && o.dueAmount !== null ? o.dueAmount : ((o as any).due_amount !== undefined && (o as any).due_amount !== null ? (o as any).due_amount : null);
      const totalAmount = Number(o.amount || 0);

      let paid = rawPaid !== null ? Number(rawPaid) : null;
      let due = rawDue !== null ? Number(rawDue) : null;

      if (paid === null && due === null) {
        if (o.paymentStatus === 'Paid') {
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
        if (o.paymentStatus === 'Paid') {
          paid = totalAmount;
          due = 0;
        } else {
          due = totalAmount;
          paid = 0;
        }
      }

      const isPaid = (due === 0) || o.paymentStatus === 'Paid';

      return {
        id: o.id,
        type: 'order',
        name: o.productName,
        productStatus: 'none',
        purchaseDate: o.date,
        expireDate: '-',
        amount: totalAmount,
        paidAmount: paid ?? 0,
        dueAmount: due ?? 0,
        paymentStatus: isPaid ? 'Paid' : 'Unpaid',
        status: o.deliveryStatus === 'Completed' ? 'Lifetime' : o.deliveryStatus.toUpperCase(),
        assignedEmail: o.assignedEmail,
        supplierId: o.supplierId,
        supplierName: o.supplierName,
        originalData: {
          ...o,
          paidAmount: paid ?? 0,
          dueAmount: due ?? 0
        }
      };
    })
  ];

  const filteredProducts = allProducts.filter(p => {
    let matchesType = true;
    if (filterProductStatus === 'Subscription') matchesType = p.productStatus === 'Subscription';
    if (filterProductStatus === 'none') matchesType = p.productStatus === 'none';

    let matchesPayment = true;
    if (filterPayment === 'Paid') matchesPayment = p.paymentStatus === 'Paid';
    if (filterPayment === 'Unpaid') matchesPayment = p.paymentStatus === 'Unpaid';

    return matchesType && matchesPayment;
  });

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${customer.name}? This will remove all associated subscriptions and order history.`)) {
      onDeleteProfile(customer.id);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('image', file);
      try {
        const res = await fetchWithAuth('/api/upload', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.url) {
          await fetchWithAuth(`/api/customers/${customer.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...customer, avatarUrl: data.url })
          });
          if (onRefresh) onRefresh();
        }
      } catch (err) {
        console.error('Upload failed', err);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSaveNotes = async () => {
    try {
      await fetchWithAuth(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, notes: editedNotes })
      });
      if (onRefresh) onRefresh();
      setIsEditingNotes(false);
    } catch (err) {
      console.error('Error saving notes', err);
    }
  };

  const handleSetPrimaryPhone = async (index: number) => {
    if (index === 0 || !customer.phones || customer.phones.length <= index) return;
    const newPhones = [...customer.phones];
    const [selected] = newPhones.splice(index, 1);
    newPhones.unshift(selected);

    try {
      await fetchWithAuth(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, phones: newPhones })
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Failed to update primary phone', err);
    }
  };

  const handleSetPrimaryEmail = async (index: number) => {
    if (index === 0 || !customer.emails || customer.emails.length <= index) return;
    const newEmails = [...customer.emails];
    const [selected] = newEmails.splice(index, 1);
    newEmails.unshift(selected);

    try {
      await fetchWithAuth(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, emails: newEmails })
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Failed to update primary email', err);
    }
  };

  const handleOpenWhatsApp = (product: any) => {
    setWhatsAppProduct(product);
  };

  const handleDeleteProduct = async (product: any) => {
    if (!window.confirm(`Are you sure you want to delete ${product.name}?`)) return;
    try {
      const endpoint = product.type === 'subscription' 
        ? `/api/subscriptions/${product.id}`
        : `/api/orders/${product.id}`;
      
      const res = await fetchWithAuth(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        if (onRefresh) onRefresh();
      } else {
        alert(`Failed to delete: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const calculatedTotalSpent = allProducts.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  const calculatedDueAmount = allProducts.reduce((sum, p) => sum + Number(p.dueAmount || 0), 0);

  const displayTotalSpent = calculatedTotalSpent > 0 ? calculatedTotalSpent : Number(customer.totalSpent || 0);
  const displayDueAmount = calculatedDueAmount >= 0 ? calculatedDueAmount : Number(customer.dueAmount || 0);

  const tabs: TabType[] = ['Overview', 'All Product'];

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
      
      {/* Dynamic Header */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="relative p-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="flex items-center gap-5">
              <div 
                onClick={handleAvatarClick}
                className={`w-20 h-20 rounded-2xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center text-blue-600 font-bold text-2xl shrink-0 shadow-xs relative overflow-hidden group cursor-pointer ${isUploading ? 'opacity-50' : ''}`}
              >
                {customer.avatarUrl ? (
                  <img src={customer.avatarUrl} alt={customer.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{customer.initials}</span>
                )}
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Upload className="w-4 h-4 text-white mb-1" />
                  <span className="text-[9px] text-white font-bold">Upload</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{customer.name}</h2>
                  <span className={`px-2.5 py-0.5 text-xs font-bold uppercase rounded-full ${
                    customer.status === 'Active' || (customer.status as string) === 'ACTIVE' 
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400 border border-red-200 dark:border-red-800'
                  }`}>
                    {customer.status}
                  </span>
                  <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                    {customer.type}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-gray-600 dark:text-gray-300 mt-2">
                  <span className="inline-flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-900/50 font-semibold">
                    <Mail className="w-3.5 h-3.5 text-blue-500" />
                    <span>{primaryEmail || 'No Primary Email'}</span>
                    {primaryEmail && <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.2 rounded font-bold uppercase ml-1">Primary</span>}
                  </span>

                  <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-900/50 font-semibold">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{primaryPhone || 'No Primary Phone'}</span>
                    {primaryPhone && <span className="text-[9px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold uppercase ml-1">Primary</span>}
                  </span>

                  {primaryPhone && (
                    <button
                      onClick={() => window.open(formatWhatsAppLink(primaryPhone, `Hello ${customer.name}, MS Digital Store support here.`), '_blank')}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                      title="Open WhatsApp Chat"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                      <span>WhatsApp Chat</span>
                    </button>
                  )}
                  {customer.address && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" /> {customer.address}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
              <button onClick={() => onEditProfile(customer)} className="flex-1 lg:flex-none items-center justify-center gap-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-slate-700 h-10 px-4 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors font-semibold text-xs shadow-xs flex">
                <Edit3 className="w-4 h-4" /> Edit Profile
              </button>
              {onCreateInvoice && (
                <button onClick={onCreateInvoice} className="flex-1 lg:flex-none items-center justify-center gap-2 bg-indigo-600 text-white border border-transparent h-10 px-4 rounded-xl hover:bg-indigo-700 transition-all font-semibold text-xs shadow-sm flex">
                  <FileText className="w-4 h-4" /> Create Invoice
                </button>
              )}
              <button onClick={() => setIsAddProductModalOpen(true)} className="flex-1 lg:flex-none items-center justify-center gap-2 bg-emerald-600 text-white border border-transparent h-10 px-4 rounded-xl hover:bg-emerald-700 transition-all font-semibold text-xs shadow-sm flex">
                <Package className="w-4 h-4" /> Add Product
              </button>
              <button onClick={() => onNewSale(customer.id)} className="flex-1 lg:flex-none items-center justify-center gap-2 bg-blue-600 text-white border border-transparent h-10 px-4 rounded-xl hover:bg-blue-700 transition-all font-semibold text-xs shadow-sm flex">
                <ShoppingCart className="w-4 h-4" /> New Order
              </button>
              <button onClick={handleDelete} className="flex-1 lg:flex-none items-center justify-center gap-2 bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-transparent h-10 px-4 rounded-xl hover:bg-red-100 transition-colors font-semibold text-xs shadow-sm flex">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
          
          {/* Financial Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 border border-gray-100 dark:border-slate-800 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Total Spent</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white font-mono">{currency}{displayTotalSpent.toLocaleString()}</p>
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 border border-gray-100 dark:border-slate-800 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Repeat className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Active Services</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white font-mono">{activeSubs.length}</p>
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 border border-gray-100 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Due Balance</p>
                  <p className="text-lg font-bold text-amber-600 dark:text-amber-500 font-mono">{currency}{displayDueAmount.toLocaleString()}</p>
                </div>
              </div>
              <button onClick={() => setIsAddingPayment(true)} className="p-2 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-200 dark:hover:bg-emerald-800 transition-colors" title="Add Payment">
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/50 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 px-6 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800/50'
                  : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="animate-in fade-in duration-200">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              {/* Core Information */}
              <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex justify-between items-center">
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                    <Contact className="w-4 h-4 text-blue-500" /> Core Contact Information
                  </h3>
                  <button onClick={() => onEditProfile(customer)} className="text-blue-600 dark:text-blue-400 text-xs font-bold hover:underline flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Manage Contacts
                  </button>
                </div>

                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                  {/* Phone Numbers Box */}
                  <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" /> Phone Numbers ({customer.phones?.length || 0})
                      </span>
                    </div>

                    <div className="space-y-2">
                      {customer.phones && customer.phones.length > 0 ? (
                        customer.phones.map((phone, idx) => (
                          <div key={'phone-' + idx} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 shadow-xs">
                            <div className="flex items-center gap-2 font-mono text-gray-900 dark:text-white">
                              {idx === 0 ? (
                                <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-600 text-white shadow-xs">
                                  Primary / WhatsApp
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-gray-100 dark:bg-slate-800 text-gray-500">
                                  Secondary #{idx}
                                </span>
                              )}
                              <span>{phone}</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => window.open(formatWhatsAppLink(phone, `Hello ${customer.name}, this is MS Digital Store.`), '_blank')}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                                title="Chat on WhatsApp"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                              </button>
                              {idx > 0 && (
                                <button
                                  onClick={() => handleSetPrimaryPhone(idx)}
                                  className="px-2 py-1 text-[10px] font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
                                  title="Make this the Primary Phone"
                                >
                                  Set Primary
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-400">No phone numbers recorded.</p>
                      )}
                    </div>
                  </div>

                  {/* Email Addresses Box */}
                  <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-blue-600" /> Email Addresses ({customer.emails?.length || 0})
                      </span>
                    </div>

                    <div className="space-y-2">
                      {customer.emails && customer.emails.length > 0 ? (
                        customer.emails.map((email, idx) => (
                          <div key={'email-' + idx} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 shadow-xs">
                            <div className="flex items-center gap-2 text-gray-900 dark:text-white truncate pr-2">
                              {idx === 0 ? (
                                <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-600 text-white shadow-xs shrink-0">
                                  Primary (Default)
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-gray-100 dark:bg-slate-800 text-gray-500 shrink-0">
                                  Secondary #{idx}
                                </span>
                              )}
                              <span className="truncate">{email}</span>
                            </div>

                            {idx > 0 && (
                              <button
                                onClick={() => handleSetPrimaryEmail(idx)}
                                className="px-2 py-1 text-[10px] font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors shrink-0"
                                title="Make this the Primary Email"
                              >
                                Set Primary
                              </button>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-400">No email addresses recorded.</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block font-bold text-gray-400 uppercase tracking-wider text-[10px] mb-1">Social & Links</span>
                    <div className="space-y-1.5">
                      {customer.facebook && <a href={customer.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-blue-600 hover:underline"><Facebook className="w-3.5 h-3.5"/> Facebook Profile</a>}
                      {customer.youtube && <a href={customer.youtube} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-red-600 hover:underline"><Youtube className="w-3.5 h-3.5"/> YouTube Channel</a>}
                      {customer.website && <a href={customer.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-indigo-600 hover:underline"><Globe className="w-3.5 h-3.5"/> Personal Website</a>}
                      {!customer.facebook && !customer.youtube && !customer.website && <p className="text-gray-400">No social links.</p>}
                    </div>
                  </div>

                  <div>
                    <span className="block font-bold text-gray-400 uppercase tracking-wider text-[10px] mb-1">Physical Address</span>
                    <p className="text-gray-900 dark:text-white font-medium">{customer.address || 'N/A'}</p>
                  </div>

                  <div className="sm:col-span-2 relative">
                    <div className="flex justify-between items-center mb-1">
                      <span className="block font-bold text-gray-400 uppercase tracking-wider text-[10px]">Notes / Remarks</span>
                      {!isEditingNotes ? (
                        <button onClick={() => setIsEditingNotes(true)} className="text-blue-600 dark:text-blue-400 hover:underline text-[10px] font-bold flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit</button>
                      ) : (
                        <div className="flex gap-2">
                          <button onClick={() => setIsEditingNotes(false)} className="text-gray-500 hover:underline text-[10px] font-bold">Cancel</button>
                          <button onClick={handleSaveNotes} className="text-emerald-600 hover:underline text-[10px] font-bold flex items-center gap-1"><Save className="w-3 h-3" /> Save</button>
                        </div>
                      )}
                    </div>
                    {isEditingNotes ? (
                       <textarea 
                         value={editedNotes}
                         onChange={(e) => setEditedNotes(e.target.value)}
                         className="w-full h-24 p-3 bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-xs"
                         placeholder="Enter customer notes..."
                       />
                    ) : (
                       <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap bg-gray-50 dark:bg-slate-800/50 p-3 rounded-lg border border-gray-100 dark:border-slate-700">{customer.notes || 'No notes available.'}</p>
                    )}
                  </div>
                </div>
              </section>
              
              {/* Assigned Accounts (Slot Tracking) */}
              <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30">
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2"><Folder className="w-4 h-4 text-gray-400" /> Assigned Accounts Tracking</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Platform</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Renewal Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
                      {assignedAccounts.map(acc => (
                        <tr key={acc.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">{acc.platform}</td>
                          <td className="py-3 px-4 text-gray-500">{acc.email}</td>
                          <td className="py-3 px-4 font-mono text-gray-500">{acc.renewalDate}</td>
                        </tr>
                      ))}
                      {assignedAccounts.length === 0 && (
                        <tr><td colSpan={3} className="py-6 text-center text-gray-500">No assigned accounts found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              {/* Activity Timeline */}
              <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col max-h-[600px]">
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30">
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2"><History className="w-4 h-4 text-gray-400" /> Activity History</h3>
                </div>
                <div className="p-5 flex-1 overflow-y-auto">
                  <div className="relative pl-3 border-l-2 border-gray-200 dark:border-slate-800 space-y-6">
                    {customerTimeline.map(item => {
                      let dot = 'bg-blue-600';
                      if ((item.type as string) === 'support') dot = 'bg-indigo-500';
                      if (item.type === 'renewal') dot = 'bg-rose-500';
                      if (item.type === 'account') dot = 'bg-gray-400';
                      return (
                        <div key={item.id} className="relative">
                          <div className={`absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full ${dot} ring-4 ring-white dark:ring-slate-900`} />
                          <div className="pl-3">
                            <p className="text-xs font-bold text-gray-900 dark:text-white">{item.title}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.description}</p>
                            <span className="block text-[10px] text-gray-400 font-mono mt-1">{item.timestamp}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ALL PRODUCT TAB */}
        {activeTab === 'All Product' && (
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                 <Box className="w-4 h-4 text-blue-500" /> Complete Purchase & Subscription History
              </h3>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-lg text-xs shadow-xs">
                     <Filter className="w-3 h-3 text-blue-500 shrink-0" />
                     <select 
                        value={filterProductStatus} 
                        onChange={(e) => setFilterProductStatus(e.target.value)} 
                        className="bg-transparent border-none focus:outline-none text-gray-900 dark:text-gray-100 font-bold cursor-pointer pr-1"
                     >
                        <option value="All" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">All Types</option>
                        <option value="Subscription" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Subscriptions</option>
                        <option value="none" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">One-time Orders</option>
                     </select>
                  </div>
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-lg text-xs shadow-xs">
                     <Filter className="w-3 h-3 text-blue-500 shrink-0" />
                     <select 
                        value={filterPayment} 
                        onChange={(e) => setFilterPayment(e.target.value)} 
                        className="bg-transparent border-none focus:outline-none text-gray-900 dark:text-gray-100 font-bold cursor-pointer pr-1"
                     >
                        <option value="All" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">All Payments</option>
                        <option value="Paid" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Paid</option>
                        <option value="Unpaid" className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">Unpaid</option>
                     </select>
                  </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4 text-center">Type</th>
                    <th className="py-3 px-4">Purchase Date</th>
                    <th className="py-3 px-4">Expire Date</th>
                    <th className="py-3 px-4 text-right">Paid</th>
                    <th className="py-3 px-4 text-right">Due</th>
                    <th className="py-3 px-4 text-center">Payment</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Invoice</th>
                    <th className="py-3 px-4 text-center">Connect & Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
                  {filteredProducts.map(p => {
                    const productObj = products.find(prod => prod.name === p.name);
                    const isDueSoon = p.status === 'DUE SOON' || p.status === 'DUE';
                    const isExpired = p.status === 'EXPIRED';

                    return (
                    <tr 
                      key={p.id} 
                      className={`transition-all ${
                        isDueSoon
                          ? 'due-soon-row hover:bg-amber-500/15'
                          : isExpired
                          ? 'expired-row hover:bg-rose-500/15'
                          : 'hover:bg-gray-50/60 dark:hover:bg-slate-800/50'
                      }`}
                    >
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
                            <span className={`block text-sm ${
                              isDueSoon 
                                ? 'text-amber-700 dark:text-amber-300' 
                                : isExpired 
                                ? 'text-rose-700 dark:text-rose-300' 
                                : ''
                            }`}>
                              {p.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {p.assignedEmail && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 rounded font-mono font-medium">
                                  <Mail className="w-2.5 h-2.5" /> {p.assignedEmail}
                                </span>
                              )}
                              {p.supplierName && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800/60 px-1.5 py-0.5 rounded font-semibold">
                                  <Building2 className="w-2.5 h-2.5 text-purple-500" /> Supplier: {p.supplierName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                         <span className="bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300 px-2 py-0.5 rounded font-bold uppercase text-[10px]">{p.productStatus}</span>
                      </td>
                      <td className="py-4 px-4 font-mono text-gray-500">{formatDate(p.purchaseDate)}</td>
                      <td className={`py-4 px-4 font-mono font-bold ${
                        isDueSoon 
                          ? 'text-amber-600 dark:text-amber-400' 
                          : isExpired 
                          ? 'text-rose-600 dark:text-rose-400' 
                          : 'text-gray-500'
                      }`}>
                        {formatDate(p.expireDate)}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">{currency}{Number(p.paidAmount).toLocaleString()}</td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">{currency}{Number(p.dueAmount).toLocaleString()}</td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                          p.paymentStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                            : 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                        }`}>
                          {p.paymentStatus}
                        </span>
                      </td>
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
                            ['ACTIVE', 'Lifetime', 'COMPLETED'].includes(p.status)
                              ? 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800'
                              : 'bg-gray-100 text-gray-600 border-gray-300 dark:bg-slate-800 dark:text-gray-400 dark:border-slate-700'
                          }`}>
                            {p.status}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button onClick={() => window.open(`/invoice/${p.id}`, '_blank')} className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1">
                           <FileText className="w-3 h-3" /> Invoice
                        </button>
                      </td>

                      {/* Action & Connect Buttons (WhatsApp & Primary Email) */}
                      <td className="py-4 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {/* 1. Primary WhatsApp Button */}
                          <button
                            onClick={() => handleOpenWhatsApp(p)}
                            title={`Chat on WhatsApp (Primary: ${primaryPhone || 'None'})`}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1 shadow-xs"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                            <span className="hidden md:inline">WhatsApp</span>
                          </button>

                          {/* 2. Send Email Action Button (Opens Template Picker Modal) */}
                          <button 
                            onClick={() => setEmailingProduct(p)}
                            title={`Send Email (Choose Template) - Default: ${primaryEmail || 'None'}`}
                            className="px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg text-xs font-bold transition-all active:scale-95 inline-flex items-center gap-1 shadow-xs"
                          >
                             <Mail className="w-3.5 h-3.5" />
                             <span className="hidden lg:inline">Email</span>
                          </button>

                          {/* 3. Quick Renewal Reminder / Email Modal (for subscriptions) */}
                          {p.type === 'subscription' && (
                            <button 
                              onClick={() => setEmailingProduct(p)}
                              title={`Send Email Reminder (Default: ${primaryEmail || 'None'})`}
                              className="px-2 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center"
                            >
                               <Send className="w-3 h-3" />
                            </button>
                          )}

                          {/* 4. Edit Product */}
                          <button 
                            onClick={() => {
                              if (p.type === 'subscription') setEditingProduct({ type: 'subscription', data: p.originalData });
                              else setEditingProduct({ type: 'one-time', data: p.originalData });
                            }}
                            title="Edit Product"
                            className="px-2 py-1.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center"
                          >
                             <Edit3 className="w-3 h-3" />
                          </button>

                          {/* 5. Delete Product */}
                          <button 
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete Product"
                            className="px-2 py-1.5 bg-red-50 dark:bg-red-950/40 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg text-xs font-bold transition-colors inline-flex items-center"
                          >
                             <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <tr><td colSpan={10} className="py-12 text-center text-gray-500">No products or subscriptions found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* Modals */}
      <MasterProductEditModal
        isOpen={!!editingProduct}
        onClose={handleCloseEditModal}
        productType={editingProduct?.type as any}
        productData={editingProduct?.data}
        onSave={() => {
          handleCloseEditModal();
          onRefresh?.();
        }}
      />
      <AddPaymentModal isOpen={isAddingPayment} onClose={() => setIsAddingPayment(false)} customer={customer} currency={currency} onPaymentAdded={() => { onRefresh?.(); setIsAddingPayment(false); }} />
      
      {/* Add Product Modal */}
      <AddProductModal
        isOpen={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        customerId={customer.id}
        onSave={() => {
          if (onRefresh) onRefresh();
        }}
      />

      {/* Send Email Template Picker Modal */}
      <SendEmailModal
        isOpen={!!emailingProduct}
        onClose={() => setEmailingProduct(null)}
        customer={customer}
        product={emailingProduct}
        currency={currency}
      />

      {/* Send WhatsApp Modal */}
      {whatsAppProduct && (
        <SendWhatsAppModal
          isOpen={!!whatsAppProduct}
          onClose={() => setWhatsAppProduct(null)}
          customer={customer}
          product={whatsAppProduct}
          currency={currency}
        />
      )}
    </div>
  );
};
