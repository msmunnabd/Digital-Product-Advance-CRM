import React, { useState } from 'react';
import { Repeat, Bell, CheckCircle2, AlertTriangle, Edit, Trash2, Plus, X, MessageCircle, Search, Filter, MoreVertical, FileText, Eye, XCircle, Mail, Building2 } from 'lucide-react';
import { SubscriptionItem, Customer, CurrencySymbol } from '../types';
import { MasterProductEditModal } from './MasterProductEditModal';
import { fetchWithAuth } from '../utils/api';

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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedId, setSelectedId] = useState<string | number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [serviceEditOpen, setServiceEditOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubscriptionItem | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getDisplayStatus = (sub: SubscriptionItem) => {
    return sub.status || 'ACTIVE';
  };

  const [formData, setFormData] = useState<Partial<SubscriptionItem>>({
    customerId: '',
    service: '',
    plan: '',
    activationDate: '',
    renewalDate: '',
    amount: 0,
    status: 'ACTIVE'
  });

  const handleOpenCreate = () => {
    setModalMode('create');
    setFormData({
      customerId: '',
      service: '',
      plan: '',
      activationDate: '',
      renewalDate: '',
      amount: 0,
      status: 'ACTIVE'
    });
    setSelectedId(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sub: SubscriptionItem) => {
    setModalMode('edit');
    setFormData(sub);
    setSelectedId(sub.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to delete this subscription?')) return;
    try {
      const res = await fetchWithAuth(`/api/subscriptions/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to delete subscription', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = modalMode === 'create' 
        ? '/api/subscriptions' 
        : `/api/subscriptions/${selectedId}`;
        
      const res = await fetchWithAuth(url, {
        method: modalMode === 'create' ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        setIsModalOpen(false);
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to save subscription', error);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Subscriptions & Recurring Revenue
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Monitor active SaaS subscriptions, renewal dates, and automated reminders
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Subscription
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button 
          onClick={() => setStatusFilter('ALL')} 
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${statusFilter === 'ALL' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700 dark:hover:bg-slate-700'}`}
        >
          All Active
        </button>
        <button 
          onClick={() => setStatusFilter('DUE SOON')} 
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${statusFilter === 'DUE SOON' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700 dark:hover:bg-slate-700'}`}
        >
          Expiring in 7 Days
        </button>
        <button 
          onClick={() => setStatusFilter('EXPIRED')} 
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${statusFilter === 'EXPIRED' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700 dark:hover:bg-slate-700'}`}
        >
          Expired
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by service or customer name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
          />
        </div>
        <div className="relative min-w-[160px]">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg text-sm appearance-none focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DUE SOON">Due Soon</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-[11px] text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-800/80 uppercase font-bold border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Service Name</th>
                <th className="px-5 py-3.5">Renewal / Expiry Date</th>
                <th className="px-5 py-3.5 text-right">Recurring Fee</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-center">View</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
              {subscriptions
                .filter((sub) => {
                  const displayStatus = getDisplayStatus(sub);
                  if (displayStatus === 'CANCELLED') return false;
                  
                  const customer = customers.find(c => c.id === sub.customerId);
                  const customerName = customer ? customer.name.toLowerCase() : '';
                  const serviceName = sub.service.toLowerCase();
                  const searchMatch =
                    customerName.includes(searchQuery.toLowerCase()) ||
                    serviceName.includes(searchQuery.toLowerCase());
                  const statusMatch = statusFilter === 'ALL' || displayStatus === statusFilter;
                  return searchMatch && statusMatch;
                })
                .map((sub) => {
                  const customer = customers.find(c => c.id === sub.customerId);
                  const displayStatus = getDisplayStatus(sub);

                  return (
                    <tr
                      key={sub.id}
                      className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-5 py-4 text-gray-900 dark:text-white">
                        {customer ? (
                          <button 
                            onClick={() => onOpenCustomerProfile?.(customer)}
                            className="cursor-pointer hover:text-blue-600 hover:underline transition-colors text-left"
                          >
                            {customer.name}
                          </button>
                        ) : (
                          'Unknown Customer'
                        )}
                      </td>
                      <td className="px-5 py-4 font-bold text-gray-900 dark:text-white">
                        <button
                          onClick={() => handleOpenEdit(sub)}
                          className="hover:text-blue-600 transition-colors text-left font-bold"
                          title="Edit Subscription"
                        >
                          {sub.service}
                        </button>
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
                      </td>
                      <td className="px-5 py-4 font-mono text-gray-500 dark:text-gray-400">
                        {formatDate(sub.renewalDate)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {currency}
                        {Number(sub.amount).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                            displayStatus === 'ACTIVE'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                              : displayStatus === 'DUE SOON'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {displayStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => customer && onOpenCustomerProfile?.(customer, sub.id as string)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold text-[11px] rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors shadow-sm"
                          title="View Profile and Product"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right relative">
                        <button
                          onClick={() => setOpenMenuId(openMenuId === sub.id ? null : (sub.id as string))}
                          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>
                        {openMenuId === sub.id && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)}></div>
                            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-xl z-50 py-1 text-xs">
                              {customer && (
                                <button
                                  onClick={() => { onOpenCustomerProfile?.(customer); setOpenMenuId(null); }}
                                  className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2 text-gray-700 dark:text-gray-200"
                                >
                                  <Eye className="w-4 h-4" /> View Profile
                                </button>
                              )}
                              <button
                                onClick={() => { handleOpenEdit(sub); setOpenMenuId(null); }}
                                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2 text-gray-700 dark:text-gray-200"
                              >
                                <Edit className="w-4 h-4" /> Edit Service
                              </button>
                              <button
                                onClick={() => { setOpenMenuId(null); if (onCreateInvoice) onCreateInvoice(); }}
                                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2 text-gray-700 dark:text-gray-200"
                              >
                                <FileText className="w-4 h-4" /> Generate Invoice
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    const res = await fetchWithAuth(`/api/subscriptions/${sub.id}`, {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ ...sub, status: 'CANCELLED' })
                                    });
                                    if (res.ok) onRefresh();
                                  } catch (error) {
                                    console.error('Failed to cancel subscription', error);
                                  }
                                  setOpenMenuId(null);
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2 text-red-600 dark:text-red-400"
                              >
                                <XCircle className="w-4 h-4" /> Cancel Subscription
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {modalMode === 'create' ? 'Create Subscription' : 'Edit Subscription'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Customer
                </label>
                <select
                  required
                  value={formData.customerId || ''}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">Select Customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Service Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.service || ''}
                  onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. AWS"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Plan Details
                </label>
                <input
                  type="text"
                  required
                  value={formData.plan || ''}
                  onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. Pro Tier"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Renewal / Expiry Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.renewalDate || ''}
                  onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Recurring Fee
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.amount || 0}
                    onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status || 'ACTIVE'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DUE SOON">DUE SOON</option>
                    <option value="EXPIRED">EXPIRED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {modalMode === 'create' ? 'Create' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MasterProductEditModal
        isOpen={serviceEditOpen}
        onClose={() => setServiceEditOpen(false)}
        productType="subscription"
        productData={editingSub}
        onSave={() => { setServiceEditOpen(false); onRefresh(); }}
      />
    </div>
  );
};
