import React, { useState, useEffect } from 'react';
import { Settings, Moon, Sun, DollarSign, Shield, Users, Save, FileText, Box, Edit, Eye, EyeOff, X, Link as LinkIcon, Mail, Check, Sparkles, Copy, RotateCcw } from 'lucide-react';
import { CurrencySymbol } from '../types';
import { InvoiceSettingsView } from './InvoiceSettingsView';
import { fetchWithAuth } from '../utils/api';

interface SettingsViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currency: CurrencySymbol;
  onChangeCurrency: (c: CurrencySymbol) => void;
  onOpenInvoiceSettings: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  darkMode,
  onToggleDarkMode,
  currency,
  onChangeCurrency,
  onOpenInvoiceSettings,
}) => {
  const [companyName, setCompanyName] = useState('MS Digital Store');
  const [companyTagline, setCompanyTagline] = useState('Your Trusted Digital Solutions Partner');
  const [companyAddress, setCompanyAddress] = useState('Dhaka, Bangladesh');
  const [companyPhone, setCompanyPhone] = useState('+88 01889560141');
  const [whatsappNumber, setWhatsappNumber] = useState('01889560141');
  const [websiteUrl, setWebsiteUrl] = useState('https://msdigitalstore.com');
  const [logoUrl, setLogoUrl] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [watermarkUrl, setWatermarkUrl] = useState('');
  const [refundPolicyUrl, setRefundPolicyUrl] = useState('');
  const [themeColor, setThemeColor] = useState('#2563eb');
  const [deliveredToNote, setDeliveredToNote] = useState('All digital products have been successfully delivered to the above email address.');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [footerText, setFooterText] = useState('');
  const [duePaymentNotice, setDuePaymentNotice] = useState('বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।');
  const [logoHeight, setLogoHeight] = useState(70);
  const [currencyState, setCurrencyState] = useState<CurrencySymbol>(currency);
  
  // SMTP Settings
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  // Premium Default Email Templates
  const DEFAULT_INVOICE_TEMPLATE = `<div style="background-color: #f1f5f9; padding: 35px 15px; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.08); border: 1px solid #e2e8f0;">
    <!-- Top Header Banner -->
    <tr>
      <td style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #2563eb 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
        <div style="display: inline-block; background: rgba(255,255,255,0.15); padding: 6px 16px; border-radius: 50px; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.25);">
          Official Invoice Receipt
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">[Company Name]</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #bfdbfe; font-weight: 500;">Thank you for your business & partnership!</p>
      </td>
    </tr>
    <!-- Body Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
          Dear <strong style="color: #0f172a;">[Customer Name]</strong>,
        </p>
        <p style="margin: 0 0 22px 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          Your digital product order has been successfully recorded. Below is your official invoice summary. You can view and download your full invoice anytime.
        </p>
        <!-- Order Summary Card -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 18px 20px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #64748b; font-weight: 600;">Invoice No:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #0f172a; font-weight: 800; text-align: right; font-family: monospace;">[Invoice Number]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #64748b; font-weight: 600;">Product / Service:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #1e293b; font-weight: 700; text-align: right;">[Product Name]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #64748b; font-weight: 600;">Date:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #1e293b; font-weight: 600; text-align: right;">[Date]</td>
                </tr>
                <tr>
                  <td style="padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 14px; color: #0f172a; font-weight: 800;">Total Amount:</td>
                  <td style="padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 20px; color: #2563eb; font-weight: 900; text-align: right; font-family: monospace;">[Amount]</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!-- Credentials / Account Details Box -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 14px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 14px 18px;">
              <div style="font-size: 11px; font-weight: 800; color: #1d4ed8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">🔑 Service / Assigned Account Details</div>
              <div style="font-size: 13px; font-weight: 600; color: #1e3a8a; font-family: monospace; word-break: break-all;">[Account Details]</div>
            </td>
          </tr>
        </table>
        <!-- Primary CTA: View & Download Invoice Button -->
        <div style="text-align: center; margin: 28px 0 20px 0;">
          <a href="[Invoice Link]" target="_blank" style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; font-size: 15px; font-weight: 800; text-decoration: none; padding: 14px 34px; border-radius: 12px; display: inline-block; box-shadow: 0 6px 18px rgba(37,99,235,0.35);">
            📄 View & Download Full Invoice
          </a>
        </div>
        <p style="text-align: center; margin: 0; font-size: 12px; color: #94a3b8;">
          Invoice Link: <a href="[Invoice Link]" style="color: #2563eb; word-break: break-all;">[Invoice Link]</a>
        </p>
      </td>
    </tr>
    <!-- Support & Footer -->
    <tr>
      <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 22px 28px; text-align: center;">
        <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #334155;">Need help or have questions?</p>
        <p style="margin: 0 0 12px 0; font-size: 12px; color: #64748b;">
          💬 WhatsApp: <strong>[WhatsApp Number]</strong> &nbsp;|&nbsp; 📞 Phone: <strong>[Company Phone]</strong>
        </p>
        <p style="margin: 0; font-size: 11px; color: #94a3b8;">
          © 2026 [Company Name]. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</div>`;

  const DEFAULT_REMINDER_TEMPLATE = `<div style="background-color: #fff1f2; padding: 35px 15px; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 30px rgba(225,29,72,0.12); border: 1px solid #fecdd3;">
    <!-- Top Animated/Urgent Header Banner -->
    <tr>
      <td style="background: linear-gradient(135deg, #881337 0%, #e11d48 50%, #f43f5e 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
        <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 6px 18px; border-radius: 50px; font-size: 11px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.3); color: #ffffff;">
          ⏰ Urgent: Subscription Expiring Soon
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">Renewal Reminder</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #ffe4e6; font-weight: 500;">Action required to keep your subscription active without interruption.</p>
      </td>
    </tr>
    <!-- Body Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
          Hello <strong style="color: #0f172a;">[Customer Name]</strong>,
        </p>
        <p style="margin: 0 0 22px 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          This is a reminder that your subscription for <strong style="color: #e11d48;">[Product Name]</strong> is expiring soon. Please renew your plan on time to avoid service stoppage.
        </p>
        <!-- Renewal Details Card -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fff5f5; border: 2px solid #fed7aa; border-radius: 16px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 18px 20px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #78350f; font-weight: 700;">Service / Product:</td>
                  <td style="padding-bottom: 10px; font-size: 14px; color: #0f172a; font-weight: 900; text-align: right;">[Product Name]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #78350f; font-weight: 700;">⏳ Expiry / Renewal Date:</td>
                  <td style="padding-bottom: 10px; font-size: 14px; color: #e11d48; font-weight: 900; text-align: right; font-family: monospace;">[Renewal Date]</td>
                </tr>
                <tr>
                  <td style="padding-top: 10px; border-top: 1px dashed #fdba74; font-size: 14px; color: #78350f; font-weight: 800;">Renewal Amount:</td>
                  <td style="padding-top: 10px; border-top: 1px dashed #fdba74; font-size: 22px; color: #e11d48; font-weight: 900; text-align: right; font-family: monospace;">[Amount]</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!-- bKash / Nagad Payment Instructions Box -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fff1f2; border: 2px solid #fecdd3; border-radius: 14px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px 20px;">
              <div style="font-size: 12px; font-weight: 900; color: #be123c; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
                💳 সহজ পেমেন্ট নির্দেশনা (bKash / Nagad / Rocket)
              </div>
              <div style="font-size: 13px; font-weight: 600; color: #881337; line-height: 1.7; white-space: pre-wrap;">[Payment Notice]</div>
            </td>
          </tr>
        </table>
        <!-- Urgent CTA Button -->
        <div style="text-align: center; margin: 28px 0 20px 0;">
          <a href="[Invoice Link]" target="_blank" style="background: linear-gradient(135deg, #e11d48 0%, #be123c 100%); color: #ffffff; font-size: 16px; font-weight: 900; text-decoration: none; padding: 15px 38px; border-radius: 14px; display: inline-block; box-shadow: 0 8px 22px rgba(225,29,72,0.38);">
            ⚡ Renew Subscription Now
          </a>
        </div>
        <p style="text-align: center; margin: 0; font-size: 12px; color: #94a3b8;">
          Invoice & Payment Link: <a href="[Invoice Link]" style="color: #e11d48; word-break: break-all;">[Invoice Link]</a>
        </p>
      </td>
    </tr>
    <!-- Support Footer -->
    <tr>
      <td style="background-color: #fafaf9; border-top: 1px solid #f2f2f2; padding: 22px 28px; text-align: center;">
        <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #44403c;">Need fast support or assistance?</p>
        <p style="margin: 0 0 12px 0; font-size: 12px; color: #78716c;">
          💬 WhatsApp: <strong>[WhatsApp Number]</strong> &nbsp;|&nbsp; 📞 Phone: <strong>[Company Phone]</strong>
        </p>
        <p style="margin: 0; font-size: 11px; color: #a8a29e;">
          © 2026 [Company Name]. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</div>`;

  // Email Templates State
  const [invoiceEmailTemplate, setInvoiceEmailTemplate] = useState(DEFAULT_INVOICE_TEMPLATE);
  const [reminderEmailTemplate, setReminderEmailTemplate] = useState(DEFAULT_REMINDER_TEMPLATE);
  const [showPassword, setShowPassword] = useState(false);

  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Dashboard Preferences (Local Storage)
  const [showSalesChart, setShowSalesChart] = useState(localStorage.getItem('showSalesChart') !== 'false');
  const [showStockHealth, setShowStockHealth] = useState(localStorage.getItem('showStockHealth') !== 'false');
  const [showRenewals, setShowRenewals] = useState(localStorage.getItem('showRenewals') !== 'false');

  useEffect(() => {
    fetchWithAuth('/api/company-settings')
      .then(res => res.json())
      .then(data => {
        if (data.company_name !== undefined) setCompanyName(data.company_name);
        if (data.company_tagline !== undefined) setCompanyTagline(data.company_tagline);
        if (data.company_address !== undefined) setCompanyAddress(data.company_address);
        if (data.logo_url !== undefined) setLogoUrl(data.logo_url);
        if (data.logo_height !== undefined) setLogoHeight(Number(data.logo_height) || 70);
        if (data.signature_url !== undefined) setSignatureUrl(data.signature_url);
        if (data.facebook_url !== undefined) setFacebookUrl(data.facebook_url);
        if (data.youtube_url !== undefined) setYoutubeUrl(data.youtube_url);
        if (data.website_url !== undefined) setWebsiteUrl(data.website_url);
        if (data.watermark_url !== undefined) setWatermarkUrl(data.watermark_url);
        if (data.refund_policy_url !== undefined) setRefundPolicyUrl(data.refund_policy_url);
        if (data.company_phone !== undefined) setCompanyPhone(data.company_phone);
        if (data.whatsapp_number !== undefined) setWhatsappNumber(data.whatsapp_number);
        if (data.theme_color !== undefined) setThemeColor(data.theme_color);
        if (data.delivered_to_note !== undefined) setDeliveredToNote(data.delivered_to_note);
        if (data.invoice_notes !== undefined) setInvoiceNotes(data.invoice_notes);
        if (data.footer_text !== undefined) setFooterText(data.footer_text);
        if (data.due_payment_notice !== undefined) setDuePaymentNotice(data.due_payment_notice);
        if (data.smtp_host !== undefined) setSmtpHost(data.smtp_host);
        if (data.smtp_port !== undefined) setSmtpPort(data.smtp_port);
        if (data.smtp_user !== undefined) setSmtpUser(data.smtp_user);
        if (data.smtp_pass !== undefined) setSmtpPass(data.smtp_pass);
        if (data.invoice_email_template !== undefined) setInvoiceEmailTemplate(data.invoice_email_template);
        if (data.reminder_email_template !== undefined) setReminderEmailTemplate(data.reminder_email_template);
        if (data.currency) {
          setCurrencyState(data.currency);
          onChangeCurrency(data.currency);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveSuccessMessage(null);
    
    // Save local preferences
    localStorage.setItem('showSalesChart', showSalesChart.toString());
    localStorage.setItem('showStockHealth', showStockHealth.toString());
    localStorage.setItem('showRenewals', showRenewals.toString());

    try {
      const res = await fetchWithAuth('/api/company-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          company_tagline: companyTagline,
          company_address: companyAddress,
          logo_url: logoUrl,
          logo_height: logoHeight,
          signature_url: signatureUrl,
          facebook_url: facebookUrl,
          youtube_url: youtubeUrl,
          website_url: websiteUrl,
          watermark_url: watermarkUrl,
          refund_policy_url: refundPolicyUrl,
          company_phone: companyPhone,
          whatsapp_number: whatsappNumber,
          theme_color: themeColor,
          delivered_to_note: deliveredToNote,
          invoice_notes: invoiceNotes,
          footer_text: footerText,
          due_payment_notice: duePaymentNotice,
          currency: currencyState,
          smtp_host: smtpHost,
          smtp_port: smtpPort,
          smtp_user: smtpUser,
          smtp_pass: smtpPass,
          invoice_email_template: invoiceEmailTemplate,
          reminder_email_template: reminderEmailTemplate
        }),
      });
      
      if (res.ok) {
        onChangeCurrency(currencyState);
        setSaveSuccessMessage('Settings & SMTP configurations saved successfully!');
        setTimeout(() => setSaveSuccessMessage(null), 4000);
      } else {
        const errorData = await res.json();
        alert('Failed to save settings: ' + (errorData.error || 'Server error'));
      }
    } catch (err: any) {
      console.error(err);
      alert('Failed to save settings: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestEmail = async () => {
    const to = prompt("Enter an email address to send the test email:");
    if (!to) return;
    try {
      const res = await fetchWithAuth('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to,
          subject: 'Test Email from MS Digital Store CRM',
          html: '<h3>SMTP Configuration Working!</h3><p>Your SMTP credentials and email server have been verified successfully.</p>'
        })
      });
      const data = await res.json();
      if (res.ok) alert('Test email sent successfully to ' + to + '!');
      else alert('Failed to send test email: ' + (data.error || 'Check credentials'));
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const insertVariable = (variable: string, target: 'invoice' | 'reminder') => {
    if (target === 'invoice') {
      setInvoiceEmailTemplate(prev => prev + ' ' + variable);
    } else {
      setReminderEmailTemplate(prev => prev + ' ' + variable);
    }
  };

  const [activeTab, setActiveTab] = useState<'organization' | 'preferences' | 'invoice' | 'email'>('organization');

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-full xl:px-8 2xl:px-12 mx-auto animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            System Settings & Configurations
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Customize organization details, SMTP email server, templates, invoice layout & theme
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saveSuccessMessage && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-900/50 animate-in fade-in">
              <Check className="w-4 h-4" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}
          <button
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl px-5 py-2.5 text-sm font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : '💾 Save All Settings'}
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Settings Sidebar */}
        <div className="w-full md:w-64 shrink-0 flex flex-col gap-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <button 
            onClick={() => setActiveTab('organization')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'organization' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Users className="w-4 h-4" /> Organization Info
          </button>
          <button 
            onClick={() => setActiveTab('invoice')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'invoice' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <FileText className="w-4 h-4" /> Invoice Customization
          </button>
          <button 
            onClick={() => setActiveTab('email')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'email' ? 'bg-rose-600 text-white shadow-md shadow-rose-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Mail className="w-4 h-4" /> Email & SMTP Setup
          </button>
          <button 
            onClick={() => setActiveTab('preferences')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'preferences' ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Settings className="w-4 h-4" /> System Preferences
          </button>
        </div>

        {/* Settings Content Area */}
        <div className="flex-1 w-full space-y-6">
          
          {/* ORGANIZATION INFO TAB */}
          {activeTab === 'organization' && (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in duration-200">
              <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center justify-between mb-4">
                Organization & Brand Info
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Company Name</label>
                  <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Company Tagline</label>
                  <input type="text" value={companyTagline} onChange={e => setCompanyTagline(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Company Phone</label>
                  <input type="text" value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">WhatsApp Number</label>
                  <input type="text" value={whatsappNumber} onChange={e => setWhatsappNumber(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Website URL</label>
                  <input type="text" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Company Address</label>
                  <input type="text" value={companyAddress} onChange={e => setCompanyAddress(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Logo URL</label>
                  <input type="text" value={logoUrl} onChange={e => setLogoUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Digital Signature URL</label>
                  <input type="text" value={signatureUrl} onChange={e => setSignatureUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Facebook URL</label>
                  <input type="text" value={facebookUrl} onChange={e => setFacebookUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">YouTube URL</label>
                  <input type="text" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Refund Policy URL</label>
                  <input type="text" value={refundPolicyUrl} onChange={e => setRefundPolicyUrl(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                    Invoice Logo Height (লোগোর সাইজ): <span className="text-blue-600 font-bold font-mono">{logoHeight}px</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="range" 
                      min="40" 
                      max="140" 
                      step="2" 
                      value={logoHeight} 
                      onChange={e => setLogoHeight(Number(e.target.value))} 
                      className="w-full h-2 bg-gray-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600" 
                    />
                    <input 
                      type="number" 
                      min="40" 
                      max="140" 
                      value={logoHeight} 
                      onChange={e => setLogoHeight(Number(e.target.value))} 
                      className="w-16 border border-gray-200 dark:border-slate-700 rounded-lg p-1.5 text-center text-xs font-mono bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white font-bold" 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-slate-800 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">
                    ⚠️ Unpaid / Due Payment Notice & Mobile Accounts (বকেয়া পেমেন্ট নির্দেশনা ও বিকাশ/নগদ একাউন্ট)
                  </label>
                  <p className="text-[11px] text-gray-400 mb-1">This box will automatically be highlighted on invoices that have unpaid or due amounts.</p>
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
                  <p className="text-[11px] text-gray-400 mb-1">Displayed in the Terms & Conditions box on all invoices.</p>
                  <textarea 
                    value={invoiceNotes} 
                    onChange={e => setInvoiceNotes(e.target.value)} 
                    rows={3} 
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                    placeholder="১. পণ্য বা সাবস্ক্রিপশন সংক্রান্ত যেকোনো প্রয়োজনে আমাদের সাপোর্টে যোগাযোগ করুন।&#10;২. পাসওয়ার্ড পরিবর্তন বা অন্য কোনো নিয়ম লঙ্ঘন করলে সার্ভিস বাতিল হতে পারে।" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Invoice Footer Text</label>
                  <input 
                    type="text" 
                    value={footerText} 
                    onChange={e => setFooterText(e.target.value)} 
                    placeholder="Thank you for doing business with us!"
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Delivered To Note</label>
                  <textarea value={deliveredToNote} onChange={e => setDeliveredToNote(e.target.value)} rows={2} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>
            </div>
          )}

          {/* INVOICE CUSTOMIZATION TAB */}
          {activeTab === 'invoice' && (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs animate-in fade-in duration-200">
              <InvoiceSettingsView onBack={() => {}} embedded={true} />
            </div>
          )}

          {/* EMAIL & SMTP TAB */}
          {activeTab === 'email' && (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                    <Mail className="w-5 h-5 text-rose-500" /> Email & SMTP Setup
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Connect your custom SMTP mail server to send automated invoices & renewal alerts
                  </p>
                </div>
                <button
                  onClick={handleTestEmail}
                  className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                  <span>Send Test Email</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">SMTP Host</label>
                  <input type="text" placeholder="e.g. smtp.gmail.com or mail.yourdomain.com" value={smtpHost} onChange={e => setSmtpHost(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">SMTP Port</label>
                  <input type="text" placeholder="e.g. 465 (SSL) or 587 (TLS)" value={smtpPort} onChange={e => setSmtpPort(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">SMTP Username / Sender Email</label>
                  <input type="email" placeholder="e.g. support@msdigitalstore.com" value={smtpUser} onChange={e => setSmtpUser(e.target.value)} className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">SMTP Password / App Password</label>
                  <div className="relative">
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      placeholder="••••••••••••••••" 
                      value={smtpPass} 
                      onChange={e => setSmtpPass(e.target.value)} 
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 pr-10 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none font-mono" 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-slate-800 pt-6 space-y-6">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-sm mb-1">Email Templates (HTML Customizer)</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                    Insert dynamic tags into templates: <span className="font-mono text-blue-600">[Customer Name]</span>, <span className="font-mono text-blue-600">[Product Name]</span>, <span className="font-mono text-blue-600">[Invoice Number]</span>, <span className="font-mono text-blue-600">[Renewal Date]</span>, <span className="font-mono text-blue-600">[Amount]</span>, <span className="font-mono text-blue-600">[Invoice Link]</span>
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Invoice Delivery Template */}
                  <div className="border border-gray-100 dark:border-slate-800 p-4 rounded-2xl bg-gray-50/40 dark:bg-slate-800/30">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                        📄 Invoice Delivery Email Template (HTML)
                      </label>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => setInvoiceEmailTemplate(DEFAULT_INVOICE_TEMPLATE)} 
                          className="text-xs text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          title="Reset to Premium Default Template"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                        </button>
                        <button 
                          onClick={() => setPreviewHtml(invoiceEmailTemplate)} 
                          className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-bold flex items-center gap-1 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview HTML
                        </button>
                      </div>
                    </div>

                    {/* Variable Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {[
                        '[Customer Name]', 
                        '[Product Name]', 
                        '[Invoice Number]', 
                        '[Date]', 
                        '[Due Date]', 
                        '[Amount]', 
                        '[Invoice Link]', 
                        '[Account Details]', 
                        '[Company Name]', 
                        '[Company Phone]', 
                        '[WhatsApp Number]'
                      ].map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => insertVariable(tag, 'invoice')}
                          className="text-[11px] font-mono font-semibold px-2 py-0.5 bg-gray-100 dark:bg-slate-700 hover:bg-blue-50 dark:hover:bg-blue-900/40 text-gray-700 dark:text-gray-300 hover:text-blue-600 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <span>+</span> {tag}
                        </button>
                      ))}
                    </div>

                    <textarea 
                      value={invoiceEmailTemplate} 
                      onChange={e => setInvoiceEmailTemplate(e.target.value)} 
                      rows={8}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                    />
                  </div>

                  {/* Reminder Template */}
                  <div className="border border-gray-100 dark:border-slate-800 p-4 rounded-2xl bg-gray-50/40 dark:bg-slate-800/30">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                        ⏰ Expiry & Renewal Reminder Email Template (HTML)
                      </label>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => setReminderEmailTemplate(DEFAULT_REMINDER_TEMPLATE)} 
                          className="text-xs text-gray-500 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          title="Reset to Premium Default Template"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                        </button>
                        <button 
                          onClick={() => setPreviewHtml(reminderEmailTemplate)} 
                          className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 font-bold flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview HTML
                        </button>
                      </div>
                    </div>

                    {/* Variable Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {[
                        '[Customer Name]', 
                        '[Product Name]', 
                        '[Invoice Number]', 
                        '[Renewal Date]', 
                        '[Amount]', 
                        '[Invoice Link]', 
                        '[Payment Notice]', 
                        '[Company Name]', 
                        '[Company Phone]', 
                        '[WhatsApp Number]'
                      ].map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => insertVariable(tag, 'reminder')}
                          className="text-[11px] font-mono font-semibold px-2 py-0.5 bg-gray-100 dark:bg-slate-700 hover:bg-rose-50 dark:hover:bg-rose-900/40 text-gray-700 dark:text-gray-300 hover:text-rose-600 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <span>+</span> {tag}
                        </button>
                      ))}
                    </div>

                    <textarea 
                      value={reminderEmailTemplate} 
                      onChange={e => setReminderEmailTemplate(e.target.value)} 
                      rows={8}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-rose-500 focus:outline-none" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PREFERENCES TAB */}
          {activeTab === 'preferences' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
                <h3 className="font-bold text-gray-900 dark:text-white text-base mb-1 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <span>Dashboard Preferences</span>
                </h3>
                <p className="text-xs text-gray-400 mb-6">
                  Configure how data is displayed and refreshed on your dashboard
                </p>

                {/* Visibility Toggles */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3">Widget Visibility</h4>
                  
                  <label className="flex items-center justify-between cursor-pointer p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 border border-transparent hover:border-gray-200 dark:hover:border-slate-700 transition-all">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Sales Overview Chart</p>
                      <p className="text-xs text-gray-500 mt-1">Display the revenue bar chart and category breakdown.</p>
                    </div>
                    <div className="relative inline-flex items-center">
                      <input type="checkbox" className="sr-only peer" checked={showSalesChart} onChange={(e) => setShowSalesChart(e.target.checked)} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 border border-transparent hover:border-gray-200 dark:hover:border-slate-700 transition-all">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Accounts & Stock Health</p>
                      <p className="text-xs text-gray-500 mt-1">Display the shared slot availability and inventory usage.</p>
                    </div>
                    <div className="relative inline-flex items-center">
                      <input type="checkbox" className="sr-only peer" checked={showStockHealth} onChange={(e) => setShowStockHealth(e.target.checked)} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 border border-transparent hover:border-gray-200 dark:hover:border-slate-700 transition-all">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Renewals & Due Alerts</p>
                      <p className="text-xs text-gray-500 mt-1">Display upcoming subscription renewals and due payment alerts.</p>
                    </div>
                    <div className="relative inline-flex items-center">
                      <input type="checkbox" className="sr-only peer" checked={showRenewals} onChange={(e) => setShowRenewals(e.target.checked)} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </div>
                  </label>
                </div>
              </div>

              {/* General Appearance */}
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
                <h3 className="font-bold text-gray-900 dark:text-white text-base mb-1 flex items-center gap-2">
                  <Box className="w-4 h-4 text-purple-600" />
                  <span>General Preferences</span>
                </h3>
                <p className="text-xs text-gray-400 mb-6">
                  Set theme mode, primary accent color, and currency
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">
                      Interface Theme Mode
                    </label>
                    <button
                      onClick={onToggleDarkMode}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl font-bold text-sm bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-800 dark:text-gray-200 transition-all cursor-pointer"
                    >
                      {darkMode ? (
                        <><Sun className="w-4 h-4 text-amber-400" /> Switch to Light Mode</>
                      ) : (
                        <><Moon className="w-4 h-4 text-blue-600" /> Switch to Dark Mode</>
                      )}
                    </button>
                  </div>
                  
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">
                      Theme Primary Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={themeColor}
                        onChange={e => setThemeColor(e.target.value)}
                        className="w-12 h-12 rounded-xl cursor-pointer border-0 p-0"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300 font-mono font-semibold">{themeColor}</span>
                    </div>
                  </div>

                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">
                      Default Currency
                    </label>
                    <select
                      value={currencyState}
                      onChange={e => setCurrencyState(e.target.value as CurrencySymbol)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-bold shadow-sm"
                    >
                      <option value="৳">৳ (BDT)</option>
                      <option value="$">$ (USD)</option>
                      <option value="€">€ (EUR)</option>
                      <option value="£">£ (GBP)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* EMAIL PREVIEW MODAL */}
      {previewHtml !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] border border-gray-200 dark:border-slate-800">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-800/60">
              <div>
                <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                  <Eye className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span>Email Template Live Preview</span>
                </h3>
                <p className="text-xs text-gray-500">Sample customer & invoice data rendered below</p>
              </div>
              <button onClick={() => setPreviewHtml(null)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors p-1.5 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 flex-1 flex justify-center">
               <div 
                 dangerouslySetInnerHTML={{ 
                   __html: previewHtml
                     .replace(/\[Customer Name\]/g, 'Raiyan Ahmed')
                     .replace(/\[Product Name\]/g, 'YouTube Premium (1 Year Plan)')
                     .replace(/\[Invoice Number\]/g, 'INV-1786793534475')
                     .replace(/\[Date\]/g, '15 Aug 2026')
                     .replace(/\[Purchase Date\]/g, '15 Aug 2026')
                     .replace(/\[Due Date\]/g, '12 Sep 2026')
                     .replace(/\[Renewal Date\]/g, '12 Sep 2026')
                     .replace(/\[Amount\]/g, '৳120')
                     .replace(/\[Paid Amount\]/g, '৳120')
                     .replace(/\[Due Amount\]/g, '৳0')
                     .replace(/\[Invoice Link\]/g, 'http://localhost:3000/invoice/sub-1786793534475')
                     .replace(/\[Account Details\]/g, 'raiyanahmed072@gmail.com')
                     .replace(/\[Payment Notice\]/g, duePaymentNotice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।')
                     .replace(/\[Company Name\]/g, companyName || 'MS Digital Store')
                     .replace(/\[Company Phone\]/g, companyPhone || '+88 01889560141')
                     .replace(/\[WhatsApp Number\]/g, whatsappNumber || '01889560141')
                 }} 
                 className="w-full max-w-2xl shadow-xl rounded-2xl overflow-hidden bg-white" 
               />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
