import React, { useState } from 'react';
import {
  UserCheck,
  Search,
  Filter,
  Plus,
  Mail,
  Phone,
  MoreHorizontal,
  ChevronRight,
  ExternalLink,
  Eye,
  Trash2,
  Users,
  User,
  Building2,
} from 'lucide-react';
import { Customer, CurrencySymbol, NavSection } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  currency: CurrencySymbol;
  onNavigate: (section: NavSection, customerId?: string) => void;
  onSelectCustomer: (customer: Customer) => void;
  onCreateCustomerClick: () => void;
  onBulkDeleteCustomers?: (ids: string[]) => void;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = "w-3 h-3" }) => (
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

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  currency,
  onNavigate,
  onSelectCustomer,
  onCreateCustomerClick,
  onBulkDeleteCustomers,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Customer' | 'Supplier'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Due'>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allCount = customers.length;
  const customerCount = customers.filter((c) => (c.type || 'Customer') === 'Customer').length;
  const supplierCount = customers.filter((c) => c.type === 'Supplier').length;

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length && filtered.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((c) => c.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${selectedIds.length} customers? All related data will be deleted.`)) {
      onBulkDeleteCustomers?.(selectedIds);
      setSelectedIds([]);
    }
  };

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.emails || []).some(e => e.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (c.phones || []).some(p => p.includes(searchTerm)) ||
      (c.id || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const currentType = c.type || 'Customer';
    const matchesType = typeFilter === 'All' || currentType === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Customer Directory
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Manage client profiles, primary contact channels, and billing status
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-2 bg-red-500 hover:bg-red-600 active:scale-[0.98] text-white rounded-xl px-4 py-2 text-xs font-semibold transition-all shadow-xs"
            >
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}
          <button
            onClick={onCreateCustomerClick}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add New Customer</span>
          </button>
        </div>
      </div>

      {/* Search, Type & Status Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
        {/* Search Box */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Type Filter Buttons (All / Customer / Supplier) */}
        <div className="flex items-center gap-1.5 p-1 bg-gray-100 dark:bg-slate-800/90 rounded-xl border border-gray-200/80 dark:border-slate-700/60 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTypeFilter('All')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              typeFilter === 'All'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>All</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              typeFilter === 'All'
                ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold'
                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
            }`}>
              {allCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTypeFilter('Customer')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              typeFilter === 'Customer'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Customer (কাস্টমার)</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              typeFilter === 'Customer'
                ? 'bg-white/25 text-white font-bold'
                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
            }`}>
              {customerCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTypeFilter('Supplier')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              typeFilter === 'Supplier'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/20'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Supplier (সাপ্লায়ার)</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              typeFilter === 'Supplier'
                ? 'bg-white/25 text-white font-bold'
                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
            }`}>
              {supplierCount}
            </span>
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-400 uppercase mr-1 hidden sm:inline">
            Status:
          </span>
          {(['All', 'Active', 'Due'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-[11px] text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-800/80 uppercase font-bold border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === filtered.length && filtered.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-5 py-3.5">Customer Profile</th>
                <th className="px-5 py-3.5">Primary Contacts</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5 text-center">Orders</th>
                <th className="px-5 py-3.5 text-right">Total Spent</th>
                <th className="px-5 py-3.5 text-right">Due Amount</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-center">Action</th>
                <th className="px-5 py-3.5 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-medium text-gray-700 dark:text-gray-200">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-5 py-8 text-center text-gray-400"
                  >
                    No customers found matching your search.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => {
                  const primaryPhone = cust.phones?.[0];
                  const primaryEmail = cust.emails?.[0];

                  return (
                  <tr
                    key={cust.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <td className="px-5 py-4 w-10" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(cust.id)}
                        onChange={() => toggleSelect(cust.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-5 py-4" onClick={(e) => {
                          e.stopPropagation();
                          onSelectCustomer(cust);
                          onNavigate('customer-profile', cust.id);
                        }}>
                      <div className="flex items-center gap-3 cursor-pointer">
                        {cust.avatarUrl ? (
                          <img
                            src={cust.avatarUrl}
                            alt={cust.name}
                            className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                            {cust.initials}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors text-xs">
                            {cust.name}
                          </p>
                          <p className="text-[11px] text-gray-400 font-mono">
                            ID: {cust.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        {primaryPhone ? (
                          <div className="flex items-center gap-1.5 text-gray-900 dark:text-white font-mono text-[11px]">
                            <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{primaryPhone}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(formatWhatsAppLink(primaryPhone, `Hello ${cust.name}, this is MS Digital Store.`), '_blank');
                              }}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded transition-colors"
                              title="Chat on WhatsApp"
                            >
                              <WhatsAppIcon className="w-3 h-3 text-emerald-500" />
                            </button>
                            {cust.phones && cust.phones.length > 1 && (
                              <span className="text-[9px] px-1 py-0.2 bg-gray-100 dark:bg-slate-800 rounded text-gray-400 font-sans">
                                +{cust.phones.length - 1} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-400">No Phone</span>
                        )}

                        {primaryEmail ? (
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                            <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                            <span className="truncate max-w-[180px]">{primaryEmail}</span>
                            {cust.emails && cust.emails.length > 1 && (
                              <span className="text-[9px] px-1 py-0.2 bg-gray-100 dark:bg-slate-800 rounded text-gray-400 font-sans">
                                +{cust.emails.length - 1}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-400">No Email</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {cust.type === 'Supplier' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/60">
                          <Building2 className="w-3 h-3" />
                          Supplier
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60">
                          <User className="w-3 h-3" />
                          Customer
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center font-bold">
                      {cust.totalOrders}
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {currency}
                      {Number(cust.totalSpent).toLocaleString()}
                    </td>
                    <td
                      className={`px-5 py-4 text-right font-mono font-bold ${
                        cust.dueAmount > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-gray-400'
                      }`}
                    >
                      {currency}
                      {Number(cust.dueAmount).toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          cust.status === 'Active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {cust.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCustomer(cust);
                          onNavigate('customer-profile', cust.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold text-[11px] rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors shadow-sm"
                        title="View Full Profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm('Are you sure you want to delete this customer? All related data will be deleted.')) {
                            onBulkDeleteCustomers?.([cust.id]);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 font-semibold text-[11px] rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors shadow-sm"
                        title="Delete Customer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
