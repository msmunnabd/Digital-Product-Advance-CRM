import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Eye,
  Edit,
  Trash2,
  Link as LinkIcon,
  Plus,
  X,
  Upload,
  Loader2,
  Search,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Bot,
  Tag,
  FileText,
  ExternalLink,
  ShieldCheck,
  Check
} from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

interface ProductCatalogViewProps {
  onProductsChange?: () => void;
}

export const ProductCatalogView: React.FC<ProductCatalogViewProps> = ({ onProductsChange }) => {
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Add form states
  const [newProductName, setNewProductName] = useState('');
  const [newProductType, setNewProductType] = useState('Subscription');
  const [newProductImage, setNewProductImage] = useState('');
  const [newProductLink, setNewProductLink] = useState('');
  const [newHighlights, setNewHighlights] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newBotActive, setNewBotActive] = useState(true);

  const [isAdding, setIsAdding] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewingProduct, setViewingProduct] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetchWithAuth('/api/products');
      const data = await res.json();
      if (Array.isArray(data)) {
        setProducts(data);
      }
    } catch (err) {
      console.error('Failed to fetch products', err);
      showToast('Failed to load products from server', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    setIsUploading(true);
    try {
      const res = await fetchWithAuth('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.url) {
        if (isEdit && editingProduct) {
          setEditingProduct({ ...editingProduct, image_url: data.url });
        } else {
          setNewProductImage(data.url);
        }
        showToast('Image uploaded successfully!');
      } else {
        throw new Error('No URL returned');
      }
    } catch (err) {
      console.error('Upload error', err);
      showToast('Image upload failed', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProductName.trim();
    if (!trimmedName) {
      showToast('Please enter a product name', 'error');
      return;
    }

    setIsAdding(true);
    try {
      const res = await fetchWithAuth('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'PROD-' + Date.now(),
          name: trimmedName,
          type: newProductType,
          image_url: newProductImage.trim() || null,
          product_link: newProductLink.trim() || null,
          highlights: newHighlights.trim() || null,
          keywords: newKeywords.trim() || null,
          is_active_for_bot: newBotActive ? 1 : 0
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Server error' }));
        throw new Error(errData.error || 'Failed to add product');
      }

      await fetchProducts();
      if (onProductsChange) onProductsChange();
      
      setNewProductName('');
      setNewProductImage('');
      setNewProductLink('');
      setNewHighlights('');
      setNewKeywords('');
      setNewBotActive(true);
      setNewProductType('Subscription');
      showToast(`Product "${trimmedName}" added successfully!`);
    } catch (err: any) {
      console.error('Failed to add product', err);
      showToast(err.message || 'Failed to add product', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const res = await fetchWithAuth(`/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingProduct.name,
          type: editingProduct.type,
          image_url: editingProduct.image_url || null,
          product_link: editingProduct.product_link || null,
          highlights: editingProduct.highlights || null,
          keywords: editingProduct.keywords || null,
          is_active_for_bot: editingProduct.is_active_for_bot !== 0 ? 1 : 0
        })
      });
      if (!res.ok) throw new Error('Failed to update product');
      
      await fetchProducts();
      if (onProductsChange) onProductsChange();
      setEditingProduct(null);
      showToast('Product updated successfully!');
    } catch (err: any) {
      console.error('Failed to update product', err);
      showToast(err.message || 'Failed to update product', 'error');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      const res = await fetchWithAuth(`/api/products/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setProducts(products.filter(p => p.id !== id));
      if (onProductsChange) onProductsChange();
      showToast(`Product "${name}" deleted`);
    } catch (err: any) {
      console.error('Failed to delete product', err);
      showToast('Failed to delete product', 'error');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.type && p.type.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.keywords && p.keywords.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-4 sm:p-6 max-w-[1600px] mx-auto animate-in fade-in duration-200 space-y-6">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-2 duration-200 ${
          toastMessage.type === 'success' ? 'bg-emerald-900 text-emerald-100 border border-emerald-700' : 'bg-rose-900 text-rose-100 border border-rose-700'
        }`}>
          {toastMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <Box className="w-7 h-7 text-emerald-500" />
              Master Product Catalog
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Manage your products, direct website buy links, and AI Chatbot knowledge base seamlessly.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-bold text-xs">
              {products.length} Products Total
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 font-bold text-xs flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" />
              {products.filter(p => p.is_active_for_bot !== 0).length} Bot Active
            </span>
          </div>
        </div>
      </div>

      {/* Add New Product Form Card */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Add New Product to Catalog</h2>
          </div>
          <span className="text-[11px] text-gray-400">Used for Invoices & AI Chatbot Knowledge</span>
        </div>

        <form onSubmit={handleAddProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            
            {/* Product Name */}
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Product Name <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text" 
                required
                value={newProductName} 
                onChange={e => setNewProductName(e.target.value)} 
                placeholder="e.g. Google AI Pro, Canva Pro, ChatGPT Plus" 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-semibold" 
              />
            </div>

            {/* Type */}
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select 
                value={newProductType} 
                onChange={e => setNewProductType(e.target.value)} 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 transition-all font-semibold"
              >
                <option value="Subscription">Subscription</option>
                <option value="One-Time">One-Time Order</option>
              </select>
            </div>

            {/* Image / Icon with File Upload & URL */}
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Image / Icon (URL or Upload)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={newProductImage} 
                  onChange={e => setNewProductImage(e.target.value)} 
                  placeholder="https://... or upload image" 
                  className="flex-1 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 transition-all" 
                />
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={(e) => handleFileUpload(e, false)} 
                  accept="image/*" 
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="px-3 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-gray-200 dark:border-slate-700 shrink-0 cursor-pointer"
                  title="Upload image from computer"
                >
                  {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload</span>
                </button>
              </div>
            </div>

            {/* Direct Website Product Link */}
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Direct Website Order Link <span className="text-emerald-500 font-bold">(Chatbot Push Link)</span>
              </label>
              <input 
                type="text" 
                value={newProductLink} 
                onChange={e => setNewProductLink(e.target.value)} 
                placeholder="https://msdigitalstore.com/product/..." 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 transition-all font-mono" 
              />
            </div>

            {/* Short Highlights (2-3 Bullet Points for AI & Pitch) */}
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Key Feature Highlights <span className="text-gray-400 font-normal">(২-৩ লাইনে মূল ফিচার)</span>
              </label>
              <textarea 
                rows={2}
                value={newHighlights} 
                onChange={e => setNewHighlights(e.target.value)} 
                placeholder="e.g. • Gemini Advanced AI Access • 5TB Google One Cloud Storage • নিজের জিমেইলে এক্টিভেশন" 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 transition-all leading-relaxed" 
              />
            </div>

            {/* Search Keywords & Synonyms */}
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                AI Search Keywords & Aliases <span className="text-gray-400 font-normal">(বিকল্প নাম / কি-ওয়ার্ড)</span>
              </label>
              <textarea 
                rows={2}
                value={newKeywords} 
                onChange={e => setNewKeywords(e.target.value)} 
                placeholder="e.g. google ai, gemini, জেমিনাই, 5tb, google one, drive" 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500 transition-all leading-relaxed font-mono" 
              />
            </div>

            {/* AI Bot Toggle */}
            <div className="sm:col-span-12">
              <label className="flex items-center gap-3 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200 dark:border-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newBotActive}
                  onChange={e => setNewBotActive(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <div>
                  <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5" /> Enable for WhatsApp AI Chatbot
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    When active, Gemini AI will automatically pitch this product with key highlights and your website order link.
                  </p>
                </div>
              </label>
            </div>

          </div>

          <div className="flex justify-end pt-2">
            <button 
              type="submit" 
              disabled={isAdding || isUploading}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl px-6 py-2.5 text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adding Product...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add Product to Catalog</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Search and Table Area */}
        <div className="pt-6 border-t border-gray-100 dark:border-slate-800 space-y-3">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, type or keywords..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-emerald-500"
              />
            </div>
            <span className="text-xs text-gray-400">
              Showing {filteredProducts.length} of {products.length} products
            </span>
          </div>

          <div className="border border-gray-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="p-4 w-16 text-center">Icon</th>
                  <th className="p-4 font-bold text-gray-500 uppercase">Product & Features</th>
                  <th className="p-4 font-bold text-gray-500 uppercase text-center">Type</th>
                  <th className="p-4 font-bold text-gray-500 uppercase text-center">Bot Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredProducts.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 text-center">
                      {p.image_url ? (
                        <img 
                          src={p.image_url.trim()} 
                          alt="" 
                          className="w-10 h-10 rounded-xl object-cover shadow-xs border border-gray-100 dark:border-slate-700 bg-white mx-auto" 
                          onError={(e) => { (e.currentTarget as any).src = 'https://cdn-icons-png.flaticon.com/512/5968/5968705.png'; }}
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-gray-400 border border-gray-200 dark:border-slate-700 mx-auto">
                          <Box className="w-5 h-5"/>
                        </div>
                      )}
                    </td>
                    <td className="p-4 max-w-md">
                      <div className="font-extrabold text-gray-900 dark:text-white text-sm mb-1">{p.name}</div>
                      
                      {p.highlights && (
                        <p className="text-[11px] text-gray-600 dark:text-gray-400 line-clamp-1 mb-1">
                          {p.highlights}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {p.product_link && (
                          <a href={p.product_link.trim()} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 w-fit">
                            <ExternalLink className="w-3 h-3" /> Website Buy Link
                          </a>
                        )}
                        {p.keywords && (
                          <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" /> {p.keywords.substring(0, 30)}...
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border ${
                        p.type === 'none' || p.type === 'One-Time' 
                          ? 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/30 dark:border-amber-800' 
                          : 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/30 dark:border-blue-800'
                      }`}>
                        {p.type === 'none' || p.type === 'One-Time' ? 'One-Time' : 'Subscription'}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border ${
                        p.is_active_for_bot !== 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800'
                          : 'bg-gray-100 text-gray-500 border-gray-200 dark:bg-slate-800 dark:border-slate-700'
                      }`}>
                        <Bot className="w-3 h-3" />
                        {p.is_active_for_bot !== 0 ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setViewingProduct(p)} className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors" title="View Details">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditingProduct(p)} className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/40 transition-colors" title="Edit Product">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteProduct(p.id, p.name)} className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/40 transition-colors" title="Delete Product">
                           <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-gray-500">
                       <div className="flex flex-col items-center justify-center gap-3">
                          <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                             <Box className="w-8 h-8 text-gray-400" />
                          </div>
                          <p className="font-medium">
                            {searchTerm ? `No products matching "${searchTerm}"` : 'No products added yet.'}
                          </p>
                       </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Editing Modal */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 border-b border-gray-100 dark:border-slate-800 pb-4">
              <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
                <Edit className="w-4 h-4 text-blue-500" /> Edit Product Details
              </h3>
              <button onClick={() => setEditingProduct(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700 p-1.5 rounded-lg transition-colors cursor-pointer">
                 <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Product Name</label>
                <input type="text" required value={editingProduct.name} onChange={e => setEditingProduct({...editingProduct, name: e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Type</label>
                <select value={editingProduct.type} onChange={e => setEditingProduct({...editingProduct, type: e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500">
                  <option value="Subscription">Subscription</option>
                  <option value="One-Time">One-Time (None)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Direct Website Order Link</label>
                <input type="text" value={editingProduct.product_link || ''} onChange={e => setEditingProduct({...editingProduct, product_link: e.target.value})} placeholder="https://msdigitalstore.com/product/..." className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500 font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Key Highlights (2-3 Bullet Points)</label>
                <textarea rows={2} value={editingProduct.highlights || ''} onChange={e => setEditingProduct({...editingProduct, highlights: e.target.value})} placeholder="• Gemini Advanced Access • 5TB Cloud Storage" className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">AI Search Keywords & Aliases</label>
                <textarea rows={2} value={editingProduct.keywords || ''} onChange={e => setEditingProduct({...editingProduct, keywords: e.target.value})} placeholder="google ai, gemini, 5tb, drive" className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500 font-mono" />
              </div>
              <label className="flex items-center gap-2 p-2.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.is_active_for_bot !== 0}
                  onChange={e => setEditingProduct({...editingProduct, is_active_for_bot: e.target.checked ? 1 : 0})}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Enable for WhatsApp AI Chatbot</span>
              </label>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Image / Icon (URL or Upload)</label>
                <div className="flex items-center gap-2">
                  <input type="text" value={editingProduct.image_url || ''} onChange={e => setEditingProduct({...editingProduct, image_url: e.target.value})} placeholder="https://..." className="flex-1 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs outline-none focus:border-blue-500" />
                  <input 
                    type="file" 
                    ref={editFileInputRef} 
                    onChange={(e) => handleFileUpload(e, true)} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    disabled={isUploading}
                    className="px-3 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-gray-200 dark:border-slate-700 shrink-0 cursor-pointer"
                  >
                    {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>Upload</span>
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingProduct(null)} className="px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-600/20 cursor-pointer">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Viewing Modal */}
      {viewingProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 space-y-4">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                {viewingProduct.image_url ? (
                  <img src={viewingProduct.image_url} alt="" className="w-12 h-12 rounded-2xl object-cover border" />
                ) : (
                  <div className="w-12 h-12 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-gray-400">
                    <Box className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h3 className="text-base font-extrabold text-gray-900 dark:text-white">{viewingProduct.name}</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                    {viewingProduct.type}
                  </span>
                </div>
              </div>
              <button onClick={() => setViewingProduct(null)} className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {viewingProduct.highlights && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-2xl">
                  <span className="font-bold text-gray-500 block mb-1">Key Feature Highlights:</span>
                  <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{viewingProduct.highlights}</p>
                </div>
              )}

              {viewingProduct.keywords && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-2xl">
                  <span className="font-bold text-gray-500 block mb-1">AI Search Keywords:</span>
                  <p className="font-mono text-gray-700 dark:text-gray-300">{viewingProduct.keywords}</p>
                </div>
              )}

              {viewingProduct.product_link && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 block mb-1">Direct Website Purchase Link:</span>
                  <a href={viewingProduct.product_link} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline font-mono break-all flex items-center gap-1 font-bold">
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" /> {viewingProduct.product_link}
                  </a>
                </div>
              )}
            </div>

            <button onClick={() => setViewingProduct(null)} className="w-full py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl text-xs">
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
