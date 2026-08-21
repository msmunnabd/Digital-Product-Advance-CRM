import React, { useState, useEffect } from 'react';
import { FileText, Eye, X, Link2, CheckCircle2, Clock, Plus, Trash2, Copy, ExternalLink, MessageSquare } from 'lucide-react';
import { InvoiceItem, Customer, CurrencySymbol } from '../types';
import { fetchWithAuth } from '../utils/api';
import { SendWhatsAppModal } from './SendWhatsAppModal';

interface InvoicesViewProps {
  customers: Customer[];
  currency: CurrencySymbol;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  customers,
  currency,
}) => {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PAID' | 'UNPAID' | 'PARTIAL'>('ALL');
  const [detailModal, setDetailModal] = useState<{isOpen: boolean, data: InvoiceItem | null}>({isOpen: false, data: null});
  const [whatsAppInvoice, setWhatsAppInvoice] = useState<{ customer: any; product: any } | null>(null);

  const handleWhatsAppInvoice = (inv: InvoiceItem) => {
    const cust = customers.find(c => c.id === inv.customerId) || {
      id: inv.customerId,
      name: inv.customerName || 'Customer',
      phones: [],
      emails: [],
    };

    const total = inv.total || inv.subtotal || 0;
    const isPaid = inv.status === 'PAID';
    const isPartial = inv.status === 'PARTIAL';
    const paidAmount = isPaid ? total : (isPartial ? Math.round(total * 0.5) : 0);
    const dueAmount = isPaid ? 0 : (total - paidAmount);
    const firstItem = inv.items?.[0] || { name: 'Digital Subscription / Software', price: total };

    setWhatsAppInvoice({
      customer: cust,
      product: {
        id: inv.invoiceNumber || inv.id,
        name: firstItem.name,
        amount: total,
        paidAmount: paidAmount,
        dueAmount: dueAmount,
        share_token: inv.shareToken,
        purchaseDate: inv.createdAt ? new Date(inv.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        expireDate: inv.dueDate ? new Date(inv.dueDate).toISOString().split('T')[0] : 'N/A',
        status: inv.status,
      }
    });
  };

  // Create form state
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formItems, setFormItems] = useState<{ name: string; qty: number; price: number; details?: string; description?: string; warranty?: string; type?: string; duration?: string; icon?: string; }[]>([{ name: '', qty: 1, price: 0, details: '', description: '', warranty: '', type: 'Subscription', duration: '1 Year', icon: 'Adobe' }]);
  const [formDetails, setFormDetails] = useState({ transactionId: '', deliveryMethod: 'Email (Digital Delivery)', licenseType: 'Official / Shared', support: '24/7 Customer Support' });
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<'PAID' | 'UNPAID' | 'PARTIAL'>('UNPAID');
  const [formDiscount, setFormDiscount] = useState<number>(0);
  const [formAmountPaid, setFormAmountPaid] = useState<number>(0);
  const [formDueDate, setFormDueDate] = useState('');

  const fetchInvoices = async () => {
    try {
      const res = await fetchWithAuth('/api/invoices');
      const data = await res.json();
      setInvoices(data);
    } catch (err) {
      console.error('Failed to fetch invoices', err);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchWithAuth('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setCatalogProducts(data);
      })
      .catch(console.error);
  }, []);

  const handleToggleStatus = async (inv: InvoiceItem) => {
    const newStatus = inv.status === 'PAID' ? 'UNPAID' : inv.status === 'UNPAID' ? 'PARTIAL' : 'PAID';
    try {
      await fetchWithAuth(`/api/invoices/${inv.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, notes: inv.notes || '' })
      });
      await fetchInvoices();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await fetchWithAuth(`/api/invoices/${id}`, { method: 'DELETE' });
      await fetchInvoices();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLink = (shareToken: string, id: string) => {
    const link = `/api/invoices/share/${shareToken}`;
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenLink = (shareToken: string) => {
    window.open(`/api/invoices/share/${shareToken}`, '_blank');
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = formItems.filter(i => i.name.trim() !== '' && i.price > 0);
    if (!formCustomerId || validItems.length === 0) return;

    const subtotal = validItems.reduce((sum, i) => sum + (i.qty * i.price), 0);
    const total = subtotal - formDiscount + 0; // tax is 0

    const newInv = {
      id: `inv-${Date.now()}`,
      customerId: formCustomerId,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, '0')}`,
      items: validItems,
      subtotal,
      discount: formDiscount,
      amountPaid: formAmountPaid,
      dueDate: formDueDate,
      tax: 0,
      total,
      status: formStatus,
      notes: formNotes,
      details: formDetails
    };

    try {
      await fetchWithAuth('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newInv)
      });
      await fetchInvoices();
      setShowCreateForm(false);
      setFormCustomerId('');
      setFormItems([{ name: '', qty: 1, price: 0, details: '', description: '', warranty: '', type: 'Subscription', duration: '1 Year', icon: 'Adobe' }]);
      setFormDetails({ transactionId: '', deliveryMethod: 'Email (Digital Delivery)', licenseType: 'Official / Shared', support: '24/7 Customer Support' });
      setFormNotes('');
      setFormStatus('UNPAID');
      setFormDiscount(0);
      setFormAmountPaid(0);
      setFormDueDate('');
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = filterStatus === 'ALL' ? invoices : invoices.filter(i => i.status === filterStatus);
  const totalPaid = invoices.filter(i => i.status === 'PAID').reduce((s, i) => s + Number(i.total), 0);
  const totalUnpaid = invoices.filter(i => i.status === 'UNPAID').reduce((s, i) => s + Number(i.total), 0);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Invoices</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Generate, share, and manage invoices</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-xs hover:bg-blue-700 active:scale-[0.98] transition-all shadow-xs"
        >
          <Plus className="w-4 h-4" /> Create Invoice
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">Total Invoices</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{invoices.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <p className="text-xs text-emerald-600 font-medium uppercase tracking-wider">Total Paid</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{currency}{totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <p className="text-xs text-red-500 font-medium uppercase tracking-wider">Total Unpaid</p>
          <p className="text-2xl font-bold text-red-500 mt-1">{currency}{totalUnpaid.toLocaleString()}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PAID', 'PARTIAL', 'UNPAID'] as const).map(st => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              filterStatus === st
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800'
            }`}
          >
            {st === 'ALL' ? `All (${invoices.length})` : st === 'PAID' ? `Paid (${invoices.filter(i => i.status === 'PAID').length})` : st === 'PARTIAL' ? `Partial (${invoices.filter(i => i.status === 'PARTIAL').length})` : `Unpaid (${invoices.filter(i => i.status === 'UNPAID').length})`}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-[11px] text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-800/80 uppercase font-bold border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Invoice #</th>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer" onClick={() => setDetailModal({isOpen: true, data: inv})}>
                  <td className="px-5 py-4 font-bold text-blue-600 font-mono">{inv.invoiceNumber}</td>
                  <td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">{inv.customerName || 'N/A'}</td>
                  <td className="px-5 py-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                    {currency}{Number(inv.total).toLocaleString()}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleToggleStatus(inv); }}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer transition-all hover:scale-105 ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : inv.status === 'PARTIAL'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
                      }`}
                      title="Click to toggle status"
                    >
                      {inv.status === 'PAID' ? <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> PAID</span> : inv.status === 'PARTIAL' ? <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> PARTIAL</span> : <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> UNPAID</span>}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-gray-400 font-mono text-xs">
                    {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenLink(inv.shareToken); }}
                        className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                        title="Open shareable link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleWhatsAppInvoice(inv); }}
                        className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                        title="Send Invoice via WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCopyLink(inv.shareToken, inv.id); }}
                        className={`p-2 rounded-lg transition-colors ${
                          copiedId === inv.id
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                        title={copiedId === inv.id ? 'Copied!' : 'Copy shareable link'}
                      >
                        {copiedId === inv.id ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(inv.id); }}
                        className="p-2 bg-red-50 dark:bg-red-950/40 text-red-500 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                        title="Delete invoice"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400 dark:text-gray-500">
                    <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-semibold">No invoices found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create New Invoice</h3>
              <button onClick={() => setShowCreateForm(false)} className="p-2 text-gray-400 hover:text-gray-600 bg-gray-100 dark:bg-slate-800 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-5">
              {/* Customer Select */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Customer</label>
                <select
                  value={formCustomerId}
                  onChange={(e) => setFormCustomerId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                >
                  <option value="">Select Customer</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                  ))}
                </select>
              </div>

              {/* Items */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Items</label>
                {formItems.map((item, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-200 dark:border-slate-700 mb-3 space-y-2 relative">
                    {formItems.length > 1 && (
                      <button type="button" onClick={() => setFormItems(formItems.filter((_, i) => i !== idx))} className="absolute -top-2.5 -right-2.5 p-1.5 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/80 rounded-full shadow-sm transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="flex gap-2">
                      <input
                        list="catalog-products-list"
                        value={item.name}
                        onChange={(e) => { 
                          const val = e.target.value;
                          const ni = [...formItems]; 
                          ni[idx].name = val;
                          const matched = catalogProducts.find(p => p.name.toLowerCase() === val.toLowerCase());
                          if (matched && matched.type) {
                            ni[idx].type = matched.type === 'One-Time' || matched.type === 'none' ? 'Software' : 'Subscription';
                          }
                          setFormItems(ni); 
                        }}
                        placeholder="Item name (type or choose from catalog)"
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                      <datalist id="catalog-products-list">
                        {catalogProducts.map(p => (
                          <option key={p.id} value={p.name}>{p.type}</option>
                        ))}
                      </datalist>
                      <input
                        value={item.details || ''}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].details = e.target.value; setFormItems(ni); }}
                        placeholder="Details / Email"
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={item.description || ''}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].description = e.target.value; setFormItems(ni); }}
                        placeholder="Description (optional)"
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        value={item.warranty || ''}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].warranty = e.target.value; setFormItems(ni); }}
                        placeholder="Warranty (e.g. 1 Year)"
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={item.type || 'Subscription'}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].type = e.target.value; setFormItems(ni); }}
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Subscription">Subscription</option>
                        <option value="Software">Software</option>
                      </select>
                      <select
                        value={item.duration || '1 Year'}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].duration = e.target.value; setFormItems(ni); }}
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1 Year">1 Year</option>
                        <option value="1 Month">1 Month</option>
                        <option value="Lifetime">Lifetime</option>
                      </select>
                      <select
                        value={item.icon || 'Adobe'}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].icon = e.target.value; setFormItems(ni); }}
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Adobe">Adobe</option>
                        <option value="Microsoft">Microsoft</option>
                        <option value="Canva">Canva</option>
                        <option value="Windows">Windows</option>
                        <option value="ChatGPT">ChatGPT</option>
                      </select>
                      <input
                        type="number"
                        value={item.qty}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].qty = Number(e.target.value); setFormItems(ni); }}
                        placeholder="Qty"
                        className="w-20 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-center"
                        min={1}
                        required
                      />
                      <input
                        type="number"
                        value={item.price === 0 ? '' : item.price}
                        onChange={(e) => { const ni = [...formItems]; ni[idx].price = Number(e.target.value); setFormItems(ni); }}
                        placeholder="Price (৳)"
                        className="w-28 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-right"
                        min={0}
                        required
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setFormItems([...formItems, { name: '', qty: 1, price: 0, details: '', description: '', warranty: '', type: 'Subscription', duration: '1 Year', icon: 'Adobe' }])}
                  className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1 mt-1"
                >
                  <Plus className="w-3 h-3" /> Add Item
                </button>
              </div>

              {/* Subtotal & Totals Preview */}
              <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{currency}{formItems.reduce((s, i) => s + (i.qty * i.price), 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Discount</span>
                  <span className="font-semibold text-red-500">-{currency}{formDiscount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Amount Paid</span>
                  <span className="font-semibold text-emerald-600">-{currency}{formAmountPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-slate-700">
                  <span className="font-bold text-gray-900 dark:text-white">Grand Total</span>
                  <span className="font-bold text-blue-600">{currency}{(formItems.reduce((s, i) => s + (i.qty * i.price), 0) - formDiscount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-slate-700">
                  <span className="font-bold text-gray-900 dark:text-white">Amount Due</span>
                  <span className="font-bold text-red-600">{currency}{Math.max(0, formItems.reduce((s, i) => s + (i.qty * i.price), 0) - formDiscount - formAmountPaid).toLocaleString()}</span>
                </div>
              </div>

              {/* Discount, Amount Paid, and Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Discount Amount</label>
                  <input
                    type="number"
                    value={formDiscount}
                    onChange={e => setFormDiscount(Number(e.target.value))}
                    min={0}
                    className="w-full px-3 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Amount Paid</label>
                  <input
                    type="number"
                    value={formAmountPaid}
                    onChange={e => setFormAmountPaid(Number(e.target.value))}
                    min={0}
                    className="w-full px-3 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={e => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Status</label>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setFormStatus('UNPAID')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${formStatus === 'UNPAID' ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-600' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-500'}`}>
                    UNPAID
                  </button>
                  <button type="button" onClick={() => setFormStatus('PARTIAL')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${formStatus === 'PARTIAL' ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-600' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-500'}`}>
                    PARTIAL
                  </button>
                  <button type="button" onClick={() => setFormStatus('PAID')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${formStatus === 'PAID' ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-600' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-500'}`}>
                    PAID
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Notes (optional)</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Payment terms, special notes..."
                />
              </div>

              {/* Order Delivery Details */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Order Delivery Details</label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={formDetails.transactionId}
                    onChange={(e) => setFormDetails({...formDetails, transactionId: e.target.value})}
                    placeholder="Transaction ID"
                    className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    value={formDetails.deliveryMethod}
                    onChange={(e) => setFormDetails({...formDetails, deliveryMethod: e.target.value})}
                    placeholder="Delivery Method"
                    className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    value={formDetails.licenseType}
                    onChange={(e) => setFormDetails({...formDetails, licenseType: e.target.value})}
                    placeholder="License Type"
                    className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    value={formDetails.support}
                    onChange={(e) => setFormDetails({...formDetails, support: e.target.value})}
                    placeholder="Support"
                    className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold text-sm hover:bg-blue-700 active:scale-[0.99] transition-all shadow-xs"
              >
                Generate Invoice & Create Link
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {detailModal.isOpen && detailModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDetailModal({ isOpen: false, data: null })}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col border border-gray-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                Invoice Details
              </h3>
              <button
                onClick={() => setDetailModal({ isOpen: false, data: null })}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-xl space-y-2">
                <p className="text-xs text-gray-400 uppercase font-bold">Invoice #{detailModal.data.invoiceNumber}</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">Client: {detailModal.data.customerName || 'N/A'}</p>
                <p className="text-xs text-gray-500 font-mono">Created: {detailModal.data.createdAt ? new Date(detailModal.data.createdAt).toLocaleDateString() : 'N/A'}</p>
                {detailModal.data.dueDate && <p className="text-xs text-gray-500 font-mono">Due Date: {detailModal.data.dueDate}</p>}
                
                <div className="mt-3 flex gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Amount</p>
                    <p className="font-bold font-mono text-gray-900 dark:text-white">{currency}{Number(detailModal.data.total).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    <p className="font-bold text-gray-900 dark:text-white">{detailModal.data.status}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2 max-h-[30vh] overflow-y-auto">
                 <p className="text-xs font-bold uppercase text-gray-400">Items</p>
                 {detailModal.data.items && Array.isArray(detailModal.data.items) && detailModal.data.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg flex justify-between items-center text-sm">
                      <div>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">{it.name}</span>
                        {it.details && <p className="text-xs text-gray-500">{it.details}</p>}
                      </div>
                      <span className="font-mono text-gray-900 dark:text-white font-bold">{currency}{it.price}</span>
                    </div>
                 ))}
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setDetailModal({ isOpen: false, data: null })}
                className="px-4 py-2 bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send WhatsApp Modal */}
      {whatsAppInvoice && (
        <SendWhatsAppModal
          isOpen={!!whatsAppInvoice}
          onClose={() => setWhatsAppInvoice(null)}
          customer={whatsAppInvoice.customer}
          product={whatsAppInvoice.product}
          currency={currency}
        />
      )}
    </div>
  );
};
