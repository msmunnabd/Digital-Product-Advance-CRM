import React, { useState, useEffect } from 'react';
import { X, Mail, Send, Eye, FileText, Clock, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

export type EmailTemplateType = 'invoice' | 'reminder' | 'due';

interface SendEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: any;
  product: any;
  currency?: string;
}

export const SendEmailModal: React.FC<SendEmailModalProps> = ({
  isOpen,
  onClose,
  customer,
  product,
  currency = '৳',
}) => {
  if (!isOpen || !product || !customer) return null;

  // Compute smart initial template
  const isDue = Number(product.dueAmount || product.due_amount || 0) > 0;
  const isExpiring = product.status === 'EXPIRED' || product.status === 'DUE SOON' || product.productStatus === 'DUE SOON';
  
  const initialTemplate: EmailTemplateType = isDue ? 'due' : (isExpiring ? 'reminder' : 'invoice');

  const customerEmails = Array.isArray(customer.emails) ? customer.emails : (customer.email ? [customer.email] : []);
  const defaultEmail = customerEmails[0] || '';

  const [selectedEmail, setSelectedEmail] = useState(defaultEmail);
  const [templateType, setTemplateType] = useState<EmailTemplateType>(initialTemplate);
  const [customSubject, setCustomSubject] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [renderedPreviewHtml, setRenderedPreviewHtml] = useState('');
  const [companySettings, setCompanySettings] = useState<any>(null);

  useEffect(() => {
    setSelectedEmail(defaultEmail);
    setTemplateType(isDue ? 'due' : (isExpiring ? 'reminder' : 'invoice'));
  }, [product, customer, defaultEmail, isDue, isExpiring]);

  useEffect(() => {
    fetchWithAuth('/api/company-settings')
      .then(res => res.json())
      .then(data => setCompanySettings(data))
      .catch(err => console.error('Error fetching settings:', err));
  }, []);

  const totalAmount = Number(product.amount || 0);
  const paidAmount = Number(product.paidAmount || product.paid_amount || 0);
  const dueAmount = Number(product.dueAmount || product.due_amount || 0);
  const invNumber = product.id.startsWith('INV-') 
    ? product.id 
    : `INV-${product.id.replace(/^(sub-|ord-|#ORD-?|#SUB-?)/i, '')}`;

  const productDate = product.activationDate || product.date 
    ? new Date(product.activationDate || product.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) 
    : 'N/A';
  const renewalDate = product.renewalDate || product.expireDate 
    ? new Date(product.renewalDate || product.expireDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) 
    : 'N/A';

  const defaultSubject = templateType === 'invoice'
    ? `Invoice ${invNumber} - ${product.name || product.service} | ${companySettings?.company_name || 'MS Digital Store'}`
    : templateType === 'reminder'
    ? `⏰ Urgent Renewal Reminder: ${product.name || product.service} | ${companySettings?.company_name || 'MS Digital Store'}`
    : `⚠️ Due Payment Notice (Due: ${currency}${dueAmount.toLocaleString()}): ${product.name || product.service} | ${companySettings?.company_name || 'MS Digital Store'}`;

  const generateEmailHtml = (type: EmailTemplateType) => {
    if (!companySettings) return '<p>Loading template...</p>';

    let template = '';
    if (type === 'invoice') {
      template = companySettings.invoice_email_template || '';
    } else if (type === 'reminder') {
      template = companySettings.reminder_email_template || '';
    } else {
      template = companySettings.due_email_template || '';
    }

    const baseOrigin = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
      ? (companySettings.website || 'https://msdigitalstore.com')
      : window.location.origin;
    const invoiceLink = `${baseOrigin}/invoice/${product.share_token || product.id}`;
    const amountStr = `${currency}${totalAmount.toLocaleString()}`;
    const paidStr = `${currency}${paidAmount.toLocaleString()}`;
    const dueStr = `${currency}${dueAmount.toLocaleString()}`;
    const accountDetails = product.accountDetails || product.assignedEmail || (product.supplierName ? `Supplier: ${product.supplierName}` : '') || 'Standard Provisioned Account';
    const paymentStatusStr = dueAmount === 0 && totalAmount > 0
      ? 'PAID'
      : (paidAmount > 0 ? 'PARTIAL' : 'UNPAID');

    const websiteUrl = companySettings.website_url || companySettings.website || 'https://msdigitalstore.com';
    const companyTagline = companySettings.company_tagline || 'Your Trusted Digital Solutions Partner';
    const companyAddress = companySettings.company_address || 'Dhaka, Bangladesh';
    const currentYear = new Date().getFullYear().toString();

    return template
      .replace(/\[Customer Name\]/g, customer.name || 'Valued Customer')
      .replace(/\[Product Name\]/g, product.name || product.service || 'Digital Subscription')
      .replace(/\[Invoice Number\]/g, invNumber)
      .replace(/\[Date\]/g, productDate)
      .replace(/\[Purchase Date\]/g, productDate)
      .replace(/\[Due Date\]/g, renewalDate)
      .replace(/\[Renewal Date\]/g, renewalDate)
      .replace(/\[Payment Status\]/g, paymentStatusStr)
      .replace(/\[Amount\]/g, amountStr)
      .replace(/\[Paid Amount\]/g, paidStr)
      .replace(/\[Due Amount\]/g, dueStr)
      .replace(/\[Invoice Link\]/g, invoiceLink)
      .replace(/\[Account Details\]/g, accountDetails)
      .replace(/\[Payment Notice\]/g, companySettings.due_payment_notice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।')
      .replace(/\[Company Name\]/g, companySettings.company_name || 'MS Digital Store')
      .replace(/\[Company Tagline\]/g, companyTagline)
      .replace(/\[Company Address\]/g, companyAddress)
      .replace(/\[Company Phone\]/g, companySettings.company_phone || '+88 01889560141')
      .replace(/\[WhatsApp Number\]/g, companySettings.whatsapp_number || '01889560141')
      .replace(/\[Website URL\]/g, websiteUrl)
      .replace(/\[Website\]/g, websiteUrl)
      .replace(/\[Current Year\]/g, currentYear)
      .replace(/\[Year\]/g, currentYear);
  };

  const handleOpenPreview = () => {
    const html = generateEmailHtml(templateType);
    setRenderedPreviewHtml(html);
    setIsPreviewOpen(true);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmail || !selectedEmail.trim()) {
      alert('Please enter a valid recipient email address.');
      return;
    }

    setIsSending(true);
    try {
      const htmlContent = generateEmailHtml(templateType);
      const subject = customSubject.trim() || defaultSubject;

      const baseOrigin = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
        ? (companySettings?.website_url || companySettings?.website || 'https://msdigitalstore.com')
        : window.location.origin;
      const invoiceLink = `${baseOrigin}/invoice/${product.share_token || product.id}`;
      const websiteUrl = companySettings?.website_url || companySettings?.website || 'https://msdigitalstore.com';

      const paymentStatusStr = dueAmount === 0 && totalAmount > 0
        ? 'PAID'
        : (paidAmount > 0 ? 'PARTIAL' : 'UNPAID');

      const plainText = `Hello ${customer.name},\nHere is your ${templateType === 'invoice' ? 'official invoice receipt' : templateType === 'reminder' ? 'renewal reminder' : 'due payment notice'} for ${product.name || product.service}.\nInvoice #: ${invNumber}\nPayment Status: ${paymentStatusStr}\nTotal Price: ${currency}${totalAmount} | Paid: ${currency}${paidAmount} | Due: ${currency}${dueAmount}\nView & Pay Online: ${invoiceLink}\n\nWebsite: ${websiteUrl}\nWhatsApp: ${companySettings?.whatsapp_number || '01889560141'}\nPhone: ${companySettings?.company_phone || '+88 01889560141'}\n\nThank you,\n${companySettings?.company_name || 'MS Digital Store'}`;

      const res = await fetchWithAuth('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedEmail.trim(),
          subject,
          html: htmlContent,
          text: plainText
        })
      });

      const data = await res.json();
      if (res.ok) {
        alert(`✅ Email sent successfully to ${selectedEmail}!`);
        onClose();
      } else {
        alert(`❌ Failed to send email: ${data.error || 'Server error'}`);
      }
    } catch (err: any) {
      alert(`Error sending email: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div 
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      >
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
          
          {/* Header */}
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-50/50 via-white to-gray-50/50 dark:from-slate-800/60 dark:to-slate-900">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Send Email to Customer</h3>
                <p className="text-xs text-gray-500 font-medium">{customer.name} &bull; #{invNumber}</p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSendEmail} className="p-6 space-y-5 overflow-y-auto flex-1">
            
            {/* Product Summary Mini Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between text-xs">
              <div>
                <span className="text-gray-400 uppercase tracking-wider text-[10px] font-bold block">Product / Service</span>
                <span className="font-bold text-gray-900 dark:text-white text-sm">{product.name || product.service}</span>
              </div>
              <div className="text-right">
                <span className="text-gray-400 uppercase tracking-wider text-[10px] font-bold block">Payment Breakdown</span>
                <div className="flex items-center gap-2 font-mono font-semibold">
                  <span className="text-gray-600 dark:text-gray-300">Total: {currency}{totalAmount}</span>
                  <span className="text-emerald-600">Paid: {currency}{paidAmount}</span>
                  <span className={dueAmount > 0 ? "text-rose-600 font-bold" : "text-gray-400"}>Due: {currency}{dueAmount}</span>
                </div>
              </div>
            </div>

            {/* Recipient Email Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center justify-between">
                <span>Recipient Email Address</span>
                {customerEmails.length > 1 && (
                  <span className="text-[11px] text-blue-600 font-normal">
                    ({customerEmails.length} emails recorded)
                  </span>
                )}
              </label>
              
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="customer@example.com"
                  value={selectedEmail}
                  onChange={(e) => setSelectedEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm text-gray-900 dark:text-white font-medium outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
                />
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              {/* Multiple Emails Pill Selection */}
              {customerEmails.length > 1 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {customerEmails.map((em: string, idx: number) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setSelectedEmail(em)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-medium transition-all ${
                        selectedEmail === em
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                      }`}
                    >
                      {em} {idx === 0 && '(Primary)'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Template Selection Radio Cards (3 Templates) */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Select Email Template Format
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                
                {/* 1. Invoice Delivery Template */}
                <div 
                  onClick={() => setTemplateType('invoice')}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                    templateType === 'invoice'
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100 shadow-sm'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-600 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      {templateType === 'invoice' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="font-bold text-xs">Invoice Delivery</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      Official invoice receipt & download link.
                    </p>
                  </div>
                  <span className="mt-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 w-fit">
                    Standard
                  </span>
                </div>

                {/* 2. Expiry & Renewal Reminder */}
                <div 
                  onClick={() => setTemplateType('reminder')}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                    templateType === 'reminder'
                      ? 'border-rose-600 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100 shadow-sm'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </div>
                      {templateType === 'reminder' && <CheckCircle2 className="w-4 h-4 text-rose-600" />}
                    </div>
                    <p className="font-bold text-xs">Renewal Reminder</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      Urgent notice for expiring subscriptions.
                    </p>
                  </div>
                  <span className="mt-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 w-fit">
                    Urgent
                  </span>
                </div>

                {/* 3. Due Payment Notice */}
                <div 
                  onClick={() => setTemplateType('due')}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                    templateType === 'due'
                      ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/30 text-orange-900 dark:text-orange-100 shadow-sm'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-900/60 text-orange-600 flex items-center justify-center">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      {templateType === 'due' && <CheckCircle2 className="w-4 h-4 text-orange-600" />}
                    </div>
                    <p className="font-bold text-xs">Due Notice</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      Pending balance with payment instructions.
                    </p>
                  </div>
                  <span className="mt-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 w-fit">
                    Due Alert
                  </span>
                </div>

              </div>
            </div>

            {/* Subject Line */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Email Subject
                </label>
                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-bold flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview Rendered HTML
                </button>
              </div>
              <input
                type="text"
                placeholder={defaultSubject}
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                className="w-full px-3.5 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-medium outline-none focus:border-blue-500"
              />
              <p className="text-[11px] text-gray-400 mt-1 truncate">
                Default: {defaultSubject}
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSending}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isSending ? (
                  <>Sending Email...</>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send {templateType === 'invoice' ? 'Invoice' : templateType === 'reminder' ? 'Reminder' : 'Due Notice'}</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>

      {/* HTML PREVIEW MODAL */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-gray-200 dark:border-slate-800">
            <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-800/60">
              <div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-blue-600" />
                  <span>Live Rendered Email Preview</span>
                </h4>
                <p className="text-[11px] text-gray-500">To: {selectedEmail}</p>
              </div>
              <button 
                onClick={() => setIsPreviewOpen(false)} 
                className="text-gray-400 hover:text-gray-900 dark:hover:text-white p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-100 dark:bg-slate-950 flex-1 flex justify-center">
              <div 
                dangerouslySetInnerHTML={{ __html: renderedPreviewHtml }} 
                className="w-full max-w-xl shadow-xl rounded-2xl overflow-hidden bg-white" 
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
