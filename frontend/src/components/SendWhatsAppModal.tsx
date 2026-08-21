import React, { useState, useEffect } from 'react';
import { X, Send, Eye, FileText, Clock, AlertTriangle, CheckCircle2, Smartphone, Sparkles, MessageSquare, Copy, Check } from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

const formatWhatsAppLink = (phoneStr: string, message: string = '') => {
  let cleaned = (phoneStr || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('01')) {
    cleaned = '88' + cleaned;
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }
  return `https://wa.me/${cleaned}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
};

export type WhatsAppTemplateType = 'invoice' | 'reminder' | 'due' | 'custom';

interface SendWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: any;
  product: any;
  currency?: string;
}

export const SendWhatsAppModal: React.FC<SendWhatsAppModalProps> = ({
  isOpen,
  onClose,
  customer,
  product,
  currency = '৳',
}) => {
  if (!isOpen || !product || !customer) return null;

  const totalAmount = Number(product.amount || product.total_amount || 0);
  const paidAmount = Number(product.paidAmount || product.paid_amount || 0);
  const dueAmount = Number(product.dueAmount || product.due_amount || 0);
  const isDue = dueAmount > 0;
  const isExpiring = product.status === 'EXPIRED' || product.status === 'DUE SOON' || product.productStatus === 'DUE SOON';

  const initialTemplate: WhatsAppTemplateType = isDue ? 'due' : (isExpiring ? 'reminder' : 'invoice');

  const customerPhones = Array.isArray(customer.phones)
    ? customer.phones
    : (customer.phone ? [customer.phone] : []);
  const defaultPhone = customerPhones[0] || '';

  const [selectedPhone, setSelectedPhone] = useState(defaultPhone);
  const [templateType, setTemplateType] = useState<WhatsAppTemplateType>(initialTemplate);
  const [messageBody, setMessageBody] = useState('');
  const [sendAsPdf, setSendAsPdf] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchWithAuth('/api/company-settings')
      .then(res => res.json())
      .then(data => setCompanySettings(data))
      .catch(() => {});
  }, []);

  const invNumber = product.id
    ? (String(product.id).startsWith('INV-') ? String(product.id) : `INV-${String(product.id).replace(/^(sub-|ord-|#ORD-?|#SUB-?)/i, '')}`)
    : 'INV-OFFICIAL';

  const productDate = product.activationDate || product.date || product.purchaseDate || new Date().toISOString().split('T')[0];
  const renewalDate = product.renewalDate || product.expireDate || product.expiry_date || 'N/A';
  const diffDays = product.renewalDate
    ? Math.ceil((new Date(product.renewalDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const baseOrigin = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
    ? 'https://crm.msdigitalstore.com'
    : window.location.origin;

  const invoiceLink = `${baseOrigin}/invoice/${product.share_token || product.id}`;
  const companyName = companySettings?.company_name || 'MS Digital Store';
  const companyPhone = companySettings?.company_phone || '+88 01889560141';
  const paymentNotice = companySettings?.due_payment_notice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।';
  const accountEmail = product.assignedEmail || product.assigned_email || customer.emails?.[0] || 'N/A';

  // Default WhatsApp Message Templates
  const DEFAULT_WA_INVOICE_TPL = `🧾 *OFFICIAL INVOICE RECEIPT*
*{company_name}*

Dear *{customer_name}*,
Thank you for your order! Your digital subscription is active.

📌 *Invoice Summary:*
• Invoice No: *{invoice_number}*
• Product: *{product_name}*
• Issue Date: {purchase_date}
• Payment Status: *{payment_status}*
• Total Price: {currency}{total_amount}
• Paid Amount: {currency}{paid_amount}
{due_line}• Account Email: *{account_email}*

🔗 *View Official Invoice:*
{invoice_url}

Need assistance? Reply to this WhatsApp or call {company_phone}.
Thank you for choosing *{company_name}*!`;

  const DEFAULT_WA_REMINDER_TPL = `⏰ *URGENT: SUBSCRIPTION EXPIRING SOON*
*{company_name}*

Hello *{customer_name}*,
Your digital subscription for *{product_name}* is expiring soon!

⏳ *Renewal Details:*
• Product: *{product_name}*
• Renewal / Expiry Date: *{expire_date}* ({days_left} remaining)
• Invoice Reference: *{invoice_number}*

To prevent any service disruption or downtime, please complete your renewal.

🔗 *View & Renew Invoice:*
{invoice_url}

Thank you,
*{company_name}*`;

  const DEFAULT_WA_DUE_TPL = `⚠️ *OFFICIAL PAYMENT DUE NOTICE*
*{company_name}*

Hello *{customer_name}*,
This is a gentle payment reminder regarding your pending balance for *{product_name}*.

💰 *Due Breakdown:*
• Invoice No: *{invoice_number}*
• Service: *{product_name}*
• Total Amount: {currency}{total_amount}
• Paid Amount: {currency}{paid_amount}
• 🔴 *Pending Due:* *{currency}{due_amount}*
• Due Date: {expire_date}

💳 *Payment Instructions:*
{payment_notice}

🔗 *Online Invoice Receipt:*
{invoice_url}

Please clear the due payment at your earliest convenience to keep your account active.
Thank you!`;

  const generateMessageText = (type: WhatsAppTemplateType) => {
    let raw = '';
    if (type === 'invoice') {
      raw = companySettings?.whatsapp_invoice_template || DEFAULT_WA_INVOICE_TPL;
    } else if (type === 'reminder') {
      raw = companySettings?.whatsapp_reminder_template || DEFAULT_WA_REMINDER_TPL;
    } else if (type === 'due') {
      raw = companySettings?.whatsapp_due_template || DEFAULT_WA_DUE_TPL;
    } else {
      raw = `Hello *{customer_name}*,\n\nThis is regarding your *{product_name}* subscription with *{company_name}*.\n\n🔗 Invoice: {invoice_url}\n\nThank you!`;
    }

    const paymentStatusStr = dueAmount === 0 && totalAmount > 0
      ? 'PAID'
      : (paidAmount > 0 ? 'PARTIALLY PAID' : 'UNPAID');

    const dueLine = dueAmount > 0 ? `• Due Amount: *${currency}${dueAmount.toLocaleString()}*\n` : '';

    return raw
      .replace(/{customer_name}/g, customer.name || 'Valued Customer')
      .replace(/{product_name}/g, product.name || product.service || 'Digital Subscription')
      .replace(/{invoice_number}/g, invNumber)
      .replace(/{purchase_date}/g, productDate)
      .replace(/{expire_date}/g, renewalDate)
      .replace(/{days_left}/g, diffDays > 0 ? `${diffDays} days` : 'Expired')
      .replace(/{payment_status}/g, paymentStatusStr)
      .replace(/{currency}/g, currency)
      .replace(/{total_amount}/g, totalAmount.toLocaleString())
      .replace(/{paid_amount}/g, paidAmount.toLocaleString())
      .replace(/{due_amount}/g, dueAmount.toLocaleString())
      .replace(/{due_line}/g, dueLine)
      .replace(/{invoice_url}/g, invoiceLink)
      .replace(/{account_email}/g, accountEmail)
      .replace(/{payment_notice}/g, paymentNotice)
      .replace(/{company_name}/g, companyName)
      .replace(/{company_phone}/g, companyPhone);
  };

  useEffect(() => {
    setSelectedPhone(defaultPhone);
    setTemplateType(initialTemplate);
    setMessageBody(generateMessageText(initialTemplate));
  }, [product, customer, defaultPhone, initialTemplate]);

  const handleTemplateChange = (type: WhatsAppTemplateType) => {
    setTemplateType(type);
    setMessageBody(generateMessageText(type));
  };

  const handleSendViaCrm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPhone || !selectedPhone.trim()) {
      setErrorMessage('Please enter a valid recipient phone number.');
      return;
    }
    if (!messageBody.trim()) {
      setErrorMessage('Message content cannot be empty.');
      return;
    }

    setIsSending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let res;
      if (sendAsPdf) {
        res = await fetchWithAuth('/api/whatsapp/send-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: selectedPhone.trim(),
            caption: messageBody,
            invoice: {
              id: product.id,
              invoiceNumber: invNumber,
              customerName: customer.name,
              customerPhone: selectedPhone,
              customerEmail: customer.emails?.[0],
              customerAddress: customer.address,
              service: product.name,
              total: totalAmount,
              paidAmount: paidAmount,
              dueAmount: dueAmount,
              status: product.status || (dueAmount > 0 ? 'DUE' : 'PAID'),
              createdAt: productDate,
              dueDate: renewalDate,
              items: [
                {
                  name: product.name,
                  details: product.details || product.description || `Assigned Account: ${accountEmail}`,
                  price: totalAmount,
                  qty: 1,
                  duration: product.duration || '1 Year'
                }
              ]
            },
            companySettings
          }),
        });
      } else {
        res = await fetchWithAuth('/api/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: selectedPhone.trim(),
            message: messageBody,
            recipientName: customer.name || 'Customer',
          }),
        });
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMessage(`✅ WhatsApp message ${sendAsPdf ? 'with A4 PDF Invoice ' : ''}delivered to ${selectedPhone}!`);
        setTimeout(() => {
          onClose();
        }, 1800);
      } else {
        setErrorMessage(data.error || 'Failed to send message. Please ensure WhatsApp is connected.');
      }
    } catch (err: any) {
      setErrorMessage(`Network Error: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenWebWhatsApp = () => {
    if (!selectedPhone) {
      alert('Please enter a phone number first.');
      return;
    }
    const url = formatWhatsAppLink(selectedPhone, messageBody);
    window.open(url, '_blank');
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(messageBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        
        {/* Header Banner */}
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md text-white flex items-center justify-center shadow-md">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>Send WhatsApp to Customer</span>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] uppercase tracking-wider font-extrabold">
                  {templateType}
                </span>
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                {customer.name} &bull; {product.name || product.service} &bull; #{invNumber}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 2 Columns on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
          
          {/* Left Column: Form & Editor */}
          <div className="lg:col-span-7 p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-gray-100 dark:border-slate-800">
            
            {/* Template Selector Tabs */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Select WhatsApp Template
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleTemplateChange('invoice')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    templateType === 'invoice'
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Invoice Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTemplateChange('reminder')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    templateType === 'reminder'
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Renewal Alert</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTemplateChange('due')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    templateType === 'due'
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Due Notice</span>
                </button>
              </div>
            </div>

            {/* Recipient Phone */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Recipient WhatsApp Phone <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={selectedPhone}
                onChange={(e) => setSelectedPhone(e.target.value)}
                placeholder="01889560141 or +8801889560141"
                className="w-full bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-gray-900 dark:text-white font-mono font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            {/* Toolbar: Variable Chips & Formatting */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1 bg-gray-50 dark:bg-slate-800/60 p-2 rounded-xl border border-gray-200 dark:border-slate-700">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase mr-1">Insert:</span>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' {customer_name}')}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-200 cursor-pointer"
                  >
                    + Name
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' {product_name}')}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-200 cursor-pointer"
                  >
                    + Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' {due_amount}')}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 hover:bg-rose-200 cursor-pointer"
                  >
                    + Due
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' {expire_date}')}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                  >
                    + Expire
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ` ${invoiceLink}`)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 cursor-pointer"
                  >
                    + Invoice Link
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' *bold text* ')}
                    className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 cursor-pointer"
                    title="Bold"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' _italic text_ ')}
                    className="w-5 h-5 rounded flex items-center justify-center text-[10px] italic font-serif bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 cursor-pointer"
                    title="Italic"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' ~strikethrough~ ')}
                    className="w-5 h-5 rounded flex items-center justify-center text-[10px] line-through bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 cursor-pointer"
                    title="Strike"
                  >
                    S
                  </button>
                </div>
              </div>

              <textarea
                rows={7}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Type your WhatsApp message..."
                className="w-full bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-2xl p-3 text-xs text-gray-900 dark:text-white font-sans leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500"
              />

              {/* PDF Document Attachment Option */}
              <label className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-blue-50/60 to-indigo-50/40 dark:from-blue-950/30 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-800 cursor-pointer hover:border-blue-400 transition-colors">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-blue-950 dark:text-blue-200 flex items-center gap-1.5">
                      <span>Attach Official A4 PDF Invoice (A4 সাইজ ইনভয়েস PDF যুক্ত করুন)</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-600 text-white uppercase font-black">A4 PDF</span>
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      CRM will automatically generate and attach the official vector A4 PDF file with your logo & company details.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sendAsPdf}
                  onChange={(e) => setSendAsPdf(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
              </label>
            </div>

            {/* Status alerts */}
            {successMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={handleOpenWebWhatsApp}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-500" /> Open in WhatsApp Web
              </button>

              <button
                type="button"
                onClick={handleSendViaCrm}
                disabled={isSending}
                className="px-6 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {isSending ? 'Sending via WhatsApp...' : '🚀 1-Click Send (CRM)'}
              </button>
            </div>
          </div>

          {/* Right Column: Real-time Live WhatsApp Chat Bubble Preview */}
          <div className="lg:col-span-5 p-5 bg-slate-50 dark:bg-slate-950 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-500" /> WhatsApp Live Preview
              </h4>
              <button
                onClick={copyToClipboard}
                className="text-[11px] font-bold text-gray-500 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* WhatsApp Chat View Mockup */}
            <div className="flex-1 bg-[#efeae2] dark:bg-[#0b141a] rounded-2xl p-3 sm:p-4 border border-gray-200 dark:border-slate-800 flex flex-col justify-end min-h-[340px] relative overflow-hidden shadow-inner">
              {/* WhatsApp background pattern feel */}
              <div className="bg-white dark:bg-[#005c4b] text-gray-900 dark:text-white p-3 rounded-2xl rounded-tr-xs shadow-md max-w-[95%] self-end space-y-1.5 border border-emerald-600/10 animate-in fade-in duration-150">
                <p className="text-[11.5px] leading-relaxed whitespace-pre-wrap font-sans break-words select-text">
                  {messageBody || 'Select a template or type a message...'}
                </p>
                <div className="flex items-center justify-end gap-1 text-[9px] text-gray-400 dark:text-emerald-200/70">
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <CheckCircle2 className="w-3 h-3 text-blue-500" />
                </div>
              </div>
            </div>

            <div className="mt-3 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-700 dark:text-blue-300">
              💡 <strong>Instant Delivery:</strong> Message will be sent directly through the CRM WhatsApp background engine to <strong>{selectedPhone || 'customer'}</strong>.
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
