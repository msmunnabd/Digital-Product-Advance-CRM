import React, { useState, useEffect, useRef } from 'react';
import { X, DollarSign, Search, ChevronDown, Check, Mail, Building2 } from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

interface MasterProductEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  productType: 'subscription' | 'one-time';
  productData: any; 
  onSave: () => void;
}

export const MasterProductEditModal: React.FC<MasterProductEditModalProps> = ({
  isOpen,
  onClose,
  productType,
  productData,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    purchaseDate: '',
    expireDate: '',
    amount: 0,
    paidAmount: 0,
    dueAmount: 0,
    paymentStatus: 'Unpaid',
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
  }, []);

  useEffect(() => {
    if (!productData) return;
    
    if (productType === 'subscription') {
      const rawPaid = productData.paidAmount ?? productData.paid_amount ?? productData.originalData?.paid_amount ?? null;
      const rawDue = productData.dueAmount ?? productData.due_amount ?? productData.originalData?.due_amount ?? null;
      const totalAmount = Number(productData.amount || productData.originalData?.amount || 0);
      
      const isPaidStatus = productData.status === 'ACTIVE';
      const paid = rawPaid !== null ? Number(rawPaid) : (isPaidStatus ? totalAmount : 0);
      const due = rawDue !== null ? Number(rawDue) : (isPaidStatus ? 0 : totalAmount);

      setFormData({
        name: productData.service || productData.name || '',
        purchaseDate: productData.activationDate ? productData.activationDate.split('T')[0] : (productData.purchaseDate ? productData.purchaseDate.split('T')[0] : ''),
        expireDate: productData.renewalDate ? productData.renewalDate.split('T')[0] : (productData.expireDate && productData.expireDate !== '-' ? productData.expireDate.split('T')[0] : ''),
        amount: totalAmount,
        paidAmount: paid,
        dueAmount: due,
        paymentStatus: due === 0 ? 'Paid' : 'Unpaid',
        serviceAccountId: productData.serviceAccountId || productData.service_account_id || productData.originalData?.service_account_id || '',
        assignedEmail: productData.assignedEmail || productData.assigned_email || productData.originalData?.assigned_email || '',
        supplierId: productData.supplierId || productData.supplier_id || productData.originalData?.supplier_id || '',
        supplierName: productData.supplierName || productData.supplier_name || productData.originalData?.supplier_name || ''
      });
    } else {
      const rawPaid = productData.paidAmount ?? productData.paid_amount ?? productData.originalData?.paid_amount ?? null;
      const rawDue = productData.dueAmount ?? productData.due_amount ?? productData.originalData?.due_amount ?? null;
      const totalAmount = Number(productData.amount || productData.originalData?.amount || 0);
      
      const isPaidStatus = productData.paymentStatus === 'Paid';
      const paid = rawPaid !== null ? Number(rawPaid) : (isPaidStatus ? totalAmount : 0);
      const due = rawDue !== null ? Number(rawDue) : (isPaidStatus ? 0 : totalAmount);

      setFormData({
        name: productData.productName || productData.name || '',
        purchaseDate: productData.date ? productData.date.split('T')[0] : (productData.purchaseDate ? productData.purchaseDate.split('T')[0] : ''),
        expireDate: '',
        amount: totalAmount,
        paidAmount: paid,
        dueAmount: due,
        paymentStatus: due === 0 ? 'Paid' : 'Unpaid',
        serviceAccountId: '',
        assignedEmail: '',
        supplierId: productData.supplierId || productData.supplier_id || productData.originalData?.supplier_id || '',
        supplierName: productData.supplierName || productData.supplier_name || productData.originalData?.supplier_name || ''
      });
    }
  }, [productData, productType]);

  useEffect(() => {
    if (productType === 'subscription' && formData.name) {
      fetchWithAuth(`/api/available-slots?platform=${encodeURIComponent(formData.name)}`)
        .then(res => res.json())
        .then(data => {
          setAvailableSlots(data);
        })
        .catch(err => console.error(err));
    } else {
      setAvailableSlots([]);
    }
  }, [formData.name, productType]);

  if (!isOpen || !productData) return null;

  // Auto calculate Status for display
  let displayStatus = 'ACTIVE';
  if (productType === 'subscription') {
    if (formData.expireDate && new Date(formData.expireDate) < new Date()) {
      displayStatus = 'EXPIRED';
    } else if (Number(formData.dueAmount) > 0) {
      displayStatus = 'DUE SOON';
    } else {
      displayStatus = 'ACTIVE';
    }
  } else if (productType === 'one-time') {
    displayStatus = Number(formData.dueAmount) > 0 ? 'DUE' : 'LIFETIME';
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
      next.paymentStatus = next.paidAmount > 0 && next.dueAmount === 0 ? 'Paid' : 'Unpaid';
      return next;
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Price Tampering Protection Check
    if (Number(formData.amount) < Number(formData.paidAmount)) {
      alert(`⚠️ Price Tampering Alert:\nTotal price (৳${formData.amount}) cannot be set lower than the recorded payment (৳${formData.paidAmount}). Please adjust the paid amount first.`);
      return;
    }

    setIsSaving(true);
    
    try {
      if (productType === 'subscription') {
        const computedStatus = displayStatus === 'EXPIRED' 
          ? 'EXPIRED' 
          : (Number(formData.dueAmount) > 0 ? 'DUE SOON' : 'ACTIVE');

        const payload = {
          service: formData.name,
          plan: 'Subscription',
          amount: formData.amount,
          paidAmount: formData.paidAmount,
          dueAmount: formData.dueAmount,
          activationDate: formData.purchaseDate || null,
          renewalDate: formData.expireDate || null,
          status: computedStatus,
          serviceAccountId: formData.serviceAccountId || null,
          assignedEmail: formData.assignedEmail || null,
          supplierId: formData.supplierId || null,
          supplierName: formData.supplierName || null
        };
        const res = await fetchWithAuth(`/api/subscriptions/${productData.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: 'Server error' }));
          throw new Error(errData.error || 'Failed to update subscription');
        }
      } else {
        const payload = {
          productName: formData.name,
          amount: formData.amount,
          paidAmount: formData.paidAmount,
          dueAmount: formData.dueAmount,
          paymentStatus: Number(formData.dueAmount) === 0 ? 'Paid' : 'Unpaid',
          deliveryStatus: displayStatus === 'LIFETIME' ? 'Completed' : 'Processing',
          date: formData.purchaseDate || null,
          supplierId: formData.supplierId || null,
          supplierName: formData.supplierName || null
        };
        const res = await fetchWithAuth(`/api/orders/${productData.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: 'Server error' }));
          throw new Error(errData.error || 'Failed to update order');
        }
      }

      onSave();
      onClose();
    } catch (error: any) {
      console.error('Error updating product:', error);
      alert('Failed to update product: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSlot = availableSlots.find(s => s.id === formData.serviceAccountId);
  const filteredSlots = availableSlots.filter(s => 
    s.email.toLowerCase().includes(slotSearchQuery.toLowerCase())
  );

  return (
    <div 
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-800/50">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-base">Master Product Edit</h3>
            <p className="text-xs text-gray-500 font-mono">Editing #{productData.id}</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Product Name</label>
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
              <input 
                type="text" 
                disabled 
                value={productType === 'subscription' ? 'Subscription' : 'One-Time Order'}
                className="w-full border border-gray-200 dark:border-slate-800 rounded-xl p-2.5 bg-gray-100 dark:bg-slate-800/40 text-gray-500 dark:text-gray-400 text-sm font-medium cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Calculated Status</label>
              <div className={`p-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider text-center ${
                displayStatus === 'ACTIVE' || displayStatus === 'LIFETIME'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-200 dark:border-emerald-800'
                  : displayStatus === 'DUE SOON' || displayStatus === 'DUE'
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 border-amber-200 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-800'
              }`}>
                {displayStatus}
              </div>
            </div>

            {productType === 'subscription' && (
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
                          <span className="ml-1.5 text-[10px] text-blue-600 dark:text-blue-400 font-normal">
                            ({selectedSlot.total_slots - selectedSlot.used_slots} left)
                          </span>
                        </span>
                      ) : formData.serviceAccountId ? (
                        <span className="font-semibold text-gray-900 dark:text-white truncate">
                          Assigned (ID: {formData.serviceAccountId})
                        </span>
                      ) : (
                        <span className="text-gray-400">-- No Assignment --</span>
                      )}
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${isSlotDropdownOpen ? 'rotate-180' : ''}`} />
                  </div>

                  {/* Searchable Popover Dropdown */}
                  {isSlotDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-xl z-50 p-2 space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search Gmail address..."
                          value={slotSearchQuery}
                          onChange={(e) => setSlotSearchQuery(e.target.value)}
                          autoFocus
                          className="w-full pl-8 pr-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="max-h-44 overflow-y-auto space-y-0.5">
                        <div
                          onClick={() => {
                            setFormData(prev => ({ ...prev, serviceAccountId: '' }));
                            setIsSlotDropdownOpen(false);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs cursor-pointer flex items-center justify-between transition-colors ${
                            !formData.serviceAccountId ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 font-bold' : 'hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          <span>-- No Assignment --</span>
                          {!formData.serviceAccountId && <Check className="w-3.5 h-3.5 text-blue-600" />}
                        </div>

                        {filteredSlots.map(slot => (
                          <div
                            key={slot.id}
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                serviceAccountId: slot.id,
                                assignedEmail: prev.assignedEmail || slot.email
                              }));
                              setIsSlotDropdownOpen(false);
                            }}
                            className={`px-3 py-2 rounded-xl text-xs cursor-pointer flex items-center justify-between transition-colors ${
                              formData.serviceAccountId === slot.id
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 font-bold'
                                : 'hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-800 dark:text-gray-200'
                            }`}
                          >
                            <span className="truncate pr-2">{slot.email}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 shrink-0">
                              {slot.total_slots - slot.used_slots} left
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Subscription Email / Credential</label>
                  <input
                    type="text"
                    name="assignedEmail"
                    placeholder="Email for this subscription"
                    value={formData.assignedEmail}
                    onChange={handleTextChange}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {productType === 'subscription' ? (
              <div className="col-span-2 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    Product Add / Purchase Date
                  </label>
                  <input 
                    type="date" 
                    name="purchaseDate"
                    value={formData.purchaseDate} 
                    onChange={handleTextChange}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    Expired / Renewal Date
                  </label>
                  <input 
                    type="date" 
                    name="expireDate"
                    value={formData.expireDate} 
                    onChange={handleTextChange}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            ) : (
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">Order Date</label>
                <input 
                  type="date" 
                  name="purchaseDate"
                  value={formData.purchaseDate} 
                  onChange={handleTextChange}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm outline-none focus:border-blue-500"
                />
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
            </div>

            <div className={productType !== 'subscription' ? 'col-span-2 grid grid-cols-2 gap-4' : 'col-span-2 grid grid-cols-3 gap-4'}>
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

              {Number(formData.paidAmount) > 0 && (
                <div className="col-span-2 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 flex items-center justify-between text-xs text-blue-700 dark:text-blue-300">
                  <span className="flex items-center gap-1.5 font-medium">
                    🛡️ Recorded Payment: <strong className="font-bold">৳{formData.paidAmount}</strong>
                  </span>
                  <span className="font-medium">
                    Remaining Due: <strong className={Number(formData.dueAmount) > 0 ? "text-rose-600 dark:text-rose-400 font-bold" : "text-emerald-600 dark:text-emerald-400 font-bold"}>৳{formData.dueAmount}</strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-semibold text-gray-600 hover:bg-gray-100 dark:hover:bg-slate-800 dark:text-gray-300 transition-colors">Cancel</button>
            <button type="submit" disabled={isSaving} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-md shadow-blue-500/20">
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
