import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Palette, FileText, Layout, Receipt, Settings2, ShieldCheck, RotateCw, Maximize2 } from 'lucide-react';
import { fetchWithAuth } from '../utils/api';

interface InvoiceSettingsViewProps {
  onBack: () => void;
  embedded?: boolean;
  onSettingsUpdated?: () => void;
}

export const InvoiceSettingsView: React.FC<InvoiceSettingsViewProps> = ({ onBack, embedded = false, onSettingsUpdated }) => {
  // Section 1: Header & Branding
  const [companyName, setCompanyName] = useState('');
  const [companyTagline, setCompanyTagline] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoHeight, setLogoHeight] = useState(70);
  const [invoiceTitle, setInvoiceTitle] = useState('INVOICE');
  const [showLogo, setShowLogo] = useState(true);
  const [showTagline, setShowTagline] = useState(true);
  const [showHeaderAddress, setShowHeaderAddress] = useState(true);
  const [showHeaderPhone, setShowHeaderPhone] = useState(true);

  // Section 2: Invoice Content
  const [showBillTo, setShowBillTo] = useState(true);
  const [billToLabel, setBillToLabel] = useState('Bill To');
  const [showPaymentDetails, setShowPaymentDetails] = useState(true);
  const [paymentDetailsLabel, setPaymentDetailsLabel] = useState('Payment Details');
  const [showEmailColumn, setShowEmailColumn] = useState(true);
  const [showInvoiceDate, setShowInvoiceDate] = useState(true);
  const [showDueDate, setShowDueDate] = useState(true);
  const [showItemDescription, setShowItemDescription] = useState(true);
  const [showWarrantyColumn, setShowWarrantyColumn] = useState(true);
  const [warrantyLabel, setWarrantyLabel] = useState('Warranty');

  // Section 3: Totals & Signature
  const [showDiscountRow, setShowDiscountRow] = useState(true);
  const [showTaxRow, setShowTaxRow] = useState(true);
  const [showSignature, setShowSignature] = useState(true);
  const [signatureUrl, setSignatureUrl] = useState('');

  // Section 3.5: Dynamic Payment Seals / Stamps
  const [stampPaidUrl, setStampPaidUrl] = useState('');
  const [stampPartialUrl, setStampPartialUrl] = useState('');
  const [stampUnpaidUrl, setStampUnpaidUrl] = useState('');
  const [stampRotation, setStampRotation] = useState(-5);
  const [stampSize, setStampSize] = useState(110);

  // Section 4: Footer & Extras
  const [showQrCode, setShowQrCode] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [showSocialLinks, setShowSocialLinks] = useState(true);
  const [footerText, setFooterText] = useState('');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [duePaymentNotice, setDuePaymentNotice] = useState('বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  // Section 5: Theme & Style
  const [themeColor, setThemeColor] = useState('#2563eb');
  const [currency, setCurrency] = useState('৳');

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchWithAuth('/api/company-settings')
      .then(res => res.json())
      .then(data => {
        if (data.company_name !== undefined) setCompanyName(data.company_name);
        if (data.company_tagline !== undefined) setCompanyTagline(data.company_tagline);
        if (data.company_address !== undefined) setCompanyAddress(data.company_address);
        if (data.company_phone !== undefined) setCompanyPhone(data.company_phone);
        if (data.logo_url !== undefined) setLogoUrl(data.logo_url);
        if (data.logo_height !== undefined) setLogoHeight(Number(data.logo_height) || 70);
        if (data.invoice_title !== undefined) setInvoiceTitle(data.invoice_title);
        if (data.show_logo !== undefined) setShowLogo(!!data.show_logo);
        if (data.show_tagline !== undefined) setShowTagline(!!data.show_tagline);
        if (data.show_header_address !== undefined) setShowHeaderAddress(!!data.show_header_address);
        if (data.show_header_phone !== undefined) setShowHeaderPhone(!!data.show_header_phone);

        if (data.show_bill_to !== undefined) setShowBillTo(!!data.show_bill_to);
        if (data.bill_to_label !== undefined) setBillToLabel(data.bill_to_label);
        if (data.show_payment_details !== undefined) setShowPaymentDetails(!!data.show_payment_details);
        if (data.payment_details_label !== undefined) setPaymentDetailsLabel(data.payment_details_label);
        if (data.show_email_column !== undefined) setShowEmailColumn(!!data.show_email_column);
        if (data.show_invoice_date !== undefined) setShowInvoiceDate(!!data.show_invoice_date);
        if (data.show_due_date !== undefined) setShowDueDate(!!data.show_due_date);
        if (data.show_item_description !== undefined) setShowItemDescription(!!data.show_item_description);
        if (data.show_warranty_column !== undefined) setShowWarrantyColumn(!!data.show_warranty_column);
        if (data.warranty_label !== undefined) setWarrantyLabel(data.warranty_label);

        if (data.show_discount_row !== undefined) setShowDiscountRow(!!data.show_discount_row);
        if (data.show_tax_row !== undefined) setShowTaxRow(!!data.show_tax_row);
        if (data.show_signature !== undefined) setShowSignature(!!data.show_signature);
        if (data.signature_url !== undefined) setSignatureUrl(data.signature_url);

        if (data.stamp_paid_url !== undefined) setStampPaidUrl(data.stamp_paid_url || '');
        if (data.stamp_partial_url !== undefined) setStampPartialUrl(data.stamp_partial_url || '');
        if (data.stamp_unpaid_url !== undefined) setStampUnpaidUrl(data.stamp_unpaid_url || '');
        if (data.stamp_rotation !== undefined && data.stamp_rotation !== null) setStampRotation(Number(data.stamp_rotation));
        if (data.stamp_size !== undefined && data.stamp_size !== null) setStampSize(Number(data.stamp_size));

        if (data.show_qr_code !== undefined) setShowQrCode(!!data.show_qr_code);
        if (data.show_watermark !== undefined) setShowWatermark(!!data.show_watermark);
        if (data.show_social_links !== undefined) setShowSocialLinks(!!data.show_social_links);
        if (data.footer_text !== undefined) setFooterText(data.footer_text);
        if (data.invoice_notes !== undefined) setInvoiceNotes(data.invoice_notes);
        if (data.bank_details !== undefined) setBankDetails(data.bank_details);
        if (data.due_payment_notice !== undefined) setDuePaymentNotice(data.due_payment_notice);
        
        if (data.facebook_url !== undefined) setFacebookUrl(data.facebook_url);
        if (data.youtube_url !== undefined) setYoutubeUrl(data.youtube_url);
        if (data.website_url !== undefined) setWebsiteUrl(data.website_url);
        if (data.whatsapp_number !== undefined) setWhatsappNumber(data.whatsapp_number);

        if (data.theme_color !== undefined) setThemeColor(data.theme_color);
        if (data.currency !== undefined) setCurrency(data.currency);
      })
      .catch(err => console.error(err));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await fetchWithAuth('/api/company-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          company_tagline: companyTagline,
          company_address: companyAddress,
          company_phone: companyPhone,
          logo_url: logoUrl,
          logo_height: logoHeight,
          invoice_title: invoiceTitle,
          show_logo: showLogo ? 1 : 0,
          show_tagline: showTagline ? 1 : 0,
          show_header_address: showHeaderAddress ? 1 : 0,
          show_header_phone: showHeaderPhone ? 1 : 0,

          show_bill_to: showBillTo ? 1 : 0,
          bill_to_label: billToLabel,
          show_payment_details: showPaymentDetails ? 1 : 0,
          payment_details_label: paymentDetailsLabel,
          show_email_column: showEmailColumn ? 1 : 0,
          show_invoice_date: showInvoiceDate ? 1 : 0,
          show_due_date: showDueDate ? 1 : 0,
          show_item_description: showItemDescription ? 1 : 0,
          show_warranty_column: showWarrantyColumn ? 1 : 0,
          warranty_label: warrantyLabel,

          show_discount_row: showDiscountRow ? 1 : 0,
          show_tax_row: showTaxRow ? 1 : 0,
          show_signature: showSignature ? 1 : 0,
          signature_url: signatureUrl,

          stamp_paid_url: stampPaidUrl,
          stamp_partial_url: stampPartialUrl,
          stamp_unpaid_url: stampUnpaidUrl,
          stamp_rotation: stampRotation,
          stamp_size: stampSize,

          show_qr_code: showQrCode ? 1 : 0,
          show_watermark: showWatermark ? 1 : 0,
          show_social_links: showSocialLinks ? 1 : 0,
          footer_text: footerText,
          invoice_notes: invoiceNotes,
          bank_details: bankDetails,
          due_payment_notice: duePaymentNotice,
          facebook_url: facebookUrl,
          youtube_url: youtubeUrl,
          website_url: websiteUrl,
          whatsapp_number: whatsappNumber,

          theme_color: themeColor,
          currency: currency,
        }),
      });
      if (onSettingsUpdated) {
        onSettingsUpdated();
      }
      alert('Invoice settings saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const renderToggle = (label: string, description: string, state: boolean, setState: (val: boolean) => void) => (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-slate-800">
      <div>
        <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
        <p className="text-xs text-gray-400">{description}</p>
      </div>
      <div 
        className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors ${state ? 'bg-blue-600' : 'bg-gray-300 dark:bg-slate-600'}`} 
        onClick={() => setState(!state)}
      >
        <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${state ? 'translate-x-5' : ''}`} />
      </div>
    </div>
  );

  return (
    <div className={`p-4 sm:p-6 space-y-6 mx-auto animate-in fade-in duration-200 ${embedded ? 'w-full' : 'max-w-[1200px]'}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {!embedded && (
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Invoice Customization
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Configure every aspect of your invoice output
            </p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg px-5 py-2.5 text-sm font-semibold transition-all shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : '💾 Save Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Section 1: Header & Branding */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2 mb-4">
            <Layout className="w-4 h-4 text-blue-500" />
            Header & Branding
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Company Name</label>
              <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Invoice Title</label>
              <input type="text" value={invoiceTitle} onChange={e => setInvoiceTitle(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-400 mb-1">Company Tagline</label>
              <input type="text" value={companyTagline} onChange={e => setCompanyTagline(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Company Address</label>
              <input type="text" value={companyAddress} onChange={e => setCompanyAddress(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Company Phone</label>
              <input type="text" value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-400 mb-1">Logo Image URL</label>
              <input type="text" value={logoUrl} onChange={e => setLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
          </div>
          <div className="mt-4">
            {renderToggle('Show Logo', 'Display company logo', showLogo, setShowLogo)}
            {renderToggle('Show Tagline', 'Display company tagline', showTagline, setShowTagline)}
            {renderToggle('Show Header Address', 'Display address in header', showHeaderAddress, setShowHeaderAddress)}
            {renderToggle('Show Header Phone', 'Display phone in header', showHeaderPhone, setShowHeaderPhone)}
          </div>
        </div>

        {/* Section 2: Invoice Content */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-indigo-500" />
            Invoice Content
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Bill To Label</label>
              <input type="text" value={billToLabel} onChange={e => setBillToLabel(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Payment Details Label</label>
              <input type="text" value={paymentDetailsLabel} onChange={e => setPaymentDetailsLabel(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Warranty Label</label>
              <input type="text" value={warrantyLabel} onChange={e => setWarrantyLabel(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
          </div>
          <div className="mt-4">
            {renderToggle('Show Bill To', 'Display Bill To section', showBillTo, setShowBillTo)}
            {renderToggle('Show Payment Details', 'Display payment methods details', showPaymentDetails, setShowPaymentDetails)}
            {renderToggle('Show Email Column', 'Show email column in items', showEmailColumn, setShowEmailColumn)}
            {renderToggle('Show Issue Date', 'Display invoice issue date', showInvoiceDate, setShowInvoiceDate)}
            {renderToggle('Show Due Date', 'Display invoice due date', showDueDate, setShowDueDate)}
            {renderToggle('Show Item Description', 'Show item description below name', showItemDescription, setShowItemDescription)}
            {renderToggle('Show Warranty Column', 'Show warranty column in items', showWarrantyColumn, setShowWarrantyColumn)}
          </div>
        </div>

        {/* Section 3: Dynamic Payment Seals / Stamps */}
        <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/50 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Dynamic Payment Seals / Stamps (সিল সেটিংস)
            </h3>
            <span className="text-[11px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 rounded-full">
              Custom Seals
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            পেইড, ডিউ ও আনপেইড স্ট্যাটাস অনুযায়ী আপনার কাস্টম সিলের ইমেজ লিংক দিন এবং সাইজ ও রোটেশন ডিগ্রি অ্যাডজাস্ট করুন।
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1 flex items-center gap-1">
                ✓ Paid Seal Image URL (পেইড সিল)
              </label>
              <input
                type="text"
                value={stampPaidUrl}
                onChange={e => setStampPaidUrl(e.target.value)}
                placeholder="https://example.com/paid-seal.png"
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1 flex items-center gap-1">
                ⚠ Partial / Due Seal Image URL (ডিউ সিল)
              </label>
              <input
                type="text"
                value={stampPartialUrl}
                onChange={e => setStampPartialUrl(e.target.value)}
                placeholder="https://example.com/due-seal.png"
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1 flex items-center gap-1">
                ✕ Unpaid Seal Image URL (আনপেইড সিল)
              </label>
              <input
                type="text"
                value={stampUnpaidUrl}
                onChange={e => setStampUnpaidUrl(e.target.value)}
                placeholder="https://example.com/unpaid-seal.png"
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>

            {/* Seal Controls: Rotation & Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <RotateCw className="w-3.5 h-3.5 text-blue-500" />
                    Seal Rotation (ডিগ্রি রোটেশন)
                  </label>
                  <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                    {stampRotation}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  step="1"
                  value={stampRotation}
                  onChange={e => setStampRotation(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5 font-mono">
                  <span>-45°</span>
                  <span>0°</span>
                  <span>+45°</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <Maximize2 className="w-3.5 h-3.5 text-blue-500" />
                    Seal Size (সিলের উচ্চতা/সাইজ)
                  </label>
                  <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                    {stampSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="220"
                  step="5"
                  value={stampSize}
                  onChange={e => setStampSize(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5 font-mono">
                  <span>50px (Small)</span>
                  <span>110px (Default)</span>
                  <span>220px (Large)</span>
                </div>
              </div>
            </div>

            {/* Live Preview If URL set */}
            {(stampPaidUrl || stampPartialUrl || stampUnpaidUrl) && (
              <div className="mt-3 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 flex flex-col items-center justify-center">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Live Seal Preview</span>
                <div className="h-[120px] flex items-center justify-center">
                  <img
                    src={stampPaidUrl || stampPartialUrl || stampUnpaidUrl}
                    alt="Preview"
                    style={{
                      maxHeight: `${stampSize}px`,
                      maxWidth: `${Math.round(stampSize * 2)}px`,
                      transform: `rotate(${stampRotation}deg)`
                    }}
                    className="object-contain mix-blend-multiply opacity-90 transition-transform duration-100"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Section 4: Totals & Signature */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2 mb-4">
            <Receipt className="w-4 h-4 text-emerald-500" />
            Totals & Signature
          </h3>
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-400 mb-1">Digital Signature URL</label>
            <input type="text" value={signatureUrl} onChange={e => setSignatureUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
          </div>
          <div>
            {renderToggle('Show Discount Row', 'Display discount on total', showDiscountRow, setShowDiscountRow)}
            {renderToggle('Show Tax Row', 'Display tax on total', showTaxRow, setShowTaxRow)}
            {renderToggle('Show Signature', 'Display digital signature', showSignature, setShowSignature)}
          </div>
        </div>

        {/* Section 5: Footer & Extras */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2 mb-4">
            <Settings2 className="w-4 h-4 text-orange-500" />
            Footer & Payment Notices
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">
                ⚠️ Unpaid / Due Payment Notice & Mobile Accounts (বকেয়া পেমেন্ট নির্দেশনা ও বিকাশ/নগদ নম্বর)
              </label>
              <p className="text-[11px] text-gray-400 mb-1">This message and payment details will automatically be highlighted on invoices with unpaid or due amounts.</p>
              <textarea 
                value={duePaymentNotice} 
                onChange={e => setDuePaymentNotice(e.target.value)} 
                rows={3} 
                className="w-full border border-rose-200 dark:border-rose-900/60 rounded-xl p-2.5 bg-rose-50/30 dark:bg-rose-950/20 text-gray-900 dark:text-white text-sm focus:border-rose-500 focus:outline-none" 
                placeholder="বিকাশ / নগদ / রকেট: 01889560141 (Personal)&#10;অনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">
                📝 Invoice Notes (Terms & Conditions / শর্তাবলী ও নিয়মাবলী)
              </label>
              <p className="text-[11px] text-gray-400 mb-1">These terms and notes will be displayed in the Terms & Conditions box on your customer invoices.</p>
              <textarea 
                value={invoiceNotes} 
                onChange={e => setInvoiceNotes(e.target.value)} 
                rows={4} 
                className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:border-blue-500 focus:outline-none" 
                placeholder="১. পণ্য বা সাবস্ক্রিপশন সংক্রান্ত যেকোনো প্রয়োজনে আমাদের সাপোর্টে যোগাযোগ করুন।&#10;২. পাসওয়ার্ড পরিবর্তন বা অন্য কোনো নিয়ম লঙ্ঘন করলে সার্ভিস বাতিল হতে পারে।"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Footer Text</label>
              <input type="text" value={footerText} onChange={e => setFooterText(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Facebook URL</label>
              <input type="text" value={facebookUrl} onChange={e => setFacebookUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">YouTube URL</label>
              <input type="text" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Website URL</label>
              <input type="text" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">WhatsApp Number</label>
              <input type="text" value={whatsappNumber} onChange={e => setWhatsappNumber(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm" />
            </div>
          </div>

          <div className="mt-4">
            {renderToggle('Show QR Code', 'Display QR Code on invoice', showQrCode, setShowQrCode)}
            {renderToggle('Show Watermark', 'Display watermark on invoice', showWatermark, setShowWatermark)}
            {renderToggle('Show Social Links', 'Display social links on footer', showSocialLinks, setShowSocialLinks)}
          </div>
        </div>

        {/* Section 6: Theme & Style */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2 mb-4">
            <Palette className="w-4 h-4 text-purple-500" />
            Theme & Style
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">Theme Color</label>
              <div className="flex items-center gap-3">
                <input type="color" value={themeColor} onChange={e => setThemeColor(e.target.value)} className="w-10 h-10 rounded cursor-pointer border-0 p-0" />
                <span className="text-xs text-gray-500 font-mono">{themeColor}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">Currency</label>
              <select value={currency} onChange={e => setCurrency(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium">
                <option value="৳">৳ (BDT)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceSettingsView;
