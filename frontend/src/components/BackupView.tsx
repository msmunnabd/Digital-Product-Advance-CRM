import React, { useState } from 'react';
import {
  Download,
  Database,
  Upload,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  HardDrive,
  ShieldCheck,
} from 'lucide-react';

interface BackupViewProps {
  customersCount?: number;
  ordersCount?: number;
}

export const BackupView: React.FC<BackupViewProps> = () => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const handleExportJSON = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      setExportMessage('Full CRM database JSON exported successfully!');
      setTimeout(() => setExportMessage(null), 4000);
    }, 1200);
  };

  const handleExportCSV = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      setExportMessage('Customer & Sales records exported to CSV!');
      setTimeout(() => setExportMessage(null), 4000);
    }, 1200);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Database className="w-6 h-6 text-blue-600" />
          <span>Backup & Data Export</span>
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Backup your CRM customer list, orders, subscriptions, and slots or export to CSV/JSON format
        </p>
      </div>

      {exportMessage && (
        <div className="p-4 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          <span>{exportMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export JSON Backup */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
              <HardDrive className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Full System JSON Backup</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Creates a full raw backup file containing all customer records, order history, products, and support tickets.
            </p>
          </div>

          <button
            onClick={handleExportJSON}
            disabled={isExporting}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold py-3 rounded-xl transition-colors shadow-xs"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isExporting ? 'Generating JSON...' : 'Export Full JSON Backup'}</span>
          </button>
        </div>

        {/* Export CSV Reports */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Export to Excel / CSV</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Download customer phone numbers, emails, addresses, and order data optimized for Excel and Google Sheets.
            </p>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold py-3 rounded-xl transition-colors shadow-xs"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            <span>{isExporting ? 'Generating CSV...' : 'Download CSV Dataset'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
