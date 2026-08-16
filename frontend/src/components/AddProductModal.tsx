import React, { useState, useEffect, useRef } from 'react';
import { X, Package, ShieldCheck, Mail, Calendar, CreditCard, DollarSign, Search, ChevronDown, Check, Building2 } from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string;
  onSave: () => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  customerId,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'Subscription',
    purchaseDate: new Date().toISOString().split('T')[0],
    expireDate: '',
    amount: 0,
    paidAmount: 0,
    dueAmount: 0,
    serviceAccountId: '',
    assignedEmail: '',
    supplierId: '',
    supplierName: '',
  });
  
  const [products, setProducts] = useState<any[]>([]);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Searchable slot dropdown states
  const [isSlotDropdownOpen, setIsSlotDropdownOpen] = useState(false);
  const [slotSearchQuery, setSlotSearchQuery] = useState('');
  const slotDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (slotDropdownRef.current && !slotDropdownRef.current.contains(e.target as Node)) {
        setIsSlotDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchWithAuth('/api/products')
        .then(res => res.json())
        .then(data => setProducts(data))
        .catch(err => console.error(err));

      fetchWithAuth('/api/customers')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setSuppliers(data.filter(c => c.type === 'Supplier'));
          }
        })
        .catch(err => console.error(err));
    }
  }, [isOpen]);

  useEffect(() => {
    if (formData.type === 'Subscription' && formData.name) {
      fetchWithAuth(`/api/available-slots?platform=${encodeURIComponent(formData.name)}`)
        .then(res => res.json())
        .then(data => setAvailableSlots(data))
        .catch(err => console.error(err));
    } else {
      setAvailableSlots([]);
      setFormData(prev => ({ ...prev, serviceAccountId: '' }));
    }
  }, [formData.name, formData.type]);

  if (!isOpen) return null;

  // Auto calculate Status for display
  let displayStatus = 'ACTIVE';
  if (formData.type === 'Subscription' && formData.expireDate) {
    const isExpired = new Date(formData.expireDate) < new Date();
    if (isExpired) displayStatus = 'EXPIRED';
    else if (formData.dueAmount > 0) displayStatus = 'DUE SOON';
  } else if (formData.type === 'One-Time') {
    displayStatus = formData.dueAmount > 0 ? 'DUE' : 'LIFETIME';
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    if (val.length > 1 && val.startsWith('0') && !val.includes('.')) {
      val = val.replace(/^0+/, '');
    }
    const numVal = val === '' ? 0 : Number(val);
    const name = e.target.name;

    setFormData(prev => {
      const next = { ...prev, [name]: numVal };
      if (name === 'amount' || name === 'paidAmount') {
        next.dueAmount = Math.max(0, next.amount - next.paidAmount);
      }
      return next;
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      if (formData.type === 'Subscription') {
        const payload = {
          id: `sub-${Date.now()}`,
          customerId,
          service: formData.name,
          plan: 'Subscription',
          amount: formData.amount,
          paidAmount: formData.paidAmount,
          dueAmount: formData.dueAmount,
          activationDate: formData.purchaseDate || new Date().toISOString().split('T')[0],
          renewalDate: formData.expireDate || null,
          status: displayStatus === 'EXPIRED' ? 'EXPIRED' : (formData.dueAmount > 0 ? 'DUE SOON' : 'ACTIVE'),
          serviceAccountId: formData.serviceAccountId || null,
          assignedEmail: formData.assignedEmail || null,
          supplierId: formData.supplierId || null,
          supplierName: formData.supplierName || null
        };
        const res = await fetchWithAuth(`/api/subscriptions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: 'Server error' }));
          throw new Error(errData.error || 'Failed to create subscription');
        }
      } else {
        const payload = {
          id: `ord-${Date.now()}`,
          customerId,
          productName: formData.name,
          amount: formData.amount,
          paidAmount: formData.paidAmount,
          dueAmount: formData.dueAmount,
          paymentStatus: formData.dueAmount === 0 ? 'Paid' : 'Unpaid',
          deliveryStatus: displayStatus === 'LIFETIME' ? 'Completed' : 'Processing',
          date: formData.purchaseDate || null,
          supplierId: formData.supplierId || null,
          supplierName: formData.supplierName || null
        };
        const res = await fetchWithAuth(`/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: 'Server error' }));
          throw new Error(errData.error || 'Failed to create order');
        }
      }

      if (formData.paidAmount > 0) {
        await fetchWithAuth(`/api/payments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: `pay-${Date.now()}`,
            customerId,
            amount: formData.paidAmount,
            method: 'bKash/Direct',
            status: 'Paid',
            date: new Date().toISOString().split('T')[0]
          })
        });
      }

      onSave();
      onClose();
    } catch (error: any) {
      console.error('Error adding product:', error);
      alert('Failed to add product: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSlot = availableSlots.find(s => s.id === formData.serviceAccountId);
  const filteredSlots = availableSlots.filter(s => 
    s.email.toLowerCase().includes(slotSearchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">Add New Product / Service</h3>
              <p className="text-xs text-gray-500">Record a new purchase or subscription for customer</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Product Name
              </label>
              <select
                name="name"
                value={formData.name}
                onChange={handleTextChange}
                required
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500 font-medium"
              >
                <option value="">-- Select from Product Catalog --</option>
                {products.map(p => (
                  <option key={p.id} value={p.name}>{p.name} ({p.type})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Type</label>
              <select 
                name="type" 
                value={formData.type} 
                onChange={handleTextChange}
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500 font-medium"
              >
                <option value="Subscription">Subscription</option>
                <option value="One-Time">One-Time / Lifetime</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Calculated Status</label>
              <div className={`p-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 ${
                displayStatus === 'ACTIVE' || displayStatus === 'LIFETIME'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-200 dark:border-emerald-800'
                  : displayStatus === 'DUE SOON' || displayStatus === 'DUE'
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 border-amber-200 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-800'
              }`}>
                <ShieldCheck className="w-4 h-4" />
                {displayStatus}
              </div>
            </div>

            {formData.type === 'Subscription' && (
              <div className="col-span-2 grid grid-cols-2 gap-4">
                <div className="relative" ref={slotDropdownRef}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    Assigned Email (Inventory Slot)
                  </label>

                  {/* Trigger Button */}
                  <div
                    onClick={() => setIsSlotDropdownOpen(prev => !prev)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-sm cursor-pointer flex items-center justify-between hover:border-blue-500 transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      {selectedSlot ? (
                        <span className="font-semibold text-gray-900 dark:text-white truncate">
                          {selectedSlot.email}
                        </span>
                      ) : (
                        <span className="text-gray-400">Select slot...</span>
                      )}
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </div>

                  {isSlotDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-xl z-50 p-2">
                      <input
                        type="text"
                        placeholder="Search..."
                        value={slotSearchQuery}
                        onChange={(e) => setSlotSearchQuery(e.target.value)}
                        className="w-full p-2 mb-2 text-xs border rounded-xl"
                      />
                      {filteredSlots.map(slot => (
                        <div key={slot.id} onClick={() => { setFormData(prev => ({...prev, serviceAccountId: slot.id})); setIsSlotDropdownOpen(false); }} className="p-2 hover:bg-gray-100 cursor-pointer text-xs">
                          {slot.email}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Assigned Email</label>
                  <input type="text" name="assignedEmail" value={formData.assignedEmail} onChange={handleTextChange} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-sm" />
                </div>
              </div>
            )}

            {formData.type === 'Subscription' ? (
              <div className="col-span-2 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    Product Add / Purchase Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="date" 
                      name="purchaseDate"
                      value={formData.purchaseDate} 
                      onChange={handleTextChange}
                      required
                      className="w-full pl-9 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    Expired / Renewal Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="date" 
                      name="expireDate"
                      value={formData.expireDate} 
                      onChange={handleTextChange}
                      required
                      className="w-full pl-9 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                  Order Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="date" 
                    name="purchaseDate"
                    value={formData.purchaseDate} 
                    onChange={handleTextChange}
                    required
                    className="w-full pl-9 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Supplier / Vendor Account Selection */}
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Supplier / Vendor Account <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-500" />
                <select
                  name="supplierId"
                  value={formData.supplierId}
                  onChange={(e) => {
                    const suppId = e.target.value;
                    const found = suppliers.find(s => s.id === suppId);
                    setFormData(prev => ({
                      ...prev,
                      supplierId: suppId,
                      supplierName: found ? found.name : ''
                    }));
                  }}
                  className="w-full pl-9 pr-8 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-purple-500 appearance-none"
                >
                  <option value="">-- No Supplier (In-House / Direct) --</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      🏢 {s.name} (Supplier)
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              {suppliers.length === 0 && (
                <p className="text-[10px] text-gray-400 mt-1">No supplier accounts registered yet. You can create one from Customers tab with type "Supplier".</p>
              )}
            </div>

            <div className="col-span-2 pt-4 border-t border-gray-100 dark:border-slate-800">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Total Amount</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input 
                      type="number" 
                      name="amount"
                      value={formData.amount === 0 ? '' : formData.amount} 
                      onChange={handleAmountChange}
                      className="w-full pl-8 border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Paid</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input 
                      type="number" 
                      name="paidAmount"
                      value={formData.paidAmount === 0 ? '' : formData.paidAmount} 
                      onChange={handleAmountChange}
                      className="w-full pl-8 border border-emerald-200 dark:border-emerald-800 rounded-xl p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Due</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input 
                      type="number" 
                      name="dueAmount"
                      value={formData.dueAmount === 0 ? '' : formData.dueAmount} 
                      onChange={handleAmountChange}
                      className="w-full pl-8 border border-rose-200 dark:border-rose-800 rounded-xl p-2 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 text-sm outline-none focus:border-rose-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all active:scale-95"
            >
              {isSaving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
