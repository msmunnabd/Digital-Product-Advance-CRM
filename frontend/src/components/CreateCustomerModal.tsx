import React, { useState } from 'react';
import {
  UserCheck,
  Building2,
  Mail,
  Phone,
  MessageSquare,
  MapPin,
  Globe,
  FileCheck,
  Upload,
  ChevronRight,
  Plus,
  Trash2,
  AlertCircle,
  Check,
  Star,
  ArrowUp
} from 'lucide-react';
import { Customer } from '../types';

interface CreateCustomerViewProps {
  customerToEdit?: Customer | null;
  onSave: (customer: Customer) => void;
  onCancel: () => void;
}

export const CreateCustomerView: React.FC<CreateCustomerViewProps> = ({
  customerToEdit,
  onSave,
  onCancel,
}) => {
  const [fullName, setFullName] = useState(customerToEdit?.name || '');
  const [type, setType] = useState<'Customer' | 'Supplier'>(customerToEdit?.type || 'Customer');
  const [phones, setPhones] = useState<string[]>(customerToEdit?.phones?.length ? customerToEdit.phones : ['']);
  const [emails, setEmails] = useState<string[]>(customerToEdit?.emails?.length ? customerToEdit.emails : ['']);
  const [facebook, setFacebook] = useState(customerToEdit?.facebook || '');
  const [youtube, setYoutube] = useState(customerToEdit?.youtube || '');
  const [website, setWebsite] = useState(customerToEdit?.website || '');
  const [address, setAddress] = useState(customerToEdit?.address || '');
  const [notes, setNotes] = useState(customerToEdit?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const addPhone = () => setPhones([...phones, '']);
  const removePhone = (index: number) => {
    if (phones.length > 1) setPhones(phones.filter((_, i) => i !== index));
    else setPhones(['']);
  };
  const updatePhone = (index: number, value: string) => {
    const newPhones = [...phones];
    newPhones[index] = value;
    setPhones(newPhones);
  };
  const setPrimaryPhone = (index: number) => {
    if (index === 0) return;
    const newPhones = [...phones];
    const [selected] = newPhones.splice(index, 1);
    newPhones.unshift(selected);
    setPhones(newPhones);
  };

  const addEmail = () => setEmails([...emails, '']);
  const removeEmail = (index: number) => {
    if (emails.length > 1) setEmails(emails.filter((_, i) => i !== index));
    else setEmails(['']);
  };
  const updateEmail = (index: number, value: string) => {
    const newEmails = [...emails];
    newEmails[index] = value;
    setEmails(newEmails);
  };
  const setPrimaryEmail = (index: number) => {
    if (index === 0) return;
    const newEmails = [...emails];
    const [selected] = newEmails.splice(index, 1);
    newEmails.unshift(selected);
    setEmails(newEmails);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setFormError('Please enter the customer full name.');
      return;
    }

    const validPhones = phones.map(p => p.trim()).filter(Boolean);
    const validEmails = emails.map(e => e.trim()).filter(Boolean);

    setIsSubmitting(true);

    const initials = trimmedName
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'CU';

    const newCustomer: Customer = {
      id: customerToEdit ? customerToEdit.id : `cust-${Date.now()}`,
      name: trimmedName,
      type,
      phones: validPhones.length > 0 ? validPhones : [''],
      emails: validEmails.length > 0 ? validEmails : [''],
      facebook: facebook.trim(),
      youtube: youtube.trim(),
      website: website.trim(),
      address: address.trim(),
      notes: notes.trim(),
      totalOrders: customerToEdit ? customerToEdit.totalOrders : 0,
      totalSpent: customerToEdit ? customerToEdit.totalSpent : 0,
      dueAmount: customerToEdit ? customerToEdit.dueAmount : 0,
      status: 'Active',
      initials,
      createdAt: customerToEdit?.createdAt || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    onSave(newCustomer);
  };

  return (
    <div className="p-4 sm:p-6 max-w-[1400px] mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
            <button onClick={onCancel} className="hover:text-blue-600">
              Customers
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-gray-900 dark:text-white">
              {customerToEdit ? 'Edit Customer' : 'Create New Customer'}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {customerToEdit ? 'Edit Customer Profile' : 'Create New Customer'}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {customerToEdit ? 'Update client details and primary/secondary contacts' : 'Add a new client profile to the CRM database.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 active:scale-[0.98] text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
          >
            <UserCheck className="w-4 h-4" />
            <span>{isSubmitting ? 'Saving...' : customerToEdit ? 'Update Customer' : 'Save Customer'}</span>
          </button>
        </div>
      </div>

      {formError && (
        <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 p-4 rounded-xl border border-rose-200 dark:border-rose-900/50">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Main Form Grid */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Left Column (Spans 2): Basic Information */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
            <UserCheck className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-gray-900 dark:text-white text-base">
              Basic Information
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Profile Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'Customer' | 'Supplier')}
                className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                <option value="Customer">Customer</option>
                <option value="Supplier">Supplier</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Md. Munna Islam"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Phones Section with Primary & Secondary tags */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Phone Numbers (1st is Primary / WhatsApp)
              </label>
              <button type="button" onClick={addPhone} className="text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center gap-1 hover:underline">
                <Plus className="w-3 h-3" /> Add Secondary Phone
              </button>
            </div>
            <div className="space-y-2.5">
              {phones.map((phone, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={idx === 0 ? "Primary Phone (e.g. +880 1889-560141)" : `Secondary Phone #${idx + 1}`}
                      value={phone}
                      onChange={(e) => updatePhone(idx, e.target.value)}
                      className={`w-full text-xs border rounded-xl p-2.5 pl-24 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none ${
                        idx === 0
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20'
                          : 'border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800'
                      }`}
                    />
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {idx === 0 ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500 text-white shadow-xs">
                          Primary
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-semibold uppercase tracking-wider bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-300">
                          Sec #{idx}
                        </span>
                      )}
                    </div>
                  </div>

                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setPrimaryPhone(idx)}
                      title="Set as Primary Phone"
                      className="p-2.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-xl transition-colors text-xs font-semibold flex items-center gap-1"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[11px]">Make Primary</span>
                    </button>
                  )}

                  {phones.length > 1 && (
                    <button type="button" onClick={() => removePhone(idx)} className="p-2.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-xl transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Emails Section with Primary & Secondary tags */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Email Addresses (1st is Primary / Default Mail)
              </label>
              <button type="button" onClick={addEmail} className="text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center gap-1 hover:underline">
                <Plus className="w-3 h-3" /> Add Secondary Email
              </button>
            </div>
            <div className="space-y-2.5">
              {emails.map((email, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="email"
                      placeholder={idx === 0 ? "Primary Email (e.g. customer@gmail.com)" : `Secondary Email #${idx + 1}`}
                      value={email}
                      onChange={(e) => updateEmail(idx, e.target.value)}
                      className={`w-full text-xs border rounded-xl p-2.5 pl-24 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none ${
                        idx === 0
                          ? 'border-blue-300 dark:border-blue-800 bg-blue-50/30 dark:bg-blue-950/20'
                          : 'border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800'
                      }`}
                    />
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {idx === 0 ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-600 text-white shadow-xs">
                          Primary
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-semibold uppercase tracking-wider bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-300">
                          Sec #{idx}
                        </span>
                      )}
                    </div>
                  </div>

                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setPrimaryEmail(idx)}
                      title="Set as Primary Email"
                      className="p-2.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-xl transition-colors text-xs font-semibold flex items-center gap-1"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[11px]">Make Primary</span>
                    </button>
                  )}

                  {emails.length > 1 && (
                    <button type="button" onClick={() => removeEmail(idx)} className="p-2.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-xl transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Address
            </label>
            <input
              type="text"
              placeholder="e.g. Mirpur, Dhaka, Bangladesh"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Notes / Remarks
            </label>
            <textarea
              rows={3}
              placeholder="Additional client details, preferences, or transaction history notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Right Column: Social Links & Actions */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
              <Globe className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                Social & Web Links
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Website
              </label>
              <input
                type="text"
                placeholder="https://example.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Facebook Profile / Page
              </label>
              <input
                type="text"
                placeholder="https://facebook.com/username"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                YouTube Channel
              </label>
              <input
                type="text"
                placeholder="https://youtube.com/@channel"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50/50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 active:scale-[0.98] text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : customerToEdit ? 'Update Customer' : 'Save Customer'}</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
