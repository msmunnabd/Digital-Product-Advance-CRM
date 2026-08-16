import React, { useState } from 'react';
import {
  TrendingUp,
  BarChart2,
  PieChart,
  Users,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Calendar,
  Filter,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import { CurrencySymbol } from '../types';

interface AnalyticsViewProps {
  currency: CurrencySymbol;
}

const MONTHLY_REVENUE = [
  { month: 'Jan', revenue: 45000, target: 40000, profit: 18000 },
  { month: 'Feb', revenue: 52000, target: 45000, profit: 22000 },
  { month: 'Mar', revenue: 48000, target: 48000, profit: 19000 },
  { month: 'Apr', revenue: 61000, target: 50000, profit: 28000 },
  { month: 'May', revenue: 75000, target: 55000, profit: 34000 },
  { month: 'Jun', revenue: 82000, target: 60000, profit: 39000 },
];

const CUSTOMER_ACQUISITION = [
  { source: 'Direct Sales', count: 42, color: 'bg-blue-600' },
  { source: 'Social Media / FB', count: 35, color: 'bg-emerald-500' },
  { source: 'Referrals', count: 18, color: 'bg-purple-500' },
  { source: 'Website Leads', count: 24, color: 'bg-amber-500' },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ currency }) => {
  const [timeframe, setTimeframe] = useState('6M');

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-blue-600" />
            <span>Business Analytics & Insights</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Deep dive into revenue growth, sales channels, and customer metrics
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-1 flex gap-1 text-xs font-semibold">
            {['1M', '3M', '6M', '1Y'].map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  timeframe === t
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors shadow-xs">
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Gross Sales Revenue</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {currency}363,000
          </h3>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ArrowUpRight className="w-4 h-4" />
            <span>+18.4% vs last period</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Net Profit Margin</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            44.2%
          </h3>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ArrowUpRight className="w-4 h-4" />
            <span>+3.1% efficiency</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Avg. Order Value (AOV)</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {currency}14,200
          </h3>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <TrendingUp className="w-4 h-4" />
            <span>High conversion rate</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Customer Lifetime Value</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            {currency}85,500
          </h3>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ArrowUpRight className="w-4 h-4" />
            <span>+12% retention</span>
          </div>
        </div>
      </div>

      {/* Revenue & Profit Growth Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Revenue vs Target Performance</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Monthly actual sales vs target goals</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Revenue
              </span>
              <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Net Profit
              </span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_REVENUE}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProf)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Customer Channels Breakdown */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">Acquisition Channels</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Where new customers are acquired from</p>
            <div className="space-y-4">
              {CUSTOMER_ACQUISITION.map((ch) => (
                <div key={ch.source} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <span>{ch.source}</span>
                    <span>{ch.count} clients</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${ch.color} rounded-full transition-all duration-500`}
                      style={{ width: `${(ch.count / 119) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total New Clients: <strong className="text-gray-900 dark:text-white">119</strong> this quarter</p>
          </div>
        </div>
      </div>
      {/* Bar Chart Section */}
      <div className="mt-6 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
         <div className="mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Monthly Sales Breakdown</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Comparing different revenue streams</p>
         </div>
         <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
               <BarChart data={MONTHLY_REVENUE} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value / 1000}k`} />
                  <Tooltip 
                     cursor={{ fill: 'rgba(241, 245, 249, 0.4)' }}
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Total Revenue" />
                  <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} name="Net Profit" />
               </BarChart>
            </ResponsiveContainer>
         </div>
      </div>
    </div>
  );
};
