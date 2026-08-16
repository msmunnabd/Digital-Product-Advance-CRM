import React, { useState, useMemo, useEffect } from 'react';
import { fetchWithAuth } from '../utils/api';
import {
  Wallet,
  Users,
  PackageOpen,
  TrendingUp,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
  MoreHorizontal,
  ChevronRight,
  X,
  Bell,
  CreditCard,
  AlertTriangle,
  Layers,
  Eye,
  Repeat,
  CheckCircle2,
  ShoppingBag,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  Plus,
  RefreshCw,
  Mail,
  Phone
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Customer,
  OrderItem,
  PaymentItem,
  SubscriptionItem,
  ServiceAccount,
  FilterState,
  CurrencySymbol,
  NavSection,
} from '../types';

interface DashboardViewProps {
  customers: Customer[];
  orders: OrderItem[];
  payments: PaymentItem[];
  subscriptions?: SubscriptionItem[];
  serviceAccounts?: ServiceAccount[];
  currency: CurrencySymbol;
  onNavigate: (section: NavSection, customerId?: string) => void;
  onSelectCustomer: (customer: Customer) => void;
}

const CATEGORY_CHART_DATA = [
  { name: 'Software', value: 40, color: '#0052ff' },
  { name: 'Subscription', value: 25, color: '#818cf8' },
  { name: 'Graphics', value: 15, color: '#34d399' },
  { name: 'Accounts', value: 10, color: '#fb923c' },
  { name: 'Others', value: 10, color: '#22d3ee' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  customers,
  orders,
  payments,
  subscriptions = [],
  serviceAccounts = [],
  currency,
  onNavigate,
  onSelectCustomer,
}) => {
  const [timeRange, setTimeRange] = useState('This Month');
  const [filters, setFilters] = useState<FilterState>({
    dateRange: 'May 1, 2025 - May 31, 2025',
    customer: 'All Customers',
    paymentStatus: 'All Status',
    saleType: 'All',
  });

  const [appliedFilters, setAppliedFilters] = useState<FilterState>(filters);
  const [stats, setStats] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);

  // Interactive Detail Modal state
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    title: string;
    type: 'sales' | 'customers' | 'subscriptions' | 'due' | 'renewals' | 'stock' | 'activity' | null;
    data?: any;
  }>({
    isOpen: false,
    title: '',
    type: null,
  });

  const dueCustomers = useMemo(() => {
    return customers.filter((c) => c.dueAmount > 0);
  }, [customers]);

  const upcomingRenewals = useMemo(() => {
    return subscriptions.slice(0, 5);
  }, [subscriptions]);

  useEffect(() => {
    fetchWithAuth('/api/dashboard/stats')
      .then((res) => res.json())
      .then((data) => {
        setStats({
          totalRevenue: data.totalRevenue,
          totalCustomers: data.totalCustomers,
          totalDue: data.totalDue,
          activeSubscriptions: data.activeSubscriptions,
          totalExpenses: data.totalExpenses,
        });
        if (data.monthlyChartData) {
          const formattedChart = data.monthlyChartData.map((item: any) => ({
            name: item.month,
            sales: item.revenue,
          }));
          setChartData(formattedChart);
        }
      })
      .catch((err) => console.error('Error fetching dashboard stats:', err));
  }, []);

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters });
  };

  const handleClearFilters = () => {
    const defaultFilters: FilterState = {
      dateRange: 'May 1, 2025 - May 31, 2025',
      customer: 'All Customers',
      paymentStatus: 'All Status',
      saleType: 'All',
    };
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
  };

  const showSalesChart = localStorage.getItem('showSalesChart') !== 'false';
  const showStockHealth = localStorage.getItem('showStockHealth') !== 'false';
  const showRenewals = localStorage.getItem('showRenewals') !== 'false';

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Metrics Row (Interactive Clickable Stat Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Total Sales */}
        <div
          onClick={() =>
            setDetailModal({
              isOpen: true,
              title: 'Total Sales & Revenue Breakdown',
              type: 'sales',
            })
          }
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-blue-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400 flex-shrink-0 group-hover:scale-105 transition-transform">
            <Wallet className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Sales
              </p>
              <Eye className="w-3.5 h-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {currency}{stats?.totalRevenue?.toLocaleString() ?? '0'}
              </h3>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> 18.6%
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Click to view sales details →</p>
          </div>
        </div>

        {/* Card 1.5: Total Expenses */}
        <div
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-blue-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-950/50 flex items-center justify-center text-orange-600 dark:text-orange-400 flex-shrink-0 group-hover:scale-105 transition-transform">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Expenses
              </p>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {currency}{stats?.totalExpenses?.toLocaleString() ?? '0'}
              </h3>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Purchased Accounts</p>
          </div>
        </div>

        {/* Card 1.6: Net Profit */}
        <div
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-emerald-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0 group-hover:scale-105 transition-transform">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Net Profit
              </p>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                {currency}{((stats?.totalRevenue ?? 0) - (stats?.totalExpenses ?? 0)).toLocaleString()}
              </h3>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Revenue - Expenses</p>
          </div>
        </div>

        {/* Card 2: Total Customers */}
        <div
          onClick={() => onNavigate('customers')}
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-blue-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-500 flex-shrink-0 group-hover:scale-105 transition-transform">
            <Users className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Customers
              </p>
              <ChevronRight className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {stats?.totalCustomers?.toLocaleString() ?? '0'}
              </h3>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> 12.5%
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Click to open Directory →</p>
          </div>
        </div>

        {/* Card 3: Active Subscriptions */}
        <div
          onClick={() => onNavigate('subscriptions')}
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-blue-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-500 flex-shrink-0 group-hover:scale-105 transition-transform">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Active Subscriptions
              </p>
              <ChevronRight className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {stats?.activeSubscriptions?.toLocaleString() ?? '0'}
              </h3>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> 16.4%
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Click to manage Subscriptions →</p>
          </div>
        </div>

        {/* Card 4: Due Amount */}
        <div
          onClick={() =>
            setDetailModal({
              isOpen: true,
              title: 'Customers with Due Balance',
              type: 'due',
            })
          }
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 flex items-center gap-4 hover:shadow-md hover:border-rose-500/30 transition-all cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center text-red-500 flex-shrink-0 group-hover:scale-105 transition-transform">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Due Amount
              </p>
              <Eye className="w-3.5 h-3.5 text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h3 className="text-xl sm:text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">
                {currency}{stats?.totalDue?.toLocaleString() ?? '0'}
              </h3>
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowDownRight className="w-3 h-3" /> {dueCustomers.length} Due
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Click for Due Customers list →</p>
          </div>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Left 3 Columns */}
        <div className="xl:col-span-3 space-y-6">
          {/* Charts Row */}
          {showSalesChart && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Sales Overview Chart */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800 lg:col-span-2">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base">
                      Sales Overview
                    </h3>
                    <p className="text-xs text-gray-400">Monthly revenue trends and performance</p>
                  </div>
                  <select
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                    className="text-xs border border-gray-200 dark:border-slate-700 rounded-lg py-1.5 px-3 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-gray-50 dark:bg-slate-800"
                  >
                    <option>This Month</option>
                    <option>Last Month</option>
                    <option>This Year</option>
                  </select>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="name"
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `${currency}${value / 1000}k`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          borderColor: '#334155',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                        formatter={(val: number) => [`${currency}${val.toLocaleString()}`, 'Sales']}
                      />
                      <Line
                        type="monotone"
                        dataKey="sales"
                        stroke="#6366f1"
                        strokeWidth={3}
                        dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#6366f1' }}
                        activeDot={{ r: 6, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sales by Category Doughnut */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800">
                <h3 className="font-bold text-gray-900 dark:text-white text-base mb-1">
                  Sales by Category
                </h3>
                <p className="text-xs text-gray-400 mb-2">Category distribution</p>

                <div className="relative h-48 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={CATEGORY_CHART_DATA}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {CATEGORY_CHART_DATA.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: number) => [`${val}%`, 'Share']}
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          borderRadius: '8px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      {currency}{stats?.totalRevenue?.toLocaleString() ?? '0'}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">
                      Total
                    </span>
                  </div>
                </div>

                <div className="space-y-2 mt-2">
                  {CATEGORY_CHART_DATA.map((cat) => (
                    <div
                      key={cat.name}
                      className="flex justify-between items-center text-xs font-medium cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/50 p-1.5 rounded-lg transition-colors"
                      onClick={() => setDetailModal({ isOpen: true, title: `${cat.name} Category Details`, type: 'sales', data: cat })}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        ></span>
                        <span className="text-gray-600 dark:text-gray-300">{cat.name}</span>
                      </div>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {cat.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Feature Widget Row 1: Stock & Accounts Health & Upcoming Renewals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Accounts & Inventory Stock Health */}
            {showStockHealth && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <span>Accounts & Stock Health</span>
                    </h3>
                    <p className="text-xs text-gray-400">Shared slot availability & inventory status</p>
                  </div>
                  <button
                    onClick={() => onNavigate('inventory')}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    Manage All <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {serviceAccounts.length === 0 ? (
                    <p className="text-xs text-gray-400 py-4 text-center">No service accounts found.</p>
                  ) : (
                    serviceAccounts.slice(0, 4).map((acc) => {
                      const usagePercent = Math.round((acc.usedSlots / acc.totalSlots) * 100);
                      return (
                        <div
                          key={acc.id}
                          onClick={() =>
                            setDetailModal({
                              isOpen: true,
                              title: `Account: ${acc.platform} (${acc.email})`,
                              type: 'stock',
                              data: acc,
                            })
                          }
                          className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-blue-500/30 transition-all cursor-pointer"
                        >
                          <div className="flex justify-between items-center mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-gray-900 dark:text-white">
                                {acc.platform}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">
                                ({acc.email})
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 font-mono">
                              {acc.usedSlots} / {acc.totalSlots} Slots
                            </span>
                          </div>

                          <div className="w-full bg-gray-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usagePercent >= 100
                                  ? 'bg-red-500'
                                  : usagePercent >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(usagePercent, 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Upcoming Renewals & Due Alerts */}
            {showRenewals && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-500" />
                      <span>Renewals & Due Alerts</span>
                    </h3>
                    <p className="text-xs text-gray-400">Action items requiring attention</p>
                  </div>
                  <button
                    onClick={() =>
                      setDetailModal({
                        isOpen: true,
                        title: 'All Active Subscriptions & Renewals',
                        type: 'renewals',
                      })
                    }
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    View All <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {dueCustomers.slice(0, 3).map((cust) => (
                    <div
                      key={cust.id}
                      onClick={() => {
                        onSelectCustomer(cust);
                        onNavigate('customer-profile', cust.id);
                      }}
                      className="p-3 bg-red-50/50 dark:bg-red-950/20 rounded-xl border border-red-100 dark:border-red-900/30 flex items-center justify-between hover:border-red-300 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center font-bold text-xs">
                          {cust.initials}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900 dark:text-white">
                            {cust.name}
                          </p>
                          <p className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold">
                            Due: {currency}{cust.dueAmount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-red-600 text-white shadow-2xs">
                        Send Notice
                      </span>
                    </div>
                  ))}

                  {upcomingRenewals.slice(0, 2).map((sub) => (
                    <div
                      key={sub.id}
                      onClick={() => onNavigate('subscriptions')}
                      className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-100 dark:border-amber-900/30 flex items-center justify-between hover:border-amber-300 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xs">
                          <Repeat className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900 dark:text-white">
                            {sub.service} ({sub.plan})
                          </p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400">
                            Renews: {sub.renewalDate}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-gray-900 dark:text-white font-mono">
                        {currency}{sub.amount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column (Sidebar Controls & Shortcuts Hub) */}
        <div className="space-y-6">
          {/* Quick Action Shortcuts Hub */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800">
            <h3 className="font-bold text-gray-900 dark:text-white text-base mb-1">
              Management Hub
            </h3>
            <p className="text-xs text-gray-400 mb-4">Quick section access</p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onNavigate('customers')}
                className="p-3 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-100 dark:border-blue-800 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all group"
              >
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-gray-900 dark:text-white">Customers</span>
              </button>

              <button
                onClick={() => onNavigate('invoices')}
                className="p-3 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-100 dark:border-emerald-800 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all group"
              >
                <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-gray-900 dark:text-white">Invoices</span>
              </button>

              <button
                onClick={() => onNavigate('inventory')}
                className="p-3 bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-100 dark:border-purple-800 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all group"
              >
                <Layers className="w-5 h-5 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-gray-900 dark:text-white">Stock / Accounts</span>
              </button>

              <button
                onClick={() => onNavigate('analytics')}
                className="p-3 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-100 dark:border-amber-800 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 transition-all group"
              >
                <TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-gray-900 dark:text-white">Analytics</span>
              </button>
            </div>
          </div>

          {/* Quick Filters Widget */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs border border-gray-100 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                Quick Filters
              </h3>
              <button
                onClick={handleClearFilters}
                className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                  Date Range
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={filters.dateRange}
                    onChange={(e) =>
                      setFilters({ ...filters, dateRange: e.target.value })
                    }
                    className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl py-2 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200"
                  />
                  <Calendar className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                    Customer
                  </label>
                  <select
                    value={filters.customer}
                    onChange={(e) =>
                      setFilters({ ...filters, customer: e.target.value })
                    }
                    className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl py-2 px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200"
                  >
                    <option>All Customers</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={filters.paymentStatus}
                    onChange={(e) =>
                      setFilters({ ...filters, paymentStatus: e.target.value })
                    }
                    className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl py-2 px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200"
                  >
                    <option>All Status</option>
                    <option>Paid</option>
                    <option>Due</option>
                    <option>Partial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                    Sale Type
                  </label>
                  <select
                    value={filters.saleType}
                    onChange={(e) =>
                      setFilters({ ...filters, saleType: e.target.value })
                    }
                    className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl py-2 px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-200"
                  >
                    <option>All</option>
                    <option>Direct</option>
                    <option>Subscription</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleApplyFilters}
                className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white rounded-xl py-2.5 text-xs font-semibold transition-all flex items-center justify-center gap-2 mt-2 shadow-xs"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Apply Filters</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Dashboard Detail Modal */}
      {detailModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDetailModal({ isOpen: false, title: '', type: null })}
          />

          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col border border-gray-200 dark:border-slate-800 overflow-hidden max-h-[85vh] animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-center p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-600" />
                <span>{detailModal.title}</span>
              </h3>
              <button
                onClick={() => setDetailModal({ isOpen: false, title: '', type: null })}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              {detailModal.type === 'due' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500">
                    Below is the list of all customers currently having an outstanding due balance.
                  </p>
                  <div className="divide-y divide-gray-100 dark:divide-slate-800">
                    {dueCustomers.map((cust) => (
                      <div
                        key={cust.id}
                        className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-800/50 px-2 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                            {cust.initials}
                          </div>
                          <div>
                            <p className="font-bold text-xs text-gray-900 dark:text-white">
                              {cust.name}
                            </p>
                            <p className="text-[11px] text-gray-400">{cust.phones[0] || 'No Phone'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-rose-600 text-sm">
                            {currency}{cust.dueAmount.toLocaleString()}
                          </span>
                          <button
                            onClick={() => {
                              setDetailModal({ isOpen: false, title: '', type: null });
                              onSelectCustomer(cust);
                              onNavigate('customer-profile', cust.id);
                            }}
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors"
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detailModal.type === 'sales' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/30">
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {currency}{stats?.totalRevenue?.toLocaleString() ?? '0'}
                      </p>
                    </div>
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Active Subscriptions</p>
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                        {stats?.activeSubscriptions ?? 0}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-bold uppercase text-gray-400">Category Share</p>
                  <div className="space-y-2">
                    {CATEGORY_CHART_DATA.map((cat) => (
                      <div key={cat.name} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-slate-800 rounded-lg text-xs">
                        <span className="font-semibold text-gray-700 dark:text-gray-200">{cat.name}</span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">{cat.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detailModal.type === 'stock' && detailModal.data && (
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-xl space-y-2">
                    <p className="text-xs text-gray-400 uppercase font-bold">Platform / Service</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{detailModal.data.platform}</p>
                    <p className="text-xs text-gray-500 font-mono">Email: {detailModal.data.email}</p>
                    <p className="text-xs text-gray-500">Renewal Date: {detailModal.data.renewalDate}</p>
                    <div className="mt-3">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        Slots Used: {detailModal.data.usedSlots} / {detailModal.data.totalSlots}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-bold uppercase text-gray-400">Assigned Customers</p>
                  <div className="flex flex-wrap gap-2">
                    {detailModal.data.assignedCustomers?.map((cust: { id: string, name: string }, idx: number) => (
                      <button 
                        key={idx} 
                        onClick={() => {
                          setDetailModal({ isOpen: false, title: '', type: null });
                          const foundCust = customers.find(c => c.id === cust.id);
                          if (foundCust) {
                            onSelectCustomer(foundCust);
                          }
                          onNavigate('customer-profile', cust.id);
                        }}
                        className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {cust.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {detailModal.type === 'renewals' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500">Upcoming subscriptions scheduled for renewal:</p>
                  <div className="divide-y divide-gray-100 dark:divide-slate-800">
                    {subscriptions.map((sub) => (
                      <div key={sub.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-xs text-gray-900 dark:text-white">{sub.service} ({sub.plan})</p>
                          <p className="text-[11px] text-gray-400">Renews on: {sub.renewalDate}</p>
                        </div>
                        <span className="font-mono font-bold text-xs text-gray-900 dark:text-white">
                          {currency}{sub.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50 flex justify-end">
              <button
                onClick={() => setDetailModal({ isOpen: false, title: '', type: null })}
                className="px-4 py-2 bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
