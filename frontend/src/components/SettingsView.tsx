import React, { useState, useEffect, useRef } from 'react';
import { Settings, Moon, Sun, DollarSign, Shield, Users, Save, FileText, Box, Edit, Eye, EyeOff, X, Link as LinkIcon, Mail, Check, Sparkles, Copy, RotateCcw, Upload, Image, Store, Globe, MessageSquare, QrCode, Smartphone, Power, RefreshCw, AlertTriangle, CheckCircle2, Terminal, Clock, Bot, Zap, Sliders, Key, Loader2, Plus, Trash2, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { CurrencySymbol } from '../types';
import { InvoiceSettingsView } from './InvoiceSettingsView';
import { fetchWithAuth } from '../utils/api';

interface SettingsViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currency: CurrencySymbol;
  onChangeCurrency: (c: CurrencySymbol) => void;
  onOpenInvoiceSettings: () => void;
  onSettingsUpdated?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  darkMode,
  onToggleDarkMode,
  currency,
  onChangeCurrency,
  onOpenInvoiceSettings,
  onSettingsUpdated,
}) => {
  const [companyName, setCompanyName] = useState('MS Digital Store');
  const [companyTagline, setCompanyTagline] = useState('Your Trusted Digital Solutions Partner');
  const [companyAddress, setCompanyAddress] = useState('Dhaka, Bangladesh');
  const [companyPhone, setCompanyPhone] = useState('+88 01889560141');
  const [whatsappNumber, setWhatsappNumber] = useState('01889560141');
  const [websiteUrl, setWebsiteUrl] = useState('https://msdigitalstore.com');
  const [logoUrl, setLogoUrl] = useState('https://msdigitalstore.com/wp-content/uploads/2026/08/Logo-1024.png');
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
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  
  // SMTP Settings
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  // Premium Default Email Templates
  const DEFAULT_INVOICE_TEMPLATE = `<div style="background-color: #f1f5f9; padding: 35px 15px; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 30px rgba(0,0,0,0.08); border: 1px solid #e2e8f0;">
    <!-- Top Header Banner -->
    <tr>
      <td style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #2563eb 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
        <div style="display: inline-block; background: rgba(255,255,255,0.15); padding: 6px 16px; border-radius: 50px; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.25);">
          Official Invoice Receipt
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">[Company Name]</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #bfdbfe; font-weight: 500;">[Company Tagline]</p>
      </td>
    </tr>
    <!-- Body Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
          Dear <strong style="color: #0f172a;">[Customer Name]</strong>,
        </p>
        <p style="margin: 0 0 22px 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          Your digital product order has been successfully recorded. Below is your complete invoice summary. You can view, verify, or download your full official invoice anytime.
        </p>
        <!-- Order & Payment Summary Card -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 20px 22px;">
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
                  <td style="padding-bottom: 10px; font-size: 12px; color: #64748b; font-weight: 600;">Issue Date:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #1e293b; font-weight: 600; text-align: right;">[Date]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #64748b; font-weight: 600;">Payment Status:</td>
                  <td style="padding-bottom: 10px; font-size: 12px; font-weight: 800; text-align: right; text-transform: uppercase; color: #2563eb;">[Payment Status]</td>
                </tr>
                <tr>
                  <td style="padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 13px; color: #64748b; font-weight: 600;">Total Price:</td>
                  <td style="padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 15px; color: #0f172a; font-weight: 800; text-align: right; font-family: monospace;">[Amount]</td>
                </tr>
                <tr>
                  <td style="padding-top: 6px; font-size: 13px; color: #16a34a; font-weight: 600;">Paid Amount:</td>
                  <td style="padding-top: 6px; font-size: 15px; color: #16a34a; font-weight: 800; text-align: right; font-family: monospace;">[Paid Amount]</td>
                </tr>
                <tr>
                  <td style="padding-top: 6px; font-size: 14px; color: #0f172a; font-weight: 800;">Remaining Due:</td>
                  <td style="padding-top: 6px; font-size: 18px; color: #2563eb; font-weight: 900; text-align: right; font-family: monospace;">[Due Amount]</td>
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
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          🌐 Website: <a href="[Website URL]" target="_blank" style="color: #2563eb; font-weight: 700; text-decoration: none;">[Website URL]</a>
        </p>
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          💬 WhatsApp: <strong>[WhatsApp Number]</strong> &nbsp;|&nbsp; 📞 Phone: <strong>[Company Phone]</strong>
        </p>
        <p style="margin: 0 0 10px 0; font-size: 12px; color: #64748b;">
          📍 Address: <strong>[Company Address]</strong>
        </p>
        <p style="margin: 0; font-size: 11px; color: #94a3b8;">
          © [Current Year] [Company Name]. All rights reserved.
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
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">[Company Name]</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #ffe4e6; font-weight: 500;">[Company Tagline]</p>
      </td>
    </tr>
    <!-- Body Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
          Hello <strong style="color: #0f172a;">[Customer Name]</strong>,
        </p>
        <p style="margin: 0 0 22px 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          This is an official reminder that your subscription for <strong style="color: #e11d48;">[Product Name]</strong> is expiring soon. Please renew your plan on time to avoid service interruption or account suspension.
        </p>
        <!-- Renewal Details Card -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fff5f5; border: 2px solid #fed7aa; border-radius: 16px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 20px 22px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #78350f; font-weight: 700;">Invoice Reference:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #0f172a; font-weight: 800; text-align: right; font-family: monospace;">[Invoice Number]</td>
                </tr>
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
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          🌐 Website: <a href="[Website URL]" target="_blank" style="color: #e11d48; font-weight: 700; text-decoration: none;">[Website URL]</a>
        </p>
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          💬 WhatsApp: <strong>[WhatsApp Number]</strong> &nbsp;|&nbsp; 📞 Phone: <strong>[Company Phone]</strong>
        </p>
        <p style="margin: 0 0 10px 0; font-size: 12px; color: #64748b;">
          📍 Address: <strong>[Company Address]</strong>
        </p>
        <p style="margin: 0; font-size: 11px; color: #a8a29e;">
          © [Current Year] [Company Name]. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</div>`;

  const DEFAULT_DUE_TEMPLATE = `<div style="background-color: #fff7ed; padding: 35px 15px; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 30px rgba(234,88,12,0.12); border: 1px solid #ffedd5;">
    <!-- Top Urgent Header Banner -->
    <tr>
      <td style="background: linear-gradient(135deg, #7c2d12 0%, #ea580c 50%, #f97316 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
        <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 6px 18px; border-radius: 50px; font-size: 11px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.3); color: #ffffff;">
          ⚠️ Urgent: Outstanding Due Payment Notice
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">[Company Name]</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #ffedd5; font-weight: 500;">[Company Tagline]</p>
      </td>
    </tr>
    <!-- Body Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.6;">
          Hello <strong style="color: #0f172a;">[Customer Name]</strong>,
        </p>
        <p style="margin: 0 0 22px 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          This is an official payment notice regarding your pending balance for <strong style="color: #ea580c;">[Product Name]</strong>. Please review your balance breakdown below and complete payment at your earliest convenience to maintain uninterrupted service access.
        </p>
        <!-- Due Breakdown Card -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fffaf5; border: 2px solid #fed7aa; border-radius: 16px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 20px 22px;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #7c2d12; font-weight: 700;">Invoice Reference:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #0f172a; font-weight: 800; text-align: right; font-family: monospace;">[Invoice Number]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #7c2d12; font-weight: 700;">Service / Product:</td>
                  <td style="padding-bottom: 10px; font-size: 14px; color: #0f172a; font-weight: 900; text-align: right;">[Product Name]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #7c2d12; font-weight: 700;">⏳ Due / Expiry Date:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #c2410c; font-weight: 800; text-align: right; font-family: monospace;">[Due Date]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #7c2d12; font-weight: 700;">Total Price:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #64748b; font-weight: 700; text-align: right; font-family: monospace;">[Amount]</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 10px; font-size: 12px; color: #7c2d12; font-weight: 700;">Already Paid:</td>
                  <td style="padding-bottom: 10px; font-size: 13px; color: #16a34a; font-weight: 700; text-align: right; font-family: monospace;">[Paid Amount]</td>
                </tr>
                <tr>
                  <td style="padding-top: 10px; border-top: 1px dashed #fdba74; font-size: 15px; color: #7c2d12; font-weight: 900;">⚠️ Outstanding Due Amount:</td>
                  <td style="padding-top: 10px; border-top: 1px dashed #fdba74; font-size: 24px; color: #ea580c; font-weight: 900; text-align: right; font-family: monospace;">[Due Amount]</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!-- Payment Notice Box -->
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fff7ed; border: 2px solid #fed7aa; border-radius: 14px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px 20px;">
              <div style="font-size: 12px; font-weight: 900; color: #c2410c; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
                💳 পেমেন্ট করার তথ্য (bKash / Nagad / Rocket)
              </div>
              <div style="font-size: 13px; font-weight: 600; color: #7c2d12; line-height: 1.7; white-space: pre-wrap;">[Payment Notice]</div>
            </td>
          </tr>
        </table>
        <!-- CTA Button -->
        <div style="text-align: center; margin: 28px 0 20px 0;">
          <a href="[Invoice Link]" target="_blank" style="background: linear-gradient(135deg, #ea580c 0%, #c2410c 100%); color: #ffffff; font-size: 16px; font-weight: 900; text-decoration: none; padding: 15px 38px; border-radius: 14px; display: inline-block; box-shadow: 0 8px 22px rgba(234,88,12,0.38);">
            💳 Pay Outstanding Due Now
          </a>
        </div>
        <p style="text-align: center; margin: 0; font-size: 12px; color: #94a3b8;">
          Invoice & Payment Link: <a href="[Invoice Link]" style="color: #ea580c; word-break: break-all;">[Invoice Link]</a>
        </p>
      </td>
    </tr>
    <!-- Support Footer -->
    <tr>
      <td style="background-color: #fafaf9; border-top: 1px solid #f2f2f2; padding: 22px 28px; text-align: center;">
        <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #44403c;">Need fast support or assistance?</p>
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          🌐 Website: <a href="[Website URL]" target="_blank" style="color: #ea580c; font-weight: 700; text-decoration: none;">[Website URL]</a>
        </p>
        <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">
          💬 WhatsApp: <strong>[WhatsApp Number]</strong> &nbsp;|&nbsp; 📞 Phone: <strong>[Company Phone]</strong>
        </p>
        <p style="margin: 0 0 10px 0; font-size: 12px; color: #64748b;">
          📍 Address: <strong>[Company Address]</strong>
        </p>
        <p style="margin: 0; font-size: 11px; color: #a8a29e;">
          © [Current Year] [Company Name]. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</div>`;

  const DEFAULT_WA_INVOICE_TPL = `🧾 *OFFICIAL INVOICE RECEIPT*
*{company_name}*

Dear *{customer_name}*,
Thank you for your order! Your digital subscription is active.

📌 *Invoice Summary:*
• Invoice No: *{invoice_number}*
• Product: *{product_name}*
• Issue Date: {purchase_date}
• Payment Status: *{payment_status}*
• Total Price: {total_amount}
• Paid Amount: {paid_amount}
• Account Email: *{account_email}*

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
• Total Amount: {total_amount}
• Paid Amount: {paid_amount}
• 🔴 *Pending Due:* *{due_amount}*
• Due Date: {expire_date}

💳 *Payment Instructions:*
{payment_notice}

🔗 *Online Invoice Receipt:*
{invoice_url}

Please clear the due payment at your earliest convenience to keep your account active.
Thank you!`;

  // Email & WhatsApp Templates State
  const [invoiceEmailTemplate, setInvoiceEmailTemplate] = useState(DEFAULT_INVOICE_TEMPLATE);
  const [reminderEmailTemplate, setReminderEmailTemplate] = useState(DEFAULT_REMINDER_TEMPLATE);
  const [dueEmailTemplate, setDueEmailTemplate] = useState(DEFAULT_DUE_TEMPLATE);

  const [whatsappInvoiceTemplate, setWhatsappInvoiceTemplate] = useState(DEFAULT_WA_INVOICE_TPL);
  const [whatsappReminderTemplate, setWhatsappReminderTemplate] = useState(DEFAULT_WA_REMINDER_TPL);
  const [whatsappDueTemplate, setWhatsappDueTemplate] = useState(DEFAULT_WA_DUE_TPL);

  const [autoWaExpiringSoon, setAutoWaExpiringSoon] = useState(true);
  const [autoWaExpired, setAutoWaExpired] = useState(true);
  const [autoWaDueReminder, setAutoWaDueReminder] = useState(false);
  const [waReminderLeadDays, setWaReminderLeadDays] = useState<number>(3);

  // Gemini AI Chatbot State
  const [chatbotEnabled, setChatbotEnabled] = useState(true);
  const [chatbotGeminiApiKey, setChatbotGeminiApiKey] = useState('');
  const [chatbotModel, setChatbotModel] = useState('gemini-2.0-flash');
  const [chatbotSystemPrompt, setChatbotSystemPrompt] = useState('');
  const [chatbotHumanTakeoverKeywords, setChatbotHumanTakeoverKeywords] = useState('agent,admin,human,কথা বলতে চাই,মানুষের সাথে,সরাসরি কথা,সাপোর্ট');
  const [chatbotIgnoreGroups, setChatbotIgnoreGroups] = useState(true);
  const [chatbotPauseMinutes, setChatbotPauseMinutes] = useState(60);

  // Playground tester state
  const [testBotInput, setTestBotInput] = useState('Google AI Pro এর দাম কত?');
  const [testBotResult, setTestBotResult] = useState<any>(null);
  const [isTestingBot, setIsTestingBot] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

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
        if (data.invoice_email_template !== undefined) setInvoiceEmailTemplate(data.invoice_email_template || DEFAULT_INVOICE_TEMPLATE);
        if (data.reminder_email_template !== undefined) setReminderEmailTemplate(data.reminder_email_template || DEFAULT_REMINDER_TEMPLATE);
        if (data.due_email_template !== undefined) setDueEmailTemplate(data.due_email_template || DEFAULT_DUE_TEMPLATE);
        if (data.whatsapp_invoice_template !== undefined) setWhatsappInvoiceTemplate(data.whatsapp_invoice_template || DEFAULT_WA_INVOICE_TPL);
        if (data.whatsapp_reminder_template !== undefined) setWhatsappReminderTemplate(data.whatsapp_reminder_template || DEFAULT_WA_REMINDER_TPL);
        if (data.whatsapp_due_template !== undefined) setWhatsappDueTemplate(data.whatsapp_due_template || DEFAULT_WA_DUE_TPL);
        if (data.auto_wa_expiring_soon !== undefined) setAutoWaExpiringSoon(Boolean(data.auto_wa_expiring_soon));
        if (data.auto_wa_expired !== undefined) setAutoWaExpired(Boolean(data.auto_wa_expired));
        if (data.auto_wa_due_reminder !== undefined) setAutoWaDueReminder(Boolean(data.auto_wa_due_reminder));
        if (data.wa_reminder_lead_days !== undefined) setWaReminderLeadDays(Number(data.wa_reminder_lead_days) || 3);
        if (data.chatbot_enabled !== undefined) setChatbotEnabled(Boolean(data.chatbot_enabled));
        if (data.chatbot_gemini_api_key !== undefined) setChatbotGeminiApiKey(data.chatbot_gemini_api_key || '');
        if (data.chatbot_model !== undefined) setChatbotModel(data.chatbot_model || 'gemini-2.0-flash');
        if (data.chatbot_system_prompt !== undefined) setChatbotSystemPrompt(data.chatbot_system_prompt || '');
        if (data.chatbot_human_takeover_keywords !== undefined) setChatbotHumanTakeoverKeywords(data.chatbot_human_takeover_keywords || 'agent,admin,human,কথা বলতে চাই,মানুষের সাথে,সরাসরি কথা,সাপোর্ট');
        if (data.chatbot_ignore_groups !== undefined) setChatbotIgnoreGroups(Boolean(data.chatbot_ignore_groups));
        if (data.chatbot_pause_minutes_on_human_reply !== undefined) setChatbotPauseMinutes(Number(data.chatbot_pause_minutes_on_human_reply) || 60);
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
          currency: currencyState,
          smtp_host: smtpHost,
          smtp_port: smtpPort,
          smtp_user: smtpUser,
          smtp_pass: smtpPass,
          invoice_email_template: invoiceEmailTemplate,
          reminder_email_template: reminderEmailTemplate,
          due_email_template: dueEmailTemplate,
          whatsapp_invoice_template: whatsappInvoiceTemplate,
          whatsapp_reminder_template: whatsappReminderTemplate,
          whatsapp_due_template: whatsappDueTemplate,
          auto_wa_expiring_soon: autoWaExpiringSoon,
          auto_wa_expired: autoWaExpired,
          auto_wa_due_reminder: autoWaDueReminder,
          wa_reminder_lead_days: waReminderLeadDays,
          chatbot_enabled: chatbotEnabled ? 1 : 0,
          chatbot_gemini_api_key: chatbotGeminiApiKey,
          chatbot_model: chatbotModel,
          chatbot_system_prompt: chatbotSystemPrompt,
          chatbot_human_takeover_keywords: chatbotHumanTakeoverKeywords,
          chatbot_ignore_groups: chatbotIgnoreGroups ? 1 : 0,
          chatbot_pause_minutes_on_human_reply: chatbotPauseMinutes
        }),
      });
      
      if (res.ok) {
        onChangeCurrency(currencyState);
        setSaveSuccessMessage('Settings, WhatsApp & Chatbot saved successfully!');
        if (onSettingsUpdated) {
          onSettingsUpdated();
        }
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetchWithAuth('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.url) {
        setLogoUrl(data.url);
      } else {
        alert('Upload failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      alert('Upload error: ' + err.message);
    } finally {
      setIsUploadingLogo(false);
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

  const insertVariable = (variable: string, target: 'invoice' | 'reminder' | 'due') => {
    if (target === 'invoice') {
      setInvoiceEmailTemplate(prev => prev + ' ' + variable);
    } else if (target === 'reminder') {
      setReminderEmailTemplate(prev => prev + ' ' + variable);
    } else {
      setDueEmailTemplate(prev => prev + ' ' + variable);
    }
  };

  const [activeTab, setActiveTab] = useState<'organization' | 'preferences' | 'invoice' | 'email' | 'whatsapp' | 'facebook' | 'quick_replies' | 'chatbot'>('organization');
  const [waStatus, setWaStatus] = useState<any>(null);
  const [isWaConnecting, setIsWaConnecting] = useState(false);

  // Facebook 1-Click Login State
  const [fbStatus, setFbStatus] = useState<any>(null);
  const [is1ClickLoggingIn, setIs1ClickLoggingIn] = useState(false);
  const [isFetchingPages, setIsFetchingPages] = useState(false);
  const [fetchedFbPages, setFetchedFbPages] = useState<any[]>([]);
  const [isPageSelectorOpen, setIsPageSelectorOpen] = useState(false);
  const [isAppIdConfigModalOpen, setIsAppIdConfigModalOpen] = useState(false);
  const [isConnectingFbPage, setIsConnectingFbPage] = useState(false);
  const [showManualFbConfig, setShowManualFbConfig] = useState(false);
  const [isConnectingFb, setIsConnectingFb] = useState(false);

  const [fbPageIdInput, setFbPageIdInput] = useState('');
  const [fbPageTokenInput, setFbPageTokenInput] = useState('');
  const [fbPageNameInput, setFbPageNameInput] = useState('MS Digital Store');
  const [fbAppIdInput, setFbAppIdInput] = useState('');
  const [fbAppSecretInput, setFbAppSecretInput] = useState('');

  // Quick Replies Manager State
  const [settingsQuickReplies, setSettingsQuickReplies] = useState<any[]>([]);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [editingQrId, setEditingQrId] = useState<string | null>(null);
  const [qrFormLabel, setQrFormLabel] = useState('');
  const [qrFormShortcut, setQrFormShortcut] = useState('');
  const [qrFormText, setQrFormText] = useState('');
  const [isSavingQr, setIsSavingQr] = useState(false);

  const fetchWaStatus = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/status');
      if (res.ok) {
        const data = await res.json();
        setWaStatus(data);
      }
    } catch (e) {}
  };

  const fetchFbStatus = async () => {
    try {
      const res = await fetchWithAuth('/api/facebook/status');
      if (res.ok) {
        const data = await res.json();
        setFbStatus(data);
        if (data.pageId && !fbPageIdInput) setFbPageIdInput(data.pageId);
        if (data.pageName && !fbPageNameInput) setFbPageNameInput(data.pageName);
        if (data.appId && !fbAppIdInput) setFbAppIdInput(data.appId);
        if (data.appSecret && !fbAppSecretInput) setFbAppSecretInput(data.appSecret);
      }
    } catch (e) {}
  };

  const fetchSettingsQuickReplies = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/quick-replies');
      if (res.ok) {
        const data = await res.json();
        setSettingsQuickReplies(data.quickReplies || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchWaStatus();
    fetchFbStatus();
    fetchSettingsQuickReplies();
    const interval = setInterval(() => {
      fetchWaStatus();
      fetchFbStatus();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleTrigger1ClickFbLogin = () => {
    const activeAppId = fbStatus?.appId || fbAppIdInput;
    if (!activeAppId || !activeAppId.trim()) {
      setIsAppIdConfigModalOpen(true);
      return;
    }

    const redirectUri = encodeURIComponent(window.location.origin + '/oauth_callback.html');
    const scope = 'pages_show_list,pages_read_engagement,pages_manage_metadata,pages_messaging,instagram_basic,instagram_manage_messages';
    const authUrl = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${activeAppId.trim()}&redirect_uri=${redirectUri}&scope=${scope}&response_type=token`;

    const width = 640;
    const height = 740;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    setIs1ClickLoggingIn(true);
    const popup = window.open(authUrl, 'facebook_oauth', `width=${width},height=${height},top=${top},left=${left}`);
    if (!popup || popup.closed || typeof popup.closed === 'undefined') {
      setIs1ClickLoggingIn(false);
      alert('Popup was blocked by your browser. Please allow popups for localhost to use 1-Click Facebook Login.');
    }
  };

  const handleSaveAppId = async () => {
    if (!fbAppIdInput.trim()) {
      alert('Please enter your Facebook App ID.');
      return;
    }
    try {
      const res = await fetchWithAuth('/api/facebook/save-app-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId: fbAppIdInput.trim(), appSecret: fbAppSecretInput.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setFbStatus(data.config);
        setIsAppIdConfigModalOpen(false);
        setTimeout(handleTrigger1ClickFbLogin, 300);
      }
    } catch (e: any) {
      alert('Error saving App ID: ' + e.message);
    }
  };

  const handleSelectAndConnectPage = async (page: any) => {
    setIsConnectingFbPage(true);
    try {
      const res = await fetchWithAuth('/api/facebook/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: page.id,
          pageName: page.name,
          pageAccessToken: page.accessToken,
          pageAvatar: page.avatar,
          appId: fbStatus?.appId || fbAppIdInput,
          appSecret: fbStatus?.appSecret || fbAppSecretInput,
          instagramAccountId: page.instagramBusinessAccount
        })
      });
      const data = await res.json();
      if (data.success) {
        setFbStatus(data.config);
        setIsPageSelectorOpen(false);
        alert(`🎉 "${page.name}" Page Connected Successfully!`);
      } else {
        alert('Failed to connect page: ' + (data.error || 'Check permissions'));
      }
    } catch (e: any) {
      alert('Error connecting page: ' + e.message);
    } finally {
      setIsConnectingFbPage(false);
    }
  };

  useEffect(() => {
    const handleOAuthMessage = async (e: MessageEvent) => {
      if (e.data?.type === 'FB_AUTH_SUCCESS' && e.data.token) {
        setIs1ClickLoggingIn(false);
        setIsFetchingPages(true);
        try {
          const res = await fetchWithAuth('/api/facebook/fetch-pages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userAccessToken: e.data.token })
          });
          const data = await res.json();
          if (data.success && data.pages?.length > 0) {
            setFetchedFbPages(data.pages);
            setIsPageSelectorOpen(true);
          } else {
            alert('No Facebook Pages found for this account. Make sure you are an Admin of the page.');
          }
        } catch (err: any) {
          alert('Error fetching Facebook pages: ' + err.message);
        } finally {
          setIsFetchingPages(false);
        }
      } else if (e.data?.type === 'FB_AUTH_ERROR') {
        setIs1ClickLoggingIn(false);
        alert('Facebook Login Cancelled: ' + (e.data.error || ''));
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [fbStatus, fbAppIdInput, fbAppSecretInput]);

  const handleWaConnect = async (forceNew = false) => {
    setIsWaConnecting(true);
    try {
      const res = await fetchWithAuth('/api/whatsapp/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceNew }),
      });
      const data = await res.json();
      if (data.success) {
        setWaStatus(data);
      }
    } catch (e) {} finally {
      setIsWaConnecting(false);
    }
  };

  const handleWaDisconnect = async () => {
    if (!confirm('Disconnect and reset WhatsApp session?')) return;
    try {
      await fetchWithAuth('/api/whatsapp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullLogout: true }),
      });
      fetchWaStatus();
    } catch (e) {}
  };

  const handleConnectFb = async () => {
    if (!fbPageIdInput.trim() || !fbPageTokenInput.trim()) {
      alert('Please enter Facebook Page ID and Page Access Token');
      return;
    }
    setIsConnectingFb(true);
    try {
      const res = await fetchWithAuth('/api/facebook/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: fbPageIdInput.trim(),
          pageName: fbPageNameInput.trim() || 'MS Digital Store',
          pageAccessToken: fbPageTokenInput.trim(),
          appId: fbAppIdInput.trim(),
          appSecret: fbAppSecretInput.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setFbStatus(data.config);
        alert('🎉 Facebook Page connected successfully!');
      } else {
        alert('Failed to connect Facebook Page: ' + (data.error || 'Check credentials'));
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsConnectingFb(false);
    }
  };

  const handleDisconnectFb = async () => {
    if (!confirm('Are you sure you want to disconnect Facebook Page?')) return;
    try {
      await fetchWithAuth('/api/facebook/disconnect', { method: 'POST' });
      fetchFbStatus();
      setFbPageTokenInput('');
    } catch (e) {}
  };

  const handleOpenAddQrModal = () => {
    setEditingQrId(null);
    setQrFormLabel('');
    setQrFormShortcut('/');
    setQrFormText('');
    setIsQrModalOpen(true);
  };

  const handleOpenEditQrModal = (item: any) => {
    setEditingQrId(item.id);
    setQrFormLabel(item.label);
    setQrFormShortcut(item.shortcut);
    setQrFormText(item.text);
    setIsQrModalOpen(true);
  };

  const handleSaveQrItem = async () => {
    if (!qrFormLabel.trim() || !qrFormText.trim()) {
      alert('Please fill in label and message text');
      return;
    }
    const cleanShortcut = qrFormShortcut.trim().startsWith('/')
      ? qrFormShortcut.trim()
      : '/' + qrFormShortcut.trim();

    let updatedList: any[] = [];
    if (editingQrId) {
      updatedList = settingsQuickReplies.map(qr =>
        qr.id === editingQrId
          ? { ...qr, label: qrFormLabel.trim(), shortcut: cleanShortcut, text: qrFormText.trim() }
          : qr
      );
    } else {
      const newId = 'qr_' + Date.now();
      updatedList = [
        ...settingsQuickReplies,
        { id: newId, label: qrFormLabel.trim(), shortcut: cleanShortcut, text: qrFormText.trim() }
      ];
    }

    setIsSavingQr(true);
    try {
      const res = await fetchWithAuth('/api/whatsapp/quick-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickReplies: updatedList })
      });
      const data = await res.json();
      if (data.success) {
        setSettingsQuickReplies(data.quickReplies);
        setIsQrModalOpen(false);
      }
    } catch (e: any) {
      alert('Error saving shortcut: ' + e.message);
    } finally {
      setIsSavingQr(false);
    }
  };

  const handleDeleteQrItem = async (id: string, label: string) => {
    if (!confirm(`Are you sure you want to delete the "${label}" shortcut?`)) return;
    const updatedList = settingsQuickReplies.filter(qr => qr.id !== id);
    try {
      const res = await fetchWithAuth('/api/whatsapp/quick-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickReplies: updatedList })
      });
      const data = await res.json();
      if (data.success) {
        setSettingsQuickReplies(data.quickReplies);
      }
    } catch (e: any) {
      alert('Error deleting shortcut: ' + e.message);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-full xl:px-8 2xl:px-12 mx-auto animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            System Settings & Configurations
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Customize organization details, WhatsApp & Facebook connection, quick replies, AI chatbot, email server, and templates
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
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl px-5 py-2.5 text-sm font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95 cursor-pointer"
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
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'organization' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Users className="w-4 h-4" /> Organization Info
          </button>
          <button 
            onClick={() => setActiveTab('whatsapp')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'whatsapp' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <MessageSquare className="w-4 h-4" /> WhatsApp Connection
          </button>
          <button 
            onClick={() => setActiveTab('facebook')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'facebook' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Globe className="w-4 h-4" /> 🔵 Facebook & Messenger
          </button>
          <button 
            onClick={() => setActiveTab('quick_replies')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'quick_replies' ? 'bg-teal-600 text-white shadow-md shadow-teal-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Zap className="w-4 h-4" /> 💬 Quick Replies & ( / )
          </button>
          <button 
            onClick={() => setActiveTab('chatbot')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'chatbot' ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Bot className="w-4 h-4" /> 🤖 AI Chatbot Engine
          </button>
          <button 
            onClick={() => setActiveTab('invoice')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'invoice' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <FileText className="w-4 h-4" /> Invoice Customization
          </button>
          <button 
            onClick={() => setActiveTab('email')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'email' ? 'bg-rose-600 text-white shadow-md shadow-rose-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Mail className="w-4 h-4" /> Email & SMTP Setup
          </button>
          <button 
            onClick={() => setActiveTab('preferences')} 
            className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${activeTab === 'preferences' ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}
          >
            <Settings className="w-4 h-4" /> System Preferences
          </button>
        </div>

        {/* Settings Content Area */}
        <div className="flex-1 w-full space-y-6">
          
          {/* ORGANIZATION INFO TAB */}
          {activeTab === 'organization' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* BRAND & LOGO / FAVICON CUSTOMIZATION CARD */}
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-500" />
                      Brand Identity, CRM Name & Logo / Favicon
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Customize your CRM brand title, favicon tab icon, sidebar branding, and invoice header
                    </p>
                  </div>
                  <span className="px-3 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-full text-xs font-bold self-start sm:self-auto">
                    Live Dynamic Sync
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column: Form Controls */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                        Company / CRM Name *
                      </label>
                      <input 
                        type="text" 
                        value={companyName} 
                        onChange={e => setCompanyName(e.target.value)} 
                        className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                        placeholder="e.g. MS Digital Store"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                        CRM Subtitle / Tagline
                      </label>
                      <input 
                        type="text" 
                        value={companyTagline} 
                        onChange={e => setCompanyTagline(e.target.value)} 
                        className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                        placeholder="e.g. Your Trusted Digital Solutions Partner"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                        Logo & Favicon Image URL
                      </label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={logoUrl} 
                          onChange={e => setLogoUrl(e.target.value)} 
                          className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                          placeholder="https://.../logo.png"
                        />
                        <input
                          type="file"
                          ref={logoFileInputRef}
                          onChange={handleLogoUpload}
                          accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon,image/vnd.microsoft.icon"
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => logoFileInputRef.current?.click()}
                          disabled={isUploadingLogo}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {isUploadingLogo ? 'Uploading...' : 'Upload Logo'}
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Supported: PNG, JPG, SVG, ICO, WebP. This logo will also be used as the browser tab favicon.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                        Invoice Logo Height: <span className="text-blue-600 font-bold font-mono">{logoHeight}px</span>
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

                  {/* Right Column: Live Previews */}
                  <div className="space-y-4 bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-blue-500" /> Live Brand Previews
                    </p>

                    {/* 1. Browser Tab Favicon Preview */}
                    <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-3 shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1.5">
                        1. Browser Tab & Favicon Preview
                      </span>
                      <div className="flex items-center gap-2 bg-gray-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 max-w-sm">
                        {logoUrl ? (
                          <img 
                            src={logoUrl} 
                            alt="Favicon" 
                            className="w-4 h-4 object-contain shrink-0" 
                            onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                        ) : (
                          <Store className="w-4 h-4 text-blue-500 shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">
                          {companyName || 'MS Digital Store'} CRM
                        </span>
                        <X className="w-3 h-3 text-gray-400 ml-auto shrink-0" />
                      </div>
                    </div>

                    {/* 2. Sidebar Header Preview */}
                    <div className="bg-[#111827] dark:bg-slate-950 border border-gray-800 rounded-xl p-3.5 text-gray-300 shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-2">
                        2. Sidebar Brand Header Preview
                      </span>
                      <div className="flex items-center gap-3">
                        {logoUrl ? (
                          <div className="w-9 h-9 rounded-xl bg-white/10 dark:bg-slate-900 border border-gray-700/60 p-1 flex items-center justify-center shadow-xs shrink-0 overflow-hidden">
                            <img 
                              src={logoUrl} 
                              alt="Logo" 
                              className="w-full h-full object-contain"
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs shrink-0">
                            <Store className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-white font-bold text-sm leading-tight truncate">
                            {companyName || 'MS Digital Store'}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-medium truncate mt-0.5">
                            {companyTagline || 'Enterprise Admin'}
                          </p>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              {/* CONTACT & ORGANIZATION DETAILS CARD */}
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center justify-between mb-2">
                  Contact & Business Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          {/* WHATSAPP AUTOMATION & TEMPLATES TAB */}
          {activeTab === 'whatsapp' && (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-emerald-500" /> WhatsApp Automation & Templates
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Manage your connected WhatsApp number, custom product message templates, and automated renewal triggers
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fetchWaStatus()}
                    className="p-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-bold hover:bg-gray-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Refresh Status
                  </button>
                </div>
              </div>

              {/* 1. Device Connection Status Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40 dark:from-emerald-950/20 dark:via-slate-900 dark:to-slate-900 border border-emerald-200 dark:border-emerald-900/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 shrink-0">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-gray-900 dark:text-white text-sm">
                        WhatsApp Web Multi-Device
                      </h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        waStatus?.status === 'CONNECTED'
                          ? 'bg-emerald-500 text-white shadow-xs animate-pulse'
                          : waStatus?.status === 'WAITING_QR'
                          ? 'bg-amber-500 text-white'
                          : 'bg-rose-500 text-white'
                      }`}>
                        {waStatus?.status || 'DISCONNECTED'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {waStatus?.connectedUser?.phone
                        ? `Connected Number: +${waStatus.connectedUser.phone} (${waStatus.connectedUser.name || 'MS Digital Store'})`
                        : waStatus?.status === 'WAITING_QR'
                        ? 'Waiting for QR Code scan from mobile WhatsApp app'
                        : 'No active session. Scan QR Code to connect.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-stretch md:self-auto">
                  {waStatus?.status === 'CONNECTED' ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const testPhone = prompt('Enter recipient phone number to test WhatsApp message:');
                          if (!testPhone) return;
                          const res = await fetchWithAuth('/api/whatsapp/send', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              phone: testPhone,
                              message: `✅ *WhatsApp CRM Integration Verified!*\n\nHello! This is a test confirmation from *${companyName}* CRM. Your WhatsApp connection is fully operational! 🚀`
                            })
                          });
                          const data = await res.json();
                          if (data.success) alert('✅ Test message delivered successfully to ' + testPhone);
                          else alert('❌ Failed: ' + (data.error || 'Check server connection'));
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        ⚡ Send Test Ping
                      </button>
                      <button
                        type="button"
                        onClick={handleWaDisconnect}
                        className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/50 text-rose-600 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleWaConnect(false)}
                      disabled={isWaConnecting}
                      className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-emerald-600/30 cursor-pointer disabled:opacity-50"
                    >
                      {isWaConnecting ? 'Generating QR...' : 'Link WhatsApp (Scan QR)'}
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Automated Background Triggers */}
              <div className="border border-gray-100 dark:border-slate-800 rounded-2xl p-5 bg-gray-50/40 dark:bg-slate-800/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-800 dark:text-gray-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" /> Automated Cron WhatsApp Triggers
                    </h4>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      CRM will automatically send messages in background according to these rules
                    </p>
                  </div>
                </div>

                {/* Reminder Timing Lead Days Selector */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-3.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-2xs">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Subscription Expiry Reminder Timing (কত দিন আগে রিমাইন্ডার যাবে)
                    </label>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      গ্রাহককে মেয়াদ শেষ হওয়ার কত দিন আগে স্বয়ংক্রিয়ভাবে রিনিউয়াল রিমাইন্ডার মেসেজ পাঠাতে চান সিলেক্ট করুন।
                    </p>
                  </div>
                  <select
                    value={waReminderLeadDays}
                    onChange={e => setWaReminderLeadDays(Number(e.target.value))}
                    className="p-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-extrabold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer min-w-[200px]"
                  >
                    <option value={1}>1 Day Before (১ দিন আগে)</option>
                    <option value={2}>2 Days Before (২ দিন আগে)</option>
                    <option value={3}>3 Days Before (৩ দিন আগে - ডিফল্ট)</option>
                    <option value={5}>5 Days Before (৫ দিন আগে)</option>
                    <option value={7}>7 Days Before (৭ দিন আগে)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:border-emerald-400 transition-colors">
                    <input
                      type="checkbox"
                      checked={autoWaExpiringSoon}
                      onChange={e => setAutoWaExpiringSoon(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white">⏰ {waReminderLeadDays}-Day Expiry Alert</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Auto-send WhatsApp reminder {waReminderLeadDays} days before renewal date.</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:border-emerald-400 transition-colors">
                    <input
                      type="checkbox"
                      checked={autoWaExpired}
                      onChange={e => setAutoWaExpired(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white">🛑 Expired Notice</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Auto-send WhatsApp notice on the exact day subscription expires.</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:border-emerald-400 transition-colors">
                    <input
                      type="checkbox"
                      checked={autoWaDueReminder}
                      onChange={e => setAutoWaDueReminder(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white">💰 Due Balance Reminder</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Auto-send payment notice for customers with pending due.</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* 3. WhatsApp Templates Customization */}
              <div className="space-y-5">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-800 dark:text-gray-200">
                    WhatsApp Message Templates (Editable Text & Markdown)
                  </h4>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Customize your templates using WhatsApp formatting (<code>*bold*</code>, <code>_italic_</code>, <code>~strike~</code>) and dynamic placeholders.
                  </p>
                </div>

                {/* Template 1: Invoice Receipt */}
                <div className="border border-gray-100 dark:border-slate-800 p-4 rounded-2xl bg-gray-50/40 dark:bg-slate-800/30 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" /> 📋 Official Invoice & Order Receipt Template
                    </label>
                    <button
                      type="button"
                      onClick={() => setWhatsappInvoiceTemplate(DEFAULT_WA_INVOICE_TPL)}
                      className="text-xs text-gray-500 hover:text-blue-600 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {['{customer_name}', '{product_name}', '{invoice_number}', '{purchase_date}', '{payment_status}', '{total_amount}', '{paid_amount}', '{due_amount}', '{account_email}', '{invoice_url}', '{company_name}', '{company_phone}'].map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setWhatsappInvoiceTemplate(prev => prev + ' ' + tag)}
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-md transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={8}
                    value={whatsappInvoiceTemplate}
                    onChange={e => setWhatsappInvoiceTemplate(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none leading-relaxed"
                  />
                </div>

                {/* Template 2: Renewal / Expiring Alert */}
                <div className="border border-gray-100 dark:border-slate-800 p-4 rounded-2xl bg-gray-50/40 dark:bg-slate-800/30 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> ⏰ Subscription Expiring Soon / Renewal Alert
                    </label>
                    <button
                      type="button"
                      onClick={() => setWhatsappReminderTemplate(DEFAULT_WA_REMINDER_TPL)}
                      className="text-xs text-gray-500 hover:text-amber-600 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {['{customer_name}', '{product_name}', '{expire_date}', '{days_left}', '{invoice_number}', '{invoice_url}', '{company_name}'].map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setWhatsappReminderTemplate(prev => prev + ' ' + tag)}
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-md transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={8}
                    value={whatsappReminderTemplate}
                    onChange={e => setWhatsappReminderTemplate(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 outline-none leading-relaxed"
                  />
                </div>

                {/* Template 3: Due Payment Notice */}
                <div className="border border-rose-200 dark:border-rose-950/60 p-4 rounded-2xl bg-rose-50/30 dark:bg-slate-800/40 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> 💰 Due Balance & Mobile Payment Notice
                    </label>
                    <button
                      type="button"
                      onClick={() => setWhatsappDueTemplate(DEFAULT_WA_DUE_TPL)}
                      className="text-xs text-gray-500 hover:text-rose-600 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {['{customer_name}', '{product_name}', '{invoice_number}', '{total_amount}', '{paid_amount}', '{due_amount}', '{expire_date}', '{payment_notice}', '{invoice_url}', '{company_name}'].map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setWhatsappDueTemplate(prev => prev + ' ' + tag)}
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-md transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={8}
                    value={whatsappDueTemplate}
                    onChange={e => setWhatsappDueTemplate(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-rose-500 outline-none leading-relaxed"
                  />
                </div>
              </div>

            </div>
          )}

          {/* AI CHATBOT ENGINE (GEMINI POWERED) TAB */}
          {activeTab === 'chatbot' && (
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6 animate-in fade-in duration-200">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="font-black text-gray-900 dark:text-white text-base flex items-center gap-2">
                    <Bot className="w-5 h-5 text-purple-600" /> Google Gemini AI Sales & Support Engine
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    24/7 intelligent automated customer replies on WhatsApp with live Product Catalog knowledge & direct website order links
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    chatbotEnabled && chatbotGeminiApiKey
                      ? 'bg-emerald-500 text-white animate-pulse'
                      : 'bg-amber-500 text-white'
                  }`}>
                    {chatbotEnabled && chatbotGeminiApiKey ? '● AI Bot Online' : '⚠️ Setup Required'}
                  </span>
                </div>
              </div>

              {/* Master Switch Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-50/70 via-indigo-50/40 to-blue-50/50 dark:from-purple-950/30 dark:via-indigo-950/20 dark:to-slate-900 border border-purple-200 dark:border-purple-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-purple-600/30 shrink-0">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-gray-900 dark:text-white text-sm">
                      WhatsApp AI Auto-Responder
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Automatically greet customers, pitch products with highlights, and guide them to your website order page
                    </p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={chatbotEnabled}
                    onChange={(e) => setChatbotEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              {/* Google Gemini API Key Input (Auto-detecting best model) */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Google Gemini API Key <span className="text-rose-500">*</span>
                  </label>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Get Free Gemini API Key <Sparkles className="w-3 h-3" />
                  </a>
                </div>
                <div className="relative">
                  <Key className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={chatbotGeminiApiKey}
                    onChange={(e) => setChatbotGeminiApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full pl-9 pr-10 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-mono text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400">
                  গুগল এআই স্টুডিও (Google AI Studio) থেকে সম্পূর্ণ ফ্রিতে পাওয়া জেমিনি এপিআই কি দিন। সিস্টেম স্বয়ংক্রিয়ভাবে সেরা ও দ্রুততম AI মডেল দিয়ে কাজ চালাবে।
                </p>
              </div>

              {/* Smart Product Knowledge Strategy Info Box */}
              <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs space-y-1.5">
                <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 font-black">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Website-Driven Sales Funnel Activated</span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  The AI Bot automatically syncs with your <strong>Product Catalog</strong>. When a customer asks about a service or price (e.g. <em>Google AI Pro, Netflix, Canva Pro</em>), the bot shares the 2-3 key highlights, informs them about dynamic flash discounts, and <strong>sends your direct website product link</strong> to complete the order on your website.
                </p>
              </div>

              {/* Human Takeover & Safety Rules */}
              <div className="border border-gray-100 dark:border-slate-800 p-5 rounded-2xl bg-gray-50/40 dark:bg-slate-800/20 space-y-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-purple-600" /> Human Takeover & Safeguard Rules
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Human Pause Minutes */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Auto-Pause Duration on Human Reply (Minutes)
                    </label>
                    <input
                      type="number"
                      min="10"
                      max="1440"
                      value={chatbotPauseMinutes}
                      onChange={(e) => setChatbotPauseMinutes(Number(e.target.value))}
                      className="w-full p-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">When an admin types a reply from CRM, the bot pauses auto-replies for this customer.</p>
                  </div>

                  {/* Human Handover Keywords */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Human Handover Keywords (Comma Separated)
                    </label>
                    <input
                      type="text"
                      value={chatbotHumanTakeoverKeywords}
                      onChange={(e) => setChatbotHumanTakeoverKeywords(e.target.value)}
                      placeholder="agent, admin, human, কথা বলতে চাই, মানুষের সাথে"
                      className="w-full p-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">If a customer types these keywords, the bot politely alerts them that a human is coming.</p>
                  </div>
                </div>

                {/* Ignore Group Chats */}
                <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={chatbotIgnoreGroups}
                    onChange={(e) => setChatbotIgnoreGroups(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    Ignore WhatsApp Group Messages (Do not auto-reply in group chats)
                  </span>
                </label>
              </div>

              {/* LIVE SIMULATOR & TESTER (PLAYGROUND) */}
              <div className="border border-purple-200 dark:border-purple-900/60 p-5 rounded-3xl bg-gradient-to-b from-purple-50/30 to-white dark:from-slate-900 dark:to-slate-950 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-950 dark:text-purple-300 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-purple-600" /> Test AI Chatbot (Live Simulator)
                  </h4>
                  <span className="text-[10px] font-bold text-gray-400">Tests live response using current catalog & prompt</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={testBotInput}
                    onChange={(e) => setTestBotInput(e.target.value)}
                    placeholder="Type a test customer message (e.g. Google AI Pro এর দাম কত?)"
                    className="flex-1 p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!testBotInput.trim()) return;
                      setIsTestingBot(true);
                      setTestBotResult(null);
                      try {
                        const res = await fetchWithAuth('/api/chatbot/test', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            message: testBotInput,
                            apiKey: chatbotGeminiApiKey,
                            systemPrompt: chatbotSystemPrompt
                          }),
                        });
                        const data = await res.json();
                        setTestBotResult(data);
                      } catch (err: any) {
                        setTestBotResult({ success: false, error: err.message });
                      } finally {
                        setIsTestingBot(false);
                      }
                    }}
                    disabled={isTestingBot}
                    className="px-5 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-extrabold transition-all shadow-md shadow-purple-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isTestingBot ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{isTestingBot ? 'Thinking...' : 'Test AI Reply'}</span>
                  </button>
                </div>

                {/* Simulated Response Box */}
                {testBotResult && (
                  <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1">
                        <Bot className="w-3.5 h-3.5" /> AI Chatbot Response
                      </span>
                      {testBotResult.responseTimeMs && (
                        <span className="text-[10px] font-mono text-gray-400">
                          ⚡ {testBotResult.responseTimeMs}ms
                        </span>
                      )}
                    </div>

                    {testBotResult.success ? (
                      <div className="p-3 bg-gray-50 dark:bg-slate-900 rounded-xl text-xs leading-relaxed whitespace-pre-wrap text-gray-900 dark:text-gray-100 font-sans border border-gray-100 dark:border-slate-800">
                        {testBotResult.reply}
                      </div>
                    ) : (
                      <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-300">
                        ❌ Error: {testBotResult.error}
                      </div>
                    )}
                  </div>
                )}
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
                        '[Payment Status]',
                        '[Amount]', 
                        '[Paid Amount]',
                        '[Due Amount]',
                        '[Invoice Link]', 
                        '[Account Details]', 
                        '[Company Name]', 
                        '[Company Tagline]',
                        '[Company Address]',
                        '[Company Phone]', 
                        '[WhatsApp Number]',
                        '[Website URL]',
                        '[Current Year]'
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
                        '[Due Date]',
                        '[Amount]', 
                        '[Paid Amount]',
                        '[Due Amount]',
                        '[Invoice Link]', 
                        '[Payment Notice]', 
                        '[Company Name]', 
                        '[Company Tagline]',
                        '[Company Address]',
                        '[Company Phone]', 
                        '[WhatsApp Number]',
                        '[Website URL]',
                        '[Current Year]'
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

                  {/* Due Payment Notice Template (NEW) */}
                  <div className="border border-orange-200 dark:border-orange-950/60 p-4 rounded-2xl bg-orange-50/40 dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="block text-xs font-bold text-orange-900 dark:text-orange-300 flex items-center gap-1.5">
                        <span>⚠️ Due Payment Notice Email Template (HTML)</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500 text-white uppercase tracking-wider">New</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => setDueEmailTemplate(DEFAULT_DUE_TEMPLATE)} 
                          className="text-xs text-gray-500 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 font-semibold flex items-center gap-1 bg-gray-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          title="Reset to Premium Default Template"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset Default
                        </button>
                        <button 
                          onClick={() => setPreviewHtml(dueEmailTemplate)} 
                          className="text-xs text-orange-600 dark:text-orange-400 hover:text-orange-700 font-bold flex items-center gap-1 bg-orange-100 dark:bg-orange-950/60 px-2.5 py-1 rounded-lg cursor-pointer"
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
                        '[Due Date]',
                        '[Date]',
                        '[Payment Status]',
                        '[Amount]', 
                        '[Paid Amount]',
                        '[Due Amount]',
                        '[Invoice Link]', 
                        '[Payment Notice]', 
                        '[Company Name]', 
                        '[Company Tagline]',
                        '[Company Address]',
                        '[Company Phone]', 
                        '[WhatsApp Number]',
                        '[Website URL]',
                        '[Current Year]'
                      ].map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => insertVariable(tag, 'due')}
                          className="text-[11px] font-mono font-semibold px-2 py-0.5 bg-white dark:bg-slate-700 border border-orange-200 dark:border-orange-900/40 hover:bg-orange-100 dark:hover:bg-orange-900/40 text-orange-800 dark:text-orange-300 hover:text-orange-600 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <span>+</span> {tag}
                        </button>
                      ))}
                    </div>

                    <textarea 
                      value={dueEmailTemplate} 
                      onChange={e => setDueEmailTemplate(e.target.value)} 
                      rows={8}
                      className="w-full border border-orange-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-mono focus:ring-2 focus:ring-orange-500 focus:outline-none" 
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

          {/* WHATSAPP CONNECTION TAB */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-emerald-500" /> WhatsApp Web Connection & Device Manager
                    </h3>
                    <p className="text-xs text-gray-500">Scan QR Code to link your WhatsApp phone for 100% free automated renewal alerts & direct invoicing.</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                      waStatus?.status === 'CONNECTED'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                        : waStatus?.status === 'WAITING_QR'
                        ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 animate-pulse'
                        : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${waStatus?.status === 'CONNECTED' ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
                    <span>{waStatus?.status || 'DISCONNECTED'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Left Column: QR Code or Connected Device Card */}
                  <div className="bg-gray-50 dark:bg-slate-800/40 p-6 rounded-2xl border border-gray-200 dark:border-slate-700 flex flex-col items-center justify-center text-center space-y-4">
                    {waStatus?.status === 'CONNECTED' ? (
                      <div className="space-y-4 py-4 w-full">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                          <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="font-black text-lg text-gray-900 dark:text-white">WhatsApp Linked & Active</h4>
                          <p className="text-xs text-gray-500 font-mono mt-1">
                            +{waStatus.connectedUser?.phone || 'Linked'} ({waStatus.connectedUser?.name || 'Account'})
                          </p>
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                            Platform: Baileys Web Multi-Device • Connected: {waStatus.connectionTime ? new Date(waStatus.connectionTime).toLocaleTimeString() : 'Active'}
                          </p>
                        </div>

                        <div className="pt-2 flex justify-center gap-3">
                          <button
                            onClick={handleWaDisconnect}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-300 dark:border-rose-800 hover:bg-rose-100 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" /> Disconnect WhatsApp
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 w-full flex flex-col items-center">
                        <div className="p-3 bg-white rounded-2xl border-2 border-dashed border-emerald-400/60 shadow-inner flex flex-col items-center justify-center min-h-[220px] w-full max-w-[240px]">
                          {waStatus?.qrCodeDataUrl ? (
                            <img
                              src={waStatus.qrCodeDataUrl}
                              alt="WhatsApp QR Code"
                              className="w-48 h-48 object-contain rounded-lg"
                            />
                          ) : isWaConnecting ? (
                            <div className="py-8 space-y-2">
                              <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin mx-auto" />
                              <p className="text-[11px] text-gray-500 font-medium">Generating QR...</p>
                            </div>
                          ) : (
                            <div className="py-8 space-y-2">
                              <QrCode className="w-10 h-10 text-gray-400 mx-auto" />
                              <p className="text-[11px] text-gray-500 font-medium">No QR Code generated</p>
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => handleWaConnect(true)}
                          disabled={isWaConnecting}
                          className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md shadow-emerald-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isWaConnecting ? 'animate-spin' : ''}`} />
                          {isWaConnecting ? 'Generating...' : 'Generate New QR Code'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Step-by-Step Instructions & Diagnostics */}
                  <div className="space-y-4">
                    <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-500" /> মোবাইলে স্ক্যান করার নিয়ম (Step-by-Step)
                      </h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <li>আপনার ফোনের <strong>WhatsApp</strong> অ্যাপটি চালু করুন।</li>
                        <li>উপরে ডানপাশের <strong>3 Dots (⋮)</strong> মেনু অথবা <strong>Settings</strong>-এ চাপ দিন।</li>
                        <li><strong>Linked Devices</strong> &gt; <strong>Link a Device</strong> এ চাপুন।</li>
                        <li>ফোনের ক্যামেরা দিয়ে পাশের QR কোডটি স্ক্যান করে নিন।</li>
                      </ol>
                    </div>

                    {waStatus?.lastError && (
                      <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-1.5">
                        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                          <span>Last Diagnostic Alert: [{waStatus.lastError.code}]</span>
                        </div>
                        <p className="text-xs text-rose-900 dark:text-rose-200">
                          {waStatus.lastError.message}
                        </p>
                        <p className="text-[11px] text-gray-600 dark:text-gray-300">
                          <strong>সমাধান:</strong> {waStatus.lastError.recommendedFix}
                        </p>
                      </div>
                    )}

                    <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex justify-between items-center">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-blue-900 dark:text-blue-200">Need Advanced Broadcast & Testing?</p>
                        <p className="text-[11px] text-blue-700 dark:text-blue-300">Use the dedicated WhatsApp Hub in the sidebar for bulk messaging and logs.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FACEBOOK & MESSENGER CONNECTION TAB */}
          {activeTab === 'facebook' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
                
                {/* 0. MASTER SWITCH: ENABLE / DISABLE FACEBOOK INTEGRATION */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-white dark:from-blue-950/40 dark:via-indigo-950/20 dark:to-slate-900 border border-blue-200 dark:border-blue-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
                      <Globe className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-gray-900 dark:text-white text-sm">
                          ফেসবুক ও মেসেঞ্জার ইন্টিগ্রেশন সুইচ (Master Switch)
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          fbStatus?.enabled !== false
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-gray-400 text-white'
                        }`}>
                          {fbStatus?.enabled !== false ? '🟢 Active / চালু' : '⚪ Disabled / বন্ধ'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {fbStatus?.enabled !== false
                          ? 'ফেসবুক পেজ মেসেজ, চ্যাটবক্স এবং অটোমেশন ফিচারগুলো সিস্টেমে সক্রিয় রয়েছে।'
                          : 'ফেসবুক পেজ সংক্রান্ত সকল ফিচার এবং মেসেজ রিসিভিং সাময়িকভাবে নিষ্ক্রিয় বা বন্ধ রয়েছে।'}
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={fbStatus?.enabled !== false}
                      onChange={async (e) => {
                        const newEnabled = e.target.checked;
                        try {
                          const res = await fetchWithAuth('/api/facebook/toggle-enabled', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ enabled: newEnabled })
                          });
                          const data = await res.json();
                          if (data.success) {
                            setFbStatus(data.config);
                            alert(newEnabled ? '✅ Facebook Integration Enabled!' : '🛑 Facebook Integration Disabled!');
                          }
                        } catch (err: any) {
                          alert('Failed to toggle Facebook status: ' + err.message);
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <Globe className="w-5 h-5 text-blue-600" /> Facebook Page & Messenger Integration
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Connect your MS Digital Store Facebook Page for 2-way Messenger chat, AI auto-replies, and Instagram Direct
                    </p>
                  </div>
                  {fbStatus?.isConnected ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                      Page Connected & Live
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400 border border-gray-200 dark:border-slate-700">
                      <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                      Disconnected
                    </span>
                  )}
                </div>

                {fbStatus?.isConnected ? (
                  /* CONNECTED STATE CARD */
                  <div className="space-y-6">
                    <div className="p-6 bg-gradient-to-br from-blue-50/90 via-indigo-50/50 to-white dark:from-blue-950/40 dark:via-slate-900 dark:to-slate-900 border border-blue-200/80 dark:border-blue-900/60 rounded-3xl shadow-sm space-y-5">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-blue-500/25 uppercase overflow-hidden border-2 border-white dark:border-slate-800">
                            {fbStatus.pageAvatar ? (
                              <img src={fbStatus.pageAvatar} alt={fbStatus.pageName} className="w-full h-full object-cover" />
                            ) : (
                              fbStatus.pageName?.charAt(0) || 'F'
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-black text-lg text-gray-900 dark:text-white">
                                {fbStatus.pageName || 'MS Digital Store'}
                              </h4>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-600 text-white shadow-xs">
                                Meta Verified Page
                              </span>
                            </div>
                            <p className="text-xs font-mono text-blue-600 dark:text-blue-400 font-bold mt-0.5">
                              Page ID: {fbStatus.pageId}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                              Connected: {fbStatus.connectedAt ? new Date(fbStatus.connectedAt).toLocaleDateString() : 'Active'} • ⚡ 24/7 AI Chatbot Active
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleDisconnectFb}
                          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-300 dark:border-rose-800 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
                        >
                          <Power className="w-4 h-4" /> Disconnect Page
                        </button>
                      </div>
                    </div>

                    {/* Meta Webhook Details */}
                    <div className="p-5 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-emerald-500" />
                          <span>Active Webhook Synchronizer</span>
                        </h4>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Subscribed
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] font-mono">
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700">
                          <span className="text-gray-400 block text-[10px] uppercase font-sans font-bold">Callback URL</span>
                          <span className="text-blue-600 font-bold break-all">https://[your-domain]/api/facebook/webhook</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700">
                          <span className="text-gray-400 block text-[10px] uppercase font-sans font-bold">Verify Token</span>
                          <span className="text-emerald-600 font-bold">{fbStatus?.verifyToken || 'ms_digital_fb_verify_token_2026'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* DISCONNECTED / CONNECT FLOW */
                  <div className="space-y-6">
                    {/* HERO 1-CLICK LOGIN CARD */}
                    <div className="relative overflow-hidden rounded-3xl p-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 text-white shadow-xl shadow-blue-500/20 space-y-6">
                      <div className="relative z-10 max-w-2xl space-y-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-white/20 backdrop-blur-md border border-white/30 text-white">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>১-ক্লিক ফাস্ট কানেকশন</span>
                        </div>
                        <h4 className="text-2xl font-black text-white tracking-tight">
                          🚀 ১-ক্লিকে ফেসবুক পেজ কানেক্ট করুন
                        </h4>
                        <p className="text-xs text-blue-100 font-medium leading-relaxed">
                          আপনাকে কোনো টোকেন কপি বা পেস্ট করতে হবে না। নিচের <strong>"Connect with Facebook"</strong> বাটনে চাপ দিন, ফেসবুক পপ-আপে আপনার একাউন্ট কনফার্ম করে পেজটি সিলেক্ট করে দিন। বাকি সব কাজ সিস্টেম স্বয়ংক্রিয়ভাবে করে নিবে।
                        </p>
                      </div>

                      <div className="relative z-10 flex flex-wrap items-center gap-4 pt-2">
                        <button
                          type="button"
                          onClick={handleTrigger1ClickFbLogin}
                          disabled={is1ClickLoggingIn || isFetchingPages}
                          className="px-7 py-3.5 bg-white hover:bg-blue-50 text-blue-700 rounded-2xl font-black text-sm transition-all shadow-xl shadow-black/20 hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center gap-3 disabled:opacity-50"
                        >
                          {is1ClickLoggingIn ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                              <span>ফেসবুক পপ-আপ ওপেন হচ্ছে...</span>
                            </>
                          ) : isFetchingPages ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                              <span>পেজ লোড হচ্ছে...</span>
                            </>
                          ) : (
                            <>
                              <Globe className="w-5 h-5 text-blue-600" />
                              <span>🔵 Connect with Facebook</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsAppIdConfigModalOpen(true)}
                          className="px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white rounded-2xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Meta App ID: {fbStatus?.appId || fbAppIdInput ? `${fbStatus?.appId || fbAppIdInput}` : 'Set App ID'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Step-by-Step Info */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-5 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 rounded-2xl space-y-2">
                        <div className="w-7 h-7 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400 font-black text-xs flex items-center justify-center">
                          ১
                        </div>
                        <h5 className="font-bold text-xs text-gray-900 dark:text-white">বাটনে ক্লিক করুন</h5>
                        <p className="text-[11px] text-gray-500">"Connect with Facebook" বাটনে চাপলে অফিসিয়াল ফেসবুক লগইন পপ-আপ চালু হবে।</p>
                      </div>

                      <div className="p-5 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 rounded-2xl space-y-2">
                        <div className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-black text-xs flex items-center justify-center">
                          ২
                        </div>
                        <h5 className="font-bold text-xs text-gray-900 dark:text-white">পেজ নির্বাচন করুন</h5>
                        <p className="text-[11px] text-gray-500">ফেসবুকে আপনার "MS Digital Store" পেজটিতে টিক চিহ্ন দিয়ে কনফার্ম করুন।</p>
                      </div>

                      <div className="p-5 bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 rounded-2xl space-y-2">
                        <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 font-black text-xs flex items-center justify-center">
                          ৩
                        </div>
                        <h5 className="font-bold text-xs text-gray-900 dark:text-white">অটো কানেক্ট & AI লাইভ</h5>
                        <p className="text-[11px] text-gray-500">সিস্টেম নিজে থেকেই টোকেন ও ওয়েবহুক সেটআপ করে সাথে সাথে লাইভ করে দিবে।</p>
                      </div>
                    </div>

                    {/* Collapsible Manual Connection Section */}
                    <div className="border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setShowManualFbConfig(!showManualFbConfig)}
                        className="w-full p-4 bg-gray-50/60 dark:bg-slate-800/30 flex items-center justify-between text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Key className="w-4 h-4 text-gray-400" />
                          <span>Advanced: Manual Page Token Configuration (ঐচ্ছিক)</span>
                        </span>
                        {showManualFbConfig ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {showManualFbConfig && (
                        <div className="p-5 space-y-4 border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">
                                Facebook Page Name
                              </label>
                              <input
                                type="text"
                                value={fbPageNameInput}
                                onChange={(e) => setFbPageNameInput(e.target.value)}
                                placeholder="e.g. MS Digital Store"
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">
                                Facebook Page ID
                              </label>
                              <input
                                type="text"
                                value={fbPageIdInput}
                                onChange={(e) => setFbPageIdInput(e.target.value)}
                                placeholder="e.g. 10482948294829"
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-mono"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">
                              Page Access Token (Permanent / Long-Lived)
                            </label>
                            <textarea
                              rows={3}
                              value={fbPageTokenInput}
                              onChange={(e) => setFbPageTokenInput(e.target.value)}
                              placeholder="EAAB..."
                              className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-mono"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={handleConnectFb}
                            disabled={isConnectingFb || !fbPageIdInput || !fbPageTokenInput}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black transition-all shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer"
                          >
                            <Globe className="w-4 h-4" />
                            {isConnectingFb ? 'Connecting...' : 'Connect Manually'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* QUICK REPLIES & SLASH ( / ) SHORTCUTS TAB */}
          {activeTab === 'quick_replies' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                      <Zap className="w-5 h-5 text-teal-600" /> Quick Replies & Slash ( / ) Shortcuts Manager
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Manage canned reply chips and fast keyboard slash shortcuts for the live chat feed
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenAddQrModal}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add New Shortcut
                  </button>
                </div>

                {/* Shortcuts Table */}
                <div className="border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 font-bold border-b border-gray-200 dark:border-slate-800">
                      <tr>
                        <th className="p-3.5">Label / Chip</th>
                        <th className="p-3.5">Slash Trigger</th>
                        <th className="p-3.5">Message Template Text</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {settingsQuickReplies.map((qr) => (
                        <tr key={qr.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3.5 font-bold text-gray-900 dark:text-white">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60">
                              {qr.label}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {qr.shortcut}
                          </td>
                          <td className="p-3.5 text-gray-600 dark:text-gray-300 max-w-xs truncate whitespace-pre-line">
                            {qr.text}
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditQrModal(qr)}
                                className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
                                title="Edit Shortcut"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteQrItem(qr.id, qr.label)}
                                className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                title="Delete Shortcut"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {settingsQuickReplies.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-gray-400">
                            No quick reply shortcuts added yet. Click "Add New Shortcut" to create one.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* INVOICE CUSTOMIZATION TAB */}
          {activeTab === 'invoice' && (
            <div className="animate-in fade-in duration-200">
              <InvoiceSettingsView
                onBack={() => setActiveTab('organization')}
                embedded={true}
                onSettingsUpdated={() => {
                  if (onSettingsUpdated) onSettingsUpdated();
                }}
              />
            </div>
          )}

        </div>
      </div>

      {/* QUICK REPLY ADD / EDIT MODAL */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-200 dark:border-slate-800 animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-800/60">
              <h3 className="font-extrabold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-500" />
                {editingQrId ? 'Edit Quick Reply Shortcut' : 'Add New Quick Reply Shortcut'}
              </h3>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Button Label & Emoji <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={qrFormLabel}
                  onChange={(e) => setQrFormLabel(e.target.value)}
                  placeholder="e.g. 💳 bKash Info or 📌 Rules"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Slash Trigger Shortcut <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={qrFormShortcut}
                  onChange={(e) => setQrFormShortcut(e.target.value)}
                  placeholder="e.g. /bkash or /rules or /thanks"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-mono"
                />
                <p className="text-[10px] text-gray-400 mt-1">Typing this in live chat will trigger auto-suggest popup.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Message Template Text <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={qrFormText}
                  onChange={(e) => setQrFormText(e.target.value)}
                  placeholder="Type the full message text..."
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveQrItem}
                  disabled={isSavingQr || !qrFormLabel.trim() || !qrFormText.trim()}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  {isSavingQr ? 'Saving...' : 'Save Shortcut'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FACEBOOK PAGE SELECTOR MODAL (AFTER 1-CLICK LOGIN) */}
      {isPageSelectorOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-gray-200 dark:border-slate-800 animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-800/60">
              <div>
                <h3 className="font-extrabold text-base text-gray-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-600" />
                  <span>Select Facebook Page</span>
                </h3>
                <p className="text-xs text-gray-500">Choose the page you want to link with MS Digital Store CRM</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPageSelectorOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
              {fetchedFbPages.map((page) => (
                <div
                  key={page.id}
                  className="p-4 rounded-2xl border border-gray-200 dark:border-slate-700/80 bg-gray-50/50 dark:bg-slate-800/40 hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={page.avatar || 'https://msdigitalstore.com/wp-content/uploads/2026/08/Logo-1024.png'}
                      alt={page.name}
                      className="w-12 h-12 rounded-xl object-cover border border-gray-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-black text-sm text-gray-900 dark:text-white truncate">
                        {page.name}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {page.category || 'Facebook Business Page'} • ID: {page.id}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectAndConnectPage(page)}
                    disabled={isConnectingFbPage}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-md shadow-blue-600/20 transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
                  >
                    {isConnectingFbPage ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Connecting...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" /> Connect Page
                      </>
                    )}
                  </button>
                </div>
              ))}

              {fetchedFbPages.length === 0 && (
                <div className="p-8 text-center text-gray-400">
                  No Facebook pages found. Please make sure your Facebook account has admin access to at least one page.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* META APP ID CONFIGURATION MODAL */}
      {isAppIdConfigModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-gray-200 dark:border-slate-800 animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-800/60">
              <h3 className="font-extrabold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-blue-600" />
                <span>Configure Meta App ID</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAppIdConfigModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                ১-ক্লিক ফেসবুক লগইন চালু করার জন্য আপনার Meta Developer App-এর <strong>App ID</strong> টি প্রদান করুন (এটি শুধুমাত্র একবার দিলেই হবে):
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Meta Facebook App ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fbAppIdInput}
                  onChange={(e) => setFbAppIdInput(e.target.value)}
                  placeholder="e.g. 10482948294829"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Meta App Secret (ঐচ্ছিক)
                </label>
                <input
                  type="password"
                  value={fbAppSecretInput}
                  onChange={(e) => setFbAppSecretInput(e.target.value)}
                  placeholder="App Secret (optional)"
                  className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white font-mono"
                />
              </div>

              {/* Redirect URI Info Box for Facebook App Settings */}
              <div className="p-3.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-[11px]">
                <div className="flex items-center justify-between text-gray-700 dark:text-gray-300 font-bold">
                  <span>📌 Facebook App Settings-এ নিচের লিঙ্কটি যুক্ত করুন:</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/oauth_callback.html`}
                    className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg font-mono text-[11px] text-blue-600 dark:text-blue-400 select-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/oauth_callback.html`);
                      alert('OAuth Redirect URI copied to clipboard!');
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 leading-normal">
                  ফেসবুক অ্যাপে <strong>Facebook Login &gt; Settings &gt; Valid OAuth Redirect URIs</strong> তে এই লিঙ্কটি পেস্ট করে Save করুন।
                </p>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-xl text-[11px] text-blue-800 dark:text-blue-300">
                💡 App ID পেতে <strong>developers.facebook.com</strong>-এ গিয়ে আপনার তৈরি করা অ্যাপের ড্যাশবোর্ড থেকে App ID কপি করুন।
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAppIdConfigModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAppId}
                  disabled={!fbAppIdInput.trim()}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Save & Login
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                     .replace(/\[Payment Status\]/g, 'PAID')
                     .replace(/\[Amount\]/g, '৳1,200')
                     .replace(/\[Paid Amount\]/g, '৳1,200')
                     .replace(/\[Due Amount\]/g, '৳0')
                     .replace(/\[Invoice Link\]/g, `${websiteUrl || 'https://msdigitalstore.com'}/invoice/sub-1786793534475`)
                     .replace(/\[Account Details\]/g, 'raiyanahmed072@gmail.com')
                     .replace(/\[Payment Notice\]/g, duePaymentNotice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।')
                     .replace(/\[Company Name\]/g, companyName || 'MS Digital Store')
                     .replace(/\[Company Tagline\]/g, companyTagline || 'Your Trusted Digital Solutions Partner')
                     .replace(/\[Company Address\]/g, companyAddress || 'Dhaka, Bangladesh')
                     .replace(/\[Company Phone\]/g, companyPhone || '+88 01889560141')
                     .replace(/\[WhatsApp Number\]/g, whatsappNumber || '01889560141')
                     .replace(/\[Website URL\]/g, websiteUrl || 'https://msdigitalstore.com')
                     .replace(/\[Website\]/g, websiteUrl || 'https://msdigitalstore.com')
                     .replace(/\[Current Year\]/g, new Date().getFullYear().toString())
                     .replace(/\[Year\]/g, new Date().getFullYear().toString())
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
