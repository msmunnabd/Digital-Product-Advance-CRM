import React from 'react';
import { OrderItem, CurrencySymbol, Customer } from '../types';
import { 
  Phone, Mail, Globe, Facebook, MessageCircle, Youtube, 
  MapPin, Printer, Sparkles, Building2, User, Clock, Check,
  FileText, ShieldAlert, CheckCheck, XCircle, Truck, Package, Layers
} from 'lucide-react';

interface InvoiceTemplateProps {
  order: OrderItem;
  customer?: Customer;
  companySettings?: any;
  currency: CurrencySymbol;
}

export const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({
  order,
  customer,
  companySettings = {} as any,
  currency = '৳',
}) => {
  const invoiceNo = order.id 
    ? (order.id.toUpperCase().startsWith('INV') ? order.id.toUpperCase() : `INV-${order.id.replace(/^(sub-|ord-|#ORD-?|#SUB-?)/i, '')}`)
    : 'INV-2026-0001';

  const formatDate = (dateVal?: string) => {
    if (!dateVal) return '--';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return dateVal;
      return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateVal;
    }
  };

  const invoiceDate = formatDate(order.date);
  const formattedExpireDate = formatDate(order.expireDate);
  
  const isPaid = order.paymentStatus === 'Paid';
  const isPartial = order.paymentStatus === 'Partial';

  const subtotal = Number(order.amount) || 0;
  const totalAmount = subtotal;
  const paidAmount = Number(order.paidAmount || (isPaid ? totalAmount : 0));
  const dueAmount = Number(order.dueAmount !== undefined ? order.dueAmount : Math.max(0, totalAmount - paidAmount));

  // Stamp settings
  const stampRotation = companySettings.stamp_rotation !== undefined && companySettings.stamp_rotation !== null 
    ? Number(companySettings.stamp_rotation) 
    : -5;
  const stampSize = companySettings.stamp_size !== undefined && companySettings.stamp_size !== null 
    ? Number(companySettings.stamp_size) 
    : 110;

  // Primary customer contact details
  const primaryPhone = customer?.phones?.[0] || '--';
  const primaryEmail = customer?.emails?.[0] || (customer as any)?.email || '--';

  return (
    <div className="flex flex-col items-center py-4 sm:py-8 bg-slate-200/70 min-h-screen font-sans antialiased text-slate-900" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      
      {/* Top Floating Print Button (Hidden when Printing - Clean without preview text) */}
      <div className="mb-5 print:hidden sticky top-3 z-50">
        <button 
          onClick={() => window.print()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-6 py-2.5 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center gap-2 cursor-pointer active:scale-95 border border-blue-500/30"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Download PDF (A4)</span>
        </button>
      </div>

      {/* Main A4 Invoice Sheet Container */}
      <div 
        id="invoice-content" 
        className="bg-white w-full max-w-[210mm] min-h-[297mm] rounded-[20px] shadow-2xl relative flex flex-col print:shadow-none print:rounded-none print:max-w-none print:w-[210mm] print:min-h-[297mm] print:border-none border-t-[12px] border-blue-600 print:border-t-[12px] print:border-blue-600 box-border overflow-hidden"
      >
        
        {/* Subtle Watermark (Optional) */}
        {companySettings.show_watermark !== 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02] pointer-events-none select-none z-0">
            {companySettings.watermark_url || companySettings.logo_url ? (
              <img src={companySettings.watermark_url || companySettings.logo_url} alt="watermark" className="w-[500px] h-[500px] object-contain grayscale" />
            ) : null}
          </div>
        )}

        <div className="flex-1 flex flex-col relative z-10">
          
          {/* Header Section */}
          <div className="flex justify-between items-start px-10 pt-10 pb-8">
            {/* Left Brand */}
            <div className="flex items-center gap-6">
              {/* Logo */}
              {companySettings.show_logo !== 0 && (
                <div className="w-[96px] h-[96px] rounded-2xl border border-slate-200 flex items-center justify-center p-2 shadow-sm bg-white shrink-0">
                  {companySettings.logo_url ? (
                    <img src={companySettings.logo_url} alt="Logo" className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center text-white font-black text-2xl">MS</div>
                  )}
                </div>
              )}
              {/* Brand Info */}
              <div>
                <h1 className="text-[32px] font-black text-[#0f172a] tracking-tight leading-none mb-1.5">
                  {companySettings.company_name || 'MS Digital Store'}
                </h1>
                {companySettings.show_tagline !== 0 && (
                  <div className="text-[10px] font-bold text-blue-600 tracking-wider uppercase mb-3">
                    {companySettings.company_tagline || 'YOUR TRUSTED DIGITAL SOLUTIONS PARTNER'}
                  </div>
                )}
                <div className="space-y-1.5 text-xs text-[#334155] font-medium">
                  {companySettings.show_header_address !== 0 && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" /> 
                      {companySettings.company_address || 'Dhaka, Bangladesh'}
                    </div>
                  )}
                  {companySettings.show_header_phone !== 0 && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-blue-600" /> 
                      {companySettings.company_phone || '+88 01889560141'}
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Right Invoice Title & No */}
            <div className="flex flex-col items-end">
              <div className="font-serif-luxury text-[42px] font-black text-[#1e3a8a] tracking-tighter leading-none mb-3">
                {companySettings.invoice_title || 'INVOICE'}
              </div>
              <div className="bg-slate-50 text-[#334155] px-4 py-1.5 rounded-lg flex items-center gap-2 text-xs font-bold border border-slate-200 mb-2">
                <FileText className="w-3.5 h-3.5 text-blue-500" />
                {invoiceNo}
              </div>
              <div className="text-[12px] font-semibold text-slate-500 text-right">
                Invoice Date: <span className="font-bold text-slate-800">{invoiceDate}</span>
              </div>
            </div>
          </div>

          {/* Full-Width Billed To Section (Primary Number & Email) */}
          <div className="px-10 mb-7">
            <div className="border border-slate-200 rounded-[20px] p-6 relative overflow-hidden bg-white shadow-xs">
              <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600"></div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Customer Name & Address */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-blue-600 tracking-wide uppercase mb-1">
                    <User className="w-4 h-4" /> {companySettings.bill_to_label || 'BILLED TO'}
                  </div>
                  <div className="text-[19px] font-black text-[#0f172a] leading-tight">
                    {customer?.name || order.customerName || 'Valued Customer'}
                  </div>
                  <div className="text-xs text-[#475569] flex items-center gap-1.5 pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {customer?.address || 'Dhaka, Bangladesh'}
                  </div>
                </div>

                {/* Primary Customer Contacts */}
                <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2 text-xs font-medium">
                  <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 text-[#334155]">
                    <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-bold font-mono text-[13px]">{primaryPhone}</span>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 text-[#334155]">
                    <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-bold font-mono text-[13px]">{primaryEmail}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Table Section (Ultra Compact, Clean & Well-Fitted without Overflow) */}
          <div className="px-10 mb-7">
            <div className="border border-slate-200 rounded-[16px] overflow-hidden bg-white shadow-xs">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-900">
                    <th className="py-2 px-2 text-[9.5px] font-black uppercase tracking-wider text-center w-[5%]">#</th>
                    <th className="py-2 px-2.5 text-[9.5px] font-black uppercase tracking-wider w-[36%]">PRODUCT / SERVICE ITEM</th>
                    <th className="py-2 px-2 text-[9.5px] font-black uppercase tracking-wider text-center w-[14%]">TYPE</th>
                    <th className="py-2 px-2 text-[9.5px] font-black uppercase tracking-wider text-center w-[18%]">EXPIRED / RENEWAL</th>
                    <th className="py-2 px-2 text-[9.5px] font-black uppercase tracking-wider text-center w-[7%]">QTY</th>
                    <th className="py-2 px-2.5 text-[9.5px] font-black uppercase tracking-wider text-right w-[10%]">RATE</th>
                    <th className="py-2 px-2.5 text-[9.5px] font-black uppercase tracking-wider text-right w-[10%]">AMOUNT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 px-2 text-[11px] font-bold text-[#64748b] text-center align-top pt-2.5">1</td>
                    <td className="py-2 px-2.5 align-top">
                      <div className="flex items-start gap-2">
                        {order.productIcon ? (
                          <img src={order.productIcon} alt="" className="w-4.5 h-4.5 rounded object-contain shrink-0 mt-0.5" />
                        ) : (
                          <div className="w-4.5 h-4.5 rounded bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 mt-0.5">
                            <Sparkles className="w-2.5 h-2.5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-[#0f172a] text-[11.5px] block leading-tight truncate">{order.productName}</span>
                          {order.accountDetails && (
                            <span className="text-[10px] font-medium text-slate-500 font-mono flex items-center gap-1 mt-0.5 truncate">
                              <Mail className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                              {order.accountDetails}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center align-top pt-2.5">
                      <span className="inline-block bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded border border-blue-100 uppercase tracking-wider">
                        {order.type || 'SUBSCRIPTION'}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center align-top pt-2.5">
                      <span className="text-[#334155] text-[10.5px] font-semibold whitespace-nowrap">
                        {formattedExpireDate}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center align-top pt-2.5">
                      <span className="text-[#334155] text-[11px] font-semibold">1</span>
                    </td>
                    <td className="py-2 px-2.5 text-right align-top pt-2.5">
                      <span className="text-[#334155] text-[11px] font-semibold whitespace-nowrap">
                        {currency}{Number(order.amount).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-right align-top pt-2.5">
                      <span className="text-[#0f172a] font-bold text-[11.5px] whitespace-nowrap">
                        {currency}{Number(order.amount).toFixed(2)}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Grid Section */}
          <div className="px-10 grid grid-cols-2 gap-6 pb-4 flex-1">
            
            {/* Left Column (Notes & Dynamic Stamp) */}
            <div className="flex flex-col justify-between gap-4">
              
              {/* Notes */}
              <div className="border border-slate-200 rounded-[20px] p-5 bg-slate-50/50">
                <div className="flex items-center gap-2 text-[11px] font-bold text-blue-600 tracking-wide uppercase mb-3">
                  <FileText className="w-4 h-4" /> Invoice Notes & Policies
                </div>
                
                {companySettings.invoice_notes ? (
                  <div className="text-[11px] text-[#475569] font-medium leading-relaxed whitespace-pre-wrap">
                    {companySettings.invoice_notes}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#475569] font-medium leading-relaxed space-y-1.5">
                    <p>১. পণ্য বা সার্ভিস সম্পন্ন হওয়ার পর কোনো প্রকার রিফান্ড বা এক্সচেঞ্জ সম্ভব নয়।</p>
                    <p>২. পাসওয়ার্ড পরিবর্তন বা অন্য কোনো নিয়ম লঙ্ঘন করলে সার্ভিস বাতিল হতে পারে।</p>
                  </div>
                )}
              </div>

              {/* Stamp (Dynamic Seals from Settings Only with Custom Rotation & Size) */}
              <div className="min-h-[90px] flex items-center justify-center">
                {isPaid && companySettings.stamp_paid_url && (
                  <div className="flex justify-center items-center">
                    <img 
                      src={companySettings.stamp_paid_url} 
                      alt="Paid Stamp" 
                      style={{
                        maxHeight: `${stampSize}px`,
                        maxWidth: `${Math.round(stampSize * 2)}px`,
                        transform: `rotate(${stampRotation}deg)`
                      }}
                      className="object-contain mix-blend-multiply opacity-90 transition-transform" 
                    />
                  </div>
                )}
                {isPartial && companySettings.stamp_partial_url && (
                  <div className="flex justify-center items-center">
                    <img 
                      src={companySettings.stamp_partial_url} 
                      alt="Partial Stamp" 
                      style={{
                        maxHeight: `${stampSize}px`,
                        maxWidth: `${Math.round(stampSize * 2)}px`,
                        transform: `rotate(${stampRotation}deg)`
                      }}
                      className="object-contain mix-blend-multiply opacity-90 transition-transform" 
                    />
                  </div>
                )}
                {!isPaid && !isPartial && companySettings.stamp_unpaid_url && (
                  <div className="flex justify-center items-center">
                    <img 
                      src={companySettings.stamp_unpaid_url} 
                      alt="Unpaid Stamp" 
                      style={{
                        maxHeight: `${stampSize}px`,
                        maxWidth: `${Math.round(stampSize * 2)}px`,
                        transform: `rotate(${stampRotation}deg)`
                      }}
                      className="object-contain mix-blend-multiply opacity-90 transition-transform" 
                    />
                  </div>
                )}
              </div>

            </div>

            {/* Right Column (Totals) */}
            <div className="border border-slate-200 rounded-[20px] p-6 bg-slate-50/50 flex flex-col justify-between h-full shadow-sm">
              <div className="space-y-3.5 text-[12px] text-[#475569] font-medium">
                
                {/* Subtotal */}
                <div className="flex justify-between items-center">
                  <span>Subtotal</span>
                  <span><span className="text-[10px] mr-0.5 font-sans">{currency}</span>{subtotal.toLocaleString()}</span>
                </div>
                
                {/* Discount */}
                {companySettings.show_discount_row !== 0 && (
                  <div className="flex justify-between items-center">
                    <span>Discount</span>
                    <span><span className="text-[10px] mr-0.5 font-sans">{currency}</span>0</span>
                  </div>
                )}
                
                {/* Tax / VAT */}
                {companySettings.show_tax_row !== 0 && (
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200/80">
                    <span>Tax / VAT (0%)</span>
                    <span><span className="text-[10px] mr-0.5 font-sans">{currency}</span>0</span>
                  </div>
                )}

                {/* Amount Paid */}
                <div className="flex justify-between items-center text-emerald-600 font-bold">
                  <span>Amount Paid</span>
                  <span><span className="text-[10px] mr-0.5 font-sans">{currency}</span>{paidAmount.toLocaleString()}</span>
                </div>

                {/* Amount Due (Hidden if 0) */}
                {dueAmount > 0 && (
                  <div className="flex justify-between items-center text-rose-600 font-bold">
                    <span>Amount Due</span>
                    <span><span className="text-[10px] mr-0.5 font-sans">{currency}</span>{dueAmount.toLocaleString()}</span>
                  </div>
                )}

                {/* Grand Total */}
                <div className="flex justify-between items-end pt-3 border-t border-slate-200/80">
                  <span className="text-[11px] font-bold text-[#0f172a] tracking-wider uppercase mb-1">GRAND TOTAL</span>
                  <span className="text-[34px] font-black text-blue-600 leading-none font-sans tracking-tight">
                    <span className="text-[20px] mr-1 text-blue-400 font-sans">{currency}</span>{totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Signature Block */}
          {companySettings.show_signature !== 0 && (
            <div className="px-10 pb-6 flex justify-end">
              <div className="flex flex-col items-center w-[200px]">
                <div className="h-[60px] flex items-end justify-center mb-2 w-full">
                  {companySettings.signature_url ? (
                    <img src={companySettings.signature_url} alt="Signature" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="font-serif italic font-black text-blue-800 text-2xl tracking-tight">
                      {companySettings.company_name || 'MS Digital Store'}
                    </span>
                  )}
                </div>
                <div className="border-t-[1.5px] border-slate-400 w-full text-center pt-2 text-[10px] font-bold text-[#475569] tracking-widest uppercase">
                  AUTHORIZED SIGN
                </div>
              </div>
            </div>
          )}

          {/* Footer Bar */}
          <div className="bg-slate-50 border-t border-slate-200 px-10 py-5 flex justify-between items-center text-[11px] mt-auto">
            <div>
              <div className="font-bold text-[#0f172a] text-[12px] mb-0.5">
                {companySettings.footer_text || 'Thank you for choosing MS Digital Store!'}
              </div>
              <div className="text-[#64748b]">Your trusted digital solutions partner in Bangladesh.</div>
            </div>
            
            {/* Social Links */}
            {companySettings.show_social_links !== 0 && (
              <div className="flex gap-2">
                {companySettings.facebook_url && (
                  <a href={companySettings.facebook_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-blue-600 font-bold hover:bg-slate-50 transition-colors shadow-sm">
                    <Facebook className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Facebook</span>
                  </a>
                )}
                {companySettings.youtube_url && (
                  <a href={companySettings.youtube_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-rose-600 font-bold hover:bg-slate-50 transition-colors shadow-sm">
                    <Youtube className="w-3.5 h-3.5" /> <span className="hidden sm:inline">YouTube</span>
                  </a>
                )}
                {companySettings.whatsapp_number && (
                  <a href={`https://wa.me/${companySettings.whatsapp_number.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-emerald-600 font-bold hover:bg-slate-50 transition-colors shadow-sm">
                    <MessageCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">WhatsApp</span>
                  </a>
                )}
                {companySettings.website_url && (
                  <a href={companySettings.website_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-slate-700 font-bold hover:bg-slate-50 transition-colors shadow-sm">
                    <Globe className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Website</span>
                  </a>
                )}
              </div>
            )}
          </div>

        </div>

      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,700&display=swap');
        .font-serif-luxury { font-family: 'Playfair Display', serif; }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}} />
    </div>
  );
};
