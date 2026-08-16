import React from 'react';
import { Download, FileSpreadsheet, TrendingUp, DollarSign } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { CurrencySymbol } from '../types';

interface ReportsViewProps {
  currency: CurrencySymbol;
}

const MONTHLY_REVENUE_DATA = [
  { month: 'Jan', revenue: 185000, profit: 62000 },
  { month: 'Feb', revenue: 210000, profit: 71000 },
  { month: 'Mar', revenue: 245000, profit: 84000 },
  { month: 'Apr', revenue: 260000, profit: 89000 },
  { month: 'May', revenue: 285450, profit: 98750 },
];

export const ReportsView: React.FC<ReportsViewProps> = ({ currency }) => {
  const handleExportCSV = () => {
    const csvHeader = 'Month,Revenue,Profit\n';
    const csvRows = MONTHLY_REVENUE_DATA.map(
      (r) => `${r.month},${r.revenue},${r.profit}`
    ).join('\n');
    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MS_Digital_CRM_Financial_Report_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Financial & Sales Analytics
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Comprehensive business growth metrics, profit analysis, and export tools
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 text-xs font-semibold shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-xs">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
          Monthly Revenue vs Profit Breakdown (2025)
        </h3>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_REVENUE_DATA} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis
                stroke="#94a3b8"
                tickFormatter={(val) => `${currency}${val / 1000}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  color: '#fff',
                }}
                formatter={(val: number) => [`${currency}${val.toLocaleString()}`]}
              />
              <Bar dataKey="revenue" fill="#6366f1" name="Revenue" radius={[6, 6, 0, 0]} />
              <Bar dataKey="profit" fill="#10b981" name="Profit" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
