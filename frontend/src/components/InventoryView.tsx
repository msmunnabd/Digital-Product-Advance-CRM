import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Server, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Mail, 
  UserPlus, 
  X, 
  Check, 
  AlertCircle,
  Edit2,
  Trash2,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
  Clock,
  Layers,
  ArrowUpDown,
  FileText,
  Users,
  ExternalLink
} from 'lucide-react';
import { ServiceAccount, Customer } from '../types';
import { fetchWithAuth } from '../utils/api';

interface InventoryViewProps {
  accounts: ServiceAccount[];
  customers: Customer[];
  onAddAccount: (acc: ServiceAccount) => void;
  onUpdateAccount: (acc: ServiceAccount) => void;
  onRefresh: () => void;
  onNavigate?: (section: any, id?: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  accounts,
  customers,
  onAddAccount,
  onUpdateAccount,
  onRefresh,
  onNavigate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ServiceAccount | null>(null);
  const [assignModalData, setAssignModalData] = useState<{ account: ServiceAccount; slotIndex: number } | null>(null);
  const [assignSearchQuery, setAssignSearchQuery] = useState('');
  const [openDropdownAccountId, setOpenDropdownAccountId] = useState<string | null>(null);

  // Filter States
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterSlotStatus, setFilterSlotStatus] = useState<'all' | 'available' | 'full' | 'empty'>('all');
  const [filterExpiryStatus, setFilterExpiryStatus] = useState<'all' | 'valid' | 'expiring_soon' | 'expired'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'expiry_asc' | 'expiry_desc' | 'available_desc' | 'email_asc'>('default');

  const filterRef = useRef<HTMLDivElement>(null);

  // Close filter and assigned users dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
      const target = e.target as HTMLElement;
      if (!target.closest('.assigned-users-dropdown-container')) {
        setOpenDropdownAccountId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // New Account State
  const [newEmail, setNewEmail] = useState('');
  const [newPlatform, setNewPlatform] = useState('');
  const [newTotalSlots, setNewTotalSlots] = useState(5);
  const [newSubStart, setNewSubStart] = useState('');
  const [newSubEnd, setNewSubEnd] = useState('');
  const [newCost, setNewCost] = useState(0);
  const [newNotes, setNewNotes] = useState('');

  const [products, setProducts] = useState<any[]>([]);
  const [isAddPlatformDropdownOpen, setIsAddPlatformDropdownOpen] = useState(false);
  const [isEditPlatformDropdownOpen, setIsEditPlatformDropdownOpen] = useState(false);
  
  const [liveDate, setLiveDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setLiveDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchWithAuth('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setProducts(data);
      })
      .catch(err => console.error(err));
  }, []);

  // Dynamic unique platforms list
  const uniquePlatforms = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach(a => {
      if (a.platform) set.add(a.platform.trim());
    });
    return Array.from(set).sort();
  }, [accounts]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterPlatform !== 'all') count++;
    if (filterSlotStatus !== 'all') count++;
    if (filterExpiryStatus !== 'all') count++;
    if (sortBy !== 'default') count++;
    return count;
  }, [filterPlatform, filterSlotStatus, filterExpiryStatus, sortBy]);

  const handleResetFilters = () => {
    setFilterPlatform('all');
    setFilterSlotStatus('all');
    setFilterExpiryStatus('all');
    setSortBy('default');
    setSearchTerm('');
  };

  // Helper to calculate days remaining
  const getDiffDays = (account: ServiceAccount) => {
    const targetDateStr = account.subscriptionEndDate || account.renewalDate;
    if (!targetDateStr) return null;
    const endDate = new Date(targetDateStr);
    if (isNaN(endDate.getTime())) return null;
    endDate.setHours(0, 0, 0, 0);
    const now = new Date(liveDate);
    now.setHours(0, 0, 0, 0);
    return Math.round((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Filter and Sort Accounts
  const filteredAccounts = useMemo(() => {
    let list = accounts.filter((acc) => {
      // Search term filter
      const matchesSearch = 
        !searchTerm ||
        acc.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.platform.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (acc.notes && acc.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        acc.assignedCustomers.some(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      // Platform filter
      if (filterPlatform !== 'all' && acc.platform.trim().toLowerCase() !== filterPlatform.trim().toLowerCase()) {
        return false;
      }

      // Slot Status filter
      const available = acc.totalSlots - acc.usedSlots;
      if (filterSlotStatus === 'available' && available <= 0) return false;
      if (filterSlotStatus === 'full' && available > 0) return false;
      if (filterSlotStatus === 'empty' && acc.usedSlots > 0) return false;

      // Expiry Status filter
      const diff = getDiffDays(acc);
      if (filterExpiryStatus === 'valid' && (diff === null || diff <= 7)) return false;
      if (filterExpiryStatus === 'expiring_soon' && (diff === null || diff < 0 || diff > 7)) return false;
      if (filterExpiryStatus === 'expired' && (diff === null || diff >= 0)) return false;

      return true;
    });

    // Sorting
    if (sortBy === 'expiry_asc') {
      list.sort((a, b) => {
        const da = getDiffDays(a) ?? 99999;
        const db = getDiffDays(b) ?? 99999;
        return da - db;
      });
    } else if (sortBy === 'expiry_desc') {
      list.sort((a, b) => {
        const da = getDiffDays(a) ?? -99999;
        const db = getDiffDays(b) ?? -99999;
        return db - da;
      });
    } else if (sortBy === 'available_desc') {
      list.sort((a, b) => (b.totalSlots - b.usedSlots) - (a.totalSlots - a.usedSlots));
    } else if (sortBy === 'email_asc') {
      list.sort((a, b) => a.email.localeCompare(b.email));
    }

    return list;
  }, [accounts, searchTerm, filterPlatform, filterSlotStatus, filterExpiryStatus, sortBy, liveDate]);

  const totalSlots = accounts.reduce((acc, curr) => acc + curr.totalSlots, 0);
  const usedSlots = accounts.reduce((acc, curr) => acc + curr.usedSlots, 0);
  const availableSlots = totalSlots - usedSlots;

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const newAcc: ServiceAccount = {
      id: `acc-${Date.now()}`,
      email: newEmail,
      platform: newPlatform,
      totalSlots: newTotalSlots,
      usedSlots: 0,
      assignedCustomers: [],
      renewalDate: newSubEnd || '',
      subscriptionStartDate: newSubStart || undefined,
      subscriptionEndDate: newSubEnd || undefined,
      status: 'Active',
      cost: newCost,
      notes: newNotes,
    };
    try {
      await fetchWithAuth('/api/service-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAcc),
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
    setShowAddModal(false);
    // Reset
    setNewEmail('');
    setNewPlatform('');
    setNewTotalSlots(5);
    setNewSubStart('');
    setNewSubEnd('');
    setNewCost(0);
    setNewNotes('');
  };

  const handleAssignCustomer = async (customerId: string) => {
    if (!assignModalData) return;
    const { account } = assignModalData;
    
    // Find customer
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    try {
      await fetchWithAuth(`/api/service-accounts/${account.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer.id, customerName: customer.name })
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
    
    setAssignModalData(null);
  };

  const handleRemoveCustomer = async (account: ServiceAccount, customerIndex: number) => {
    const customerName = account.assignedCustomers[customerIndex].name;
    const customer = customers.find(c => c.name === customerName);
    const customerId = customer ? customer.id : customerName;
    
    try {
      await fetchWithAuth(`/api/service-accounts/${account.id}/unassign/${customerId}`, {
        method: 'DELETE'
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this account?')) return;
    try {
      await fetchWithAuth(`/api/service-accounts/${id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    try {
      await fetchWithAuth(`/api/service-accounts/${editingAccount.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingAccount),
      });
      setShowEditModal(false);
      setEditingAccount(null);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 w-full animate-in fade-in duration-200">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Server className="w-6 h-6 text-blue-600" />
            <span>Inventory & Slots</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Manage your Gmail accounts, active subscriptions, platform allocations, and slot limits
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Gmail Account
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Accounts</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{accounts.length}</h3>
          </div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Available Slots</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{availableSlots}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Slots</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalSlots}</h3>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by account email, platform, note, or assigned customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none text-gray-900 dark:text-white shadow-xs"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Popover Button */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all shadow-xs ${
                activeFiltersCount > 0
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400'
                  : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filter</span>
              {activeFiltersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-blue-600 text-white">
                  {activeFiltersCount}
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Filter Dropdown Popover */}
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl p-5 z-40 animate-in fade-in zoom-in-95 duration-150 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-blue-600" />
                    <h4 className="font-bold text-gray-900 dark:text-white text-sm">Filter & Sort Inventory</h4>
                  </div>
                  {activeFiltersCount > 0 && (
                    <button
                      onClick={handleResetFilters}
                      className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-semibold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  )}
                </div>

                {/* 1. Platform Filter */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Platform / Product
                  </label>
                  <select
                    value={filterPlatform}
                    onChange={(e) => setFilterPlatform(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="all">All Platforms ({uniquePlatforms.length})</option>
                    {uniquePlatforms.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Slot Capacity Filter */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Slot Availability
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'all', label: 'All Accounts' },
                      { id: 'available', label: '🟢 Available Slots' },
                      { id: 'full', label: '🔴 Full (0 Slots)' },
                      { id: 'empty', label: '⚪ Empty (0 Used)' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterSlotStatus(opt.id as any)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-left transition-all border ${
                          filterSlotStatus === opt.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Expiry / Validity Filter */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Expiration Status
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'valid', label: '🟢 Active' },
                      { id: 'expiring_soon', label: '⚠️ ≤ 7 Days' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterExpiryStatus(opt.id as any)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-center transition-all border ${
                          filterExpiryStatus === opt.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Sort Options */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Sort Accounts
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="default">Default Ordering</option>
                    <option value="expiry_asc">⏳ Expiry Date (Soonest First)</option>
                    <option value="expiry_desc">⏳ Expiry Date (Latest First)</option>
                    <option value="available_desc">🟢 Most Available Slots</option>
                    <option value="email_asc">📧 Email (A to Z)</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-end">
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Active Filter Badges */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-bold text-gray-400">Active Filters:</span>
            
            {filterPlatform !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                <span>Platform: <strong>{filterPlatform}</strong></span>
                <button onClick={() => setFilterPlatform('all')} className="hover:text-blue-800">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filterSlotStatus !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <span>Slots: <strong>{filterSlotStatus === 'available' ? 'Available Only' : filterSlotStatus === 'full' ? 'Full (0 Slots)' : 'Empty'}</strong></span>
                <button onClick={() => setFilterSlotStatus('all')} className="hover:text-emerald-800">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filterExpiryStatus !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                <span>Validity: <strong>{filterExpiryStatus === 'valid' ? 'Active' : filterExpiryStatus === 'expiring_soon' ? 'Expiring Soon' : 'Expired'}</strong></span>
                <button onClick={() => setFilterExpiryStatus('all')} className="hover:text-rose-800">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {sortBy !== 'default' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                <span>Sort: <strong>{sortBy.replace('_', ' ')}</strong></span>
                <button onClick={() => setSortBy('default')} className="hover:text-indigo-800">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline ml-2"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Account Table */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-visible">
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50/50 dark:bg-slate-800/50 text-gray-500 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Account</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Note</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Platform</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Purchase Price</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Expired Date</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Remaining</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Slots Usage</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider min-w-[200px]">Assigned Users</th>
                <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
              {filteredAccounts.map((account) => {
                const usagePercent = (account.usedSlots / account.totalSlots) * 100;
                let progressColor = 'bg-blue-600';
                if (usagePercent === 100) progressColor = 'bg-rose-500';
                else if (usagePercent > 70) progressColor = 'bg-amber-500';
                let remainingText = 'N/A';
                const targetDateStr = account.subscriptionEndDate || account.renewalDate;
                
                if (targetDateStr) {
                  const endDate = new Date(targetDateStr);
                  endDate.setHours(0, 0, 0, 0);
                  const now = new Date(liveDate);
                  now.setHours(0, 0, 0, 0);

                  const diffTime = endDate.getTime() - now.getTime();
                  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

                  if (diffDays > 0) {
                    const months = Math.floor(diffDays / 30);
                    const days = diffDays % 30;
                    const parts = [];
                    if (months > 0) parts.push(`${months} Month`);
                    if (days > 0) parts.push(`${days} Day`);
                    remainingText = parts.length > 0 ? parts.join(', ') : '0 Day';
                  } else if (diffDays === 0) {
                    remainingText = '0 Day';
                  } else {
                    remainingText = 'Expired';
                  }
                }

                return (
                  <tr key={account.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-lg overflow-hidden relative group">
                          <img 
                            src={`https://unavatar.io/${account.email}?fallback=https://api.dicebear.com/7.x/initials/svg?seed=${account.email}`} 
                            alt={account.email}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white">{account.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {account.notes ? (
                        <div 
                          onClick={() => { setEditingAccount(account); setShowEditModal(true); }}
                          className="group/note cursor-pointer max-w-[200px]"
                          title={account.notes}
                        >
                          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 text-amber-700 dark:text-amber-300 group-hover/note:border-amber-500/50 transition-all shadow-xs">
                            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="text-xs font-medium truncate max-w-[140px]">
                              {account.notes}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditingAccount(account); setShowEditModal(true); }}
                          className="text-[11px] text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 flex items-center gap-1 font-medium transition-colors hover:underline px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        >
                          <Plus className="w-3 h-3" /> Add note
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {account.platform}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      ৳ {account.cost || 0}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {targetDateStr ? new Date(targetDateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <div className={`font-bold px-3 py-1.5 rounded-lg inline-block text-xs border ${
                        remainingText === 'Expired'
                          ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-800'
                      }`}>
                        {remainingText}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-32">
                        <div className="flex justify-between items-center mb-1.5 text-xs">
                          <span className="font-medium text-gray-500">Usage</span>
                          <span className="font-bold text-gray-900 dark:text-white">{account.usedSlots} / {account.totalSlots}</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className={`h-full ${progressColor} transition-all duration-500`} style={{ width: `${usagePercent}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="relative inline-block assigned-users-dropdown-container">
                        {account.assignedCustomers.length === 0 ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAssignModalData({ account, slotIndex: 0 })}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 border border-gray-200 dark:border-slate-700 transition-all active:scale-95"
                            >
                              <UserPlus className="w-3.5 h-3.5 text-blue-500" />
                              <span>Assign User</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {/* Dropdown Trigger */}
                            <button
                              type="button"
                              onClick={() => setOpenDropdownAccountId(openDropdownAccountId === account.id ? null : account.id)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-xs ${
                                openDropdownAccountId === account.id
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                                  : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-gray-200 hover:border-blue-300 dark:hover:border-blue-700'
                              }`}
                            >
                              {/* Avatar stack */}
                              <div className="flex -space-x-1.5 overflow-hidden items-center">
                                {account.assignedCustomers.slice(0, 3).map((u, i) => (
                                  <div
                                    key={i}
                                    className={`w-5 h-5 rounded-full border border-white dark:border-slate-800 flex items-center justify-center font-bold text-[9px] ${
                                      openDropdownAccountId === account.id
                                        ? 'bg-white text-blue-600'
                                        : 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                                    }`}
                                  >
                                    {u.name.charAt(0).toUpperCase()}
                                  </div>
                                ))}
                              </div>

                              <span>{account.assignedCustomers.length} {account.assignedCustomers.length === 1 ? 'User' : 'Users'}</span>
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDropdownAccountId === account.id ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Quick Assign (+) button if slots available */}
                            {account.usedSlots < account.totalSlots && (
                              <button
                                type="button"
                                onClick={() => setAssignModalData({ account, slotIndex: account.assignedCustomers.length })}
                                className="p-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-dashed border-gray-300 dark:border-slate-700 text-gray-500 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all"
                                title="Assign additional slot"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}

                        {/* Dropdown Menu */}
                        {openDropdownAccountId === account.id && (
                          <div className="absolute left-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                            <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100 dark:border-slate-800">
                              <div className="flex items-center gap-1.5">
                                <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span className="text-xs font-bold text-gray-900 dark:text-white">Assigned Users</span>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                                {account.usedSlots} / {account.totalSlots} Slots
                              </span>
                            </div>

                            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
                              {account.assignedCustomers.map((assignedUser, idx) => {
                                const customerObj = customers.find(c => c.id === assignedUser.id || c.name === assignedUser.name);
                                const customerPhone = customerObj?.phones?.[0];

                                return (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-slate-800/60 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors group"
                                  >
                                    <div 
                                      className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1"
                                      onClick={() => {
                                        if (customerObj) onNavigate?.('customer-profile', customerObj.id);
                                      }}
                                    >
                                      <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
                                        {assignedUser.name.charAt(0).toUpperCase()}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-gray-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                                          {assignedUser.name}
                                        </p>
                                        {customerPhone && (
                                          <p className="text-[10px] text-gray-400 truncate">{customerPhone}</p>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0 ml-2">
                                      {customerObj && (
                                        <button
                                          type="button"
                                          onClick={() => onNavigate?.('customer-profile', customerObj.id)}
                                          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded-lg transition-colors"
                                          title="View Customer Profile"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveCustomer(account, idx)}
                                        className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/40 rounded-lg transition-colors"
                                        title="Remove user from slot"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Add User Action in Dropdown */}
                            {account.usedSlots < account.totalSlots && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenDropdownAccountId(null);
                                  setAssignModalData({ account, slotIndex: account.assignedCustomers.length });
                                }}
                                className="w-full mt-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white text-xs font-bold transition-all border border-blue-200 dark:border-blue-800"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Assign Another User</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setEditingAccount(account); setShowEditModal(true); }}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAccount(account.id)}
                          className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              
              {filteredAccounts.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-gray-500 dark:text-gray-400">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-400 mb-3">
                        <Filter className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-gray-800 dark:text-gray-200 text-sm">No accounts found</p>
                      <p className="text-xs text-gray-400 mt-1 max-w-sm">
                        No service accounts match your active search and filter criteria.
                      </p>
                      {activeFiltersCount > 0 && (
                        <button
                          onClick={handleResetFilters}
                          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs"
                        >
                          Reset All Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Add New Account</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddAccount} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Gmail Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g., mail@gmail.com"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Note / Remarks (Optional)</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g., Master pass, renewal note, profile info..."
                />
              </div>
              <div className="relative">
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Platform / Subscription</label>
                <input
                  type="text"
                  required
                  value={newPlatform}
                  onChange={(e) => {
                    setNewPlatform(e.target.value);
                    setIsAddPlatformDropdownOpen(true);
                  }}
                  onFocus={() => setIsAddPlatformDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsAddPlatformDropdownOpen(false), 200)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g., Canva Pro, Google AI Pro"
                />
                {isAddPlatformDropdownOpen && products.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {products
                      .filter(p => p.name.toLowerCase().includes(newPlatform.toLowerCase()))
                      .map((product) => (
                        <div
                          key={product.id}
                          className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-slate-700 cursor-pointer text-gray-800 dark:text-gray-200"
                          onMouseDown={() => {
                            setNewPlatform(product.name);
                            setIsAddPlatformDropdownOpen(false);
                          }}
                        >
                          {product.name}
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Total Slots</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={newTotalSlots}
                  onChange={(e) => setNewTotalSlots(parseInt(e.target.value))}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Purchase Price</label>
                <input
                  type="number"
                  min="0"
                  value={newCost}
                  onChange={(e) => setNewCost(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g. 100"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Expired / Renewal Date</label>
                <input
                  type="date"
                  value={newSubEnd}
                  onChange={(e) => setNewSubEnd(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {showEditModal && editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Edit Account</h3>
              <button onClick={() => { setShowEditModal(false); setEditingAccount(null); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Gmail Address</label>
                <input
                  type="email"
                  required
                  value={editingAccount.email}
                  onChange={(e) => setEditingAccount({ ...editingAccount, email: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Note / Remarks</label>
                <input
                  type="text"
                  value={editingAccount.notes || ''}
                  onChange={(e) => setEditingAccount({ ...editingAccount, notes: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g., Master pass, renewal note, profile info..."
                />
              </div>
              <div className="relative">
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Platform / Subscription</label>
                <input
                  type="text"
                  required
                  value={editingAccount.platform}
                  onChange={(e) => {
                    setEditingAccount({ ...editingAccount, platform: e.target.value });
                    setIsEditPlatformDropdownOpen(true);
                  }}
                  onFocus={() => setIsEditPlatformDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsEditPlatformDropdownOpen(false), 200)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
                {isEditPlatformDropdownOpen && products.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {products
                      .filter(p => p.name.toLowerCase().includes(editingAccount.platform.toLowerCase()))
                      .map((product) => (
                        <div
                          key={product.id}
                          className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-slate-700 cursor-pointer text-gray-800 dark:text-gray-200"
                          onMouseDown={() => {
                            setEditingAccount({ ...editingAccount, platform: product.name });
                            setIsEditPlatformDropdownOpen(false);
                          }}
                        >
                          {product.name}
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Total Slots</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={editingAccount.totalSlots}
                  onChange={(e) => setEditingAccount({ ...editingAccount, totalSlots: parseInt(e.target.value) || 1 })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Purchase Price</label>
                <input
                  type="number"
                  min="0"
                  value={editingAccount.cost || 0}
                  onChange={(e) => setEditingAccount({ ...editingAccount, cost: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                  placeholder="e.g. 100"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Expired / Renewal Date</label>
                <input
                  type="date"
                  value={editingAccount.subscriptionEndDate || editingAccount.renewalDate || ''}
                  onChange={(e) => setEditingAccount({ ...editingAccount, subscriptionEndDate: e.target.value, renewalDate: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditingAccount(null); }}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign User Modal */}
      {assignModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Assign Slot</h3>
              <button onClick={() => setAssignModalData(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Assign a customer to <strong>{assignModalData.account.email}</strong> ({assignModalData.account.platform})
            </p>

            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search customer by name or phone..."
                  value={assignSearchQuery}
                  onChange={(e) => setAssignSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                {customers
                  .filter(c => 
                    c.name.toLowerCase().includes(assignSearchQuery.toLowerCase()) || 
                    c.phones.some(p => p.includes(assignSearchQuery))
                  )
                  .map(c => {
                    const isAlreadyAssigned = assignModalData.account.assignedCustomers.some(u => u.name === c.name);
                    return (
                      <button
                        key={c.id}
                        disabled={isAlreadyAssigned}
                        onClick={() => handleAssignCustomer(c.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                          isAlreadyAssigned
                            ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-slate-800/40'
                            : 'hover:bg-blue-50 dark:hover:bg-blue-900/30 text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                            {c.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">{c.name}</p>
                            <p className="text-[10px] text-gray-400">{c.phones[0] || 'No phone'}</p>
                          </div>
                        </div>
                        {isAlreadyAssigned ? (
                          <span className="text-[10px] text-gray-400 font-medium">Assigned</span>
                        ) : (
                          <Plus className="w-4 h-4 text-blue-600" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
