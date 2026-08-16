import React from 'react';
import { X, UserPlus, ShoppingCart, Box, Server } from 'lucide-react';
import { NavSection } from '../types';

interface QuickActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  onCreateCustomer: () => void;
}

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onCreateCustomer,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-2xl">
        <div className="flex justify-between items-center mb-5 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Quick Actions
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Quickly access common management tools</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              onClose();
              onCreateCustomer();
            }}
            className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-100 dark:border-blue-900/60 flex flex-col items-center justify-center text-center gap-2.5 transition-all group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <UserPlus className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-900 dark:text-white">
              Add New Customer
            </span>
          </button>

          <button
            onClick={() => {
              onClose();
              onNavigate('invoices');
            }}
            className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-100 dark:border-emerald-900/60 flex flex-col items-center justify-center text-center gap-2.5 transition-all group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-900 dark:text-white">
              Create Invoice / Sale
            </span>
          </button>

          <button
            onClick={() => {
              onClose();
              onNavigate('products');
            }}
            className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-100 dark:border-indigo-900/60 flex flex-col items-center justify-center text-center gap-2.5 transition-all group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Box className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-900 dark:text-white">
              Product Catalog
            </span>
          </button>

          <button
            onClick={() => {
              onClose();
              onNavigate('inventory');
            }}
            className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-100 dark:border-purple-900/60 flex flex-col items-center justify-center text-center gap-2.5 transition-all group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20 group-hover:scale-105 transition-transform">
              <Server className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-900 dark:text-white">
              Accounts & Slots
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

