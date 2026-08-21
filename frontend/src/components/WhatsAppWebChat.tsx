import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Send,
  Paperclip,
  Smile,
  FileText,
  Clock,
  Check,
  CheckCheck,
  RotateCcw,
  Trash2,
  Phone,
  Video,
  MoreVertical,
  ChevronRight,
  Download,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
  AlertTriangle,
  Receipt,
  Layers,
  X,
  CreditCard,
  Building2,
  Mail,
  User,
  Filter
} from 'lucide-react';
import { Customer, SubscriptionItem, CurrencySymbol } from '../types';
import { fetchWithAuth } from '../utils/api';

interface ChatThread {
  jid: string;
  phone: string;
  name: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  fromMe?: boolean;
  platform?: 'whatsapp' | 'facebook' | 'instagram';
  avatar?: string;
}

interface ChatMessage {
  id: string;
  jid: string;
  fromMe: boolean;
  text: string;
  senderName?: string;
  timestamp: string;
  status: 'SENT' | 'DELIVERED' | 'RECEIVED';
  hasDocument?: boolean;
  fileName?: string;
  platform?: 'whatsapp' | 'facebook' | 'instagram';
}

interface QuickReplyItem {
  id: string;
  label: string;
  shortcut: string;
  text: string;
}

interface WhatsAppWebChatProps {
  chats: ChatThread[];
  selectedJid: string | null;
  onSelectJid: (jid: string) => void;
  activeMessages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  onDeleteChat: (jid: string, name?: string) => Promise<void>;
  onRefreshMessages: (jid: string) => void;
  onNewChat: () => void;
  quickReplies: QuickReplyItem[];
  customers: Customer[];
  subscriptions: SubscriptionItem[];
  currency?: CurrencySymbol | string;
  companySettings?: any;
  isConnected: boolean;
  connectedPhone?: string;
  connectedName?: string;
  connectedAvatar?: string;
}

// Synthesize pleasant WhatsApp incoming chime audio using Web Audio API
function playWhatsAppChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(750, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1150, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {}
}

export const WhatsAppWebChat: React.FC<WhatsAppWebChatProps> = ({
  chats,
  selectedJid,
  onSelectJid,
  activeMessages,
  onSendMessage,
  onDeleteChat,
  onRefreshMessages,
  onNewChat,
  quickReplies,
  customers,
  subscriptions,
  currency = '৳',
  companySettings,
  isConnected,
  connectedPhone,
  connectedName,
  connectedAvatar
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'customers' | 'groups'>('all');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showCrmDrawer, setShowCrmDrawer] = useState(false);
  const [showQuickModal, setShowQuickModal] = useState(false);

  // Dynamic Contact Profile Pictures Cache
  const [avatarMap, setAvatarMap] = useState<Record<string, string>>({});
  const requestedAvatarsRef = useRef<Set<string>>(new Set());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  // Load avatar on demand for a contact
  const loadAvatarForJid = async (jid: string) => {
    if (!jid || jid.startsWith('fb_') || jid.startsWith('ig_') || jid.endsWith('@g.us')) return;
    if (avatarMap[jid] || requestedAvatarsRef.current.has(jid)) return;
    requestedAvatarsRef.current.add(jid);

    try {
      const res = await fetchWithAuth(`/api/whatsapp/avatar?jid=${encodeURIComponent(jid)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.avatar) {
          setAvatarMap(prev => ({ ...prev, [jid]: data.avatar }));
        }
      }
    } catch (e) {}
  };

  // Preload avatars for visible chats
  useEffect(() => {
    chats.slice(0, 35).forEach(c => {
      if (!c.avatar && !avatarMap[c.jid]) {
        loadAvatarForJid(c.jid);
      }
    });
  }, [chats]);

  // Load avatar for active selected chat
  useEffect(() => {
    if (selectedJid && !avatarMap[selectedJid]) {
      loadAvatarForJid(selectedJid);
    }
  }, [selectedJid]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (activeMessages.length > prevMsgCountRef.current) {
      if (prevMsgCountRef.current > 0) {
        const lastMsg = activeMessages[activeMessages.length - 1];
        if (lastMsg && !lastMsg.fromMe) {
          playWhatsAppChime();
        }
      }
      prevMsgCountRef.current = activeMessages.length;
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeMessages]);

  const activeChat = chats.find(c => c.jid === selectedJid);

  // Match active chat with CRM customer
  const matchedCustomer = activeChat
    ? customers.find(cust =>
        cust.phones?.some(p => {
          const cleanP = p.replace(/[^\d]/g, '');
          return cleanP.includes(activeChat.phone) || activeChat.phone.includes(cleanP);
        })
      )
    : null;

  const matchedCustomerSubs = matchedCustomer
    ? subscriptions.filter(s => s.customerId === matchedCustomer.id)
    : [];

  // Filter conversations
  const filteredChats = chats.filter(c => {
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchName = c.name.toLowerCase().includes(q);
      const matchPhone = c.phone.includes(q);
      const matchMsg = c.lastMessage.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchMsg) return false;
    }
    if (filterType === 'unread') return c.unreadCount > 0;
    if (filterType === 'groups') return c.jid.endsWith('@g.us');
    if (filterType === 'customers') {
      return customers.some(cust => cust.phones?.some(p => p.includes(c.phone)));
    }
    return true;
  });

  const handleSend = async () => {
    if (!inputText.trim() || isSending) return;
    const text = inputText.trim();
    setInputText('');
    setIsSending(true);
    try {
      await onSendMessage(text);
    } finally {
      setIsSending(false);
    }
  };

  const handleInsertQuickReply = (text: string) => {
    setInputText(text);
    setShowQuickModal(false);
    setShowAttachMenu(false);
  };

  // 1-Click Send Invoice PDF for matched customer
  const handleSendInvoicePdf = async (sub: SubscriptionItem) => {
    if (!activeChat) return;
    try {
      const invoiceData = {
        id: sub.id,
        invoiceNumber: sub.id ? `INV-${sub.id.replace(/^(sub-|ord-)/i, '')}` : 'INV-001',
        customerName: matchedCustomer?.name || activeChat.name,
        customerPhone: activeChat.phone,
        customerEmail: matchedCustomer?.emails?.[0] || '',
        customerAddress: matchedCustomer?.address || '',
        amount: sub.amount,
        paidAmount: sub.status === 'ACTIVE' ? sub.amount : (sub.amount - (sub.dueAmount || 0)),
        dueAmount: sub.dueAmount || 0,
        status: sub.status === 'ACTIVE' ? 'PAID' : 'PARTIAL',
        date: sub.activationDate || new Date().toISOString(),
        dueDate: sub.renewalDate,
        service_name: sub.service,
        items: [{
          name: sub.service,
          qty: 1,
          price: sub.amount,
          type: sub.plan || 'Subscription',
          expireDate: sub.renewalDate
        }]
      };

      const res = await fetchWithAuth('/api/whatsapp/send-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: activeChat.phone,
          invoice: invoiceData,
          caption: `📄 *Official Invoice Receipt*\n*${companySettings?.company_name || 'MS Digital Store'}*\n\nDear *${invoiceData.customerName}*,\nThank you for your order for *${sub.service}*! Your official A4 invoice PDF is attached below.\n\n🔗 View Online: https://crm.msdigitalstore.com/invoice/${sub.id}`,
          companySettings
        })
      });

      if (res.ok) {
        onRefreshMessages(activeChat.jid);
        setShowAttachMenu(false);
      } else {
        alert('Failed to send PDF invoice');
      }
    } catch (e: any) {
      alert('Error sending PDF invoice: ' + e.message);
    }
  };

  // 1-Click Send Due Notice for matched customer
  const handleSendDueNotice = async () => {
    if (!activeChat || !matchedCustomer) return;
    const sub = matchedCustomerSubs[0];
    const dueAmount = matchedCustomer.dueAmount || sub?.dueAmount || 0;
    const baseUrl = 'https://crm.msdigitalstore.com';
    const invoiceUrl = sub ? `${baseUrl}/invoice/${sub.id}` : baseUrl;

    const dueText = `⚠️ *OFFICIAL PAYMENT DUE NOTICE*
*${companySettings?.company_name || 'MS Digital Store'}*

Hello *${matchedCustomer.name}*,
This is a gentle payment reminder regarding your pending balance for *${sub?.service || 'Digital Subscription'}*.

💰 *Due Breakdown:*
• Service: *${sub?.service || 'Subscription'}*
• Total Amount: ${currency}${sub?.amount || dueAmount}
• 🔴 *Pending Due:* *${currency}${dueAmount}*
• Due Date: ${sub?.renewalDate || 'Immediate'}

💳 *Payment Instructions:*
${companySettings?.due_payment_notice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।'}

🔗 *Online Invoice Receipt:*
${invoiceUrl}

Please clear the due payment at your earliest convenience to keep your account active.
Thank you!`;

    setInputText(dueText);
    setShowAttachMenu(false);
  };

  // Format Time (e.g. 2:14 AM, Yesterday, 8/10/2026)
  const formatMessageTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  const formatChatListDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      const today = new Date();
      if (d.toDateString() === today.toDateString()) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
      }
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Parse rich WhatsApp message text (Markdown, PDF cards, Links)
  const renderMessageContent = (msg: ChatMessage) => {
    const text = msg.text || '';
    
    // 1. Detect if this message represents a PDF invoice
    const hasPdfHeader = msg.hasDocument || text.includes('.pdf') || text.includes('Official Invoice') || text.includes('INVOICE RECEIPT');
    const invoiceLinkMatch = text.match(/https?:\/\/[^\s]+/g);
    const primaryLink = invoiceLinkMatch ? invoiceLinkMatch[0] : null;

    // Extract invoice number from text
    const invNoMatch = text.match(/(?:Invoice No|Invoice #|INV)[-:\s]*([A-Za-z0-9_-]+)/i);
    const detectedInvNumber = invNoMatch ? invNoMatch[1] : (msg.fileName ? msg.fileName.replace('.pdf', '') : 'INV-DOC');

    // Split text into formatted paragraphs
    const formatFormattedText = (raw: string) => {
      const lines = raw.split('\n');
      return lines.map((line, idx) => {
        let content = line;
        // Bold: *text*
        content = content.replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
        // Italic: _text_
        content = content.replace(/_([^_]+)_/g, '<em>$1</em>');
        // Monospace: ```text```
        content = content.replace(/```([^`]+)```/g, '<code class="bg-black/25 px-1 py-0.5 rounded font-mono text-[11px]">$1</code>');
        // Links: https://...
        content = content.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noreferrer" class="text-blue-300 hover:text-blue-200 underline font-mono break-all">$1</a>');

        return (
          <p 
            key={idx} 
            className="min-h-[16px] leading-[1.45]"
            dangerouslySetInnerHTML={{ __html: content }} 
          />
        );
      });
    };

    return (
      <div className="space-y-2">
        {/* PDF Document Box (If message has PDF document attachment) */}
        {(msg.hasDocument || (hasPdfHeader && primaryLink)) && (
          <div className="bg-[#111b21]/70 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3 shadow-inner my-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-10 rounded-lg bg-[#ea0038] text-white flex flex-col items-center justify-center font-black text-[9px] shadow-sm shrink-0 uppercase tracking-tighter">
                <FileText className="w-4 h-4 mb-0.5" />
                PDF
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-white truncate">
                  {msg.fileName || `Invoice-${detectedInvNumber}.pdf`}
                </div>
                <div className="text-[10px] text-[#8696a0] font-mono">
                  4 kB • Official Document
                </div>
              </div>
            </div>

            {primaryLink && (
              <a
                href={primaryLink}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#00a884] hover:text-[#00c59b] transition-all flex items-center gap-1 text-[11px] font-bold shrink-0"
                title="View & Download Invoice"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">View</span>
              </a>
            )}
          </div>
        )}

        {/* Formatted Text Body */}
        <div className="text-[13px] text-[#e9edef] space-y-0.5">
          {formatFormattedText(text)}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full bg-[#111b21] rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col lg:flex-row h-[calc(100vh-210px)] min-h-[620px] max-h-[860px] select-none text-[#e9edef] font-sans antialiased">
      
      {/* ========================================================================= */}
      {/* 1. LEFT SIDEBAR: CHATS DIRECTORY (WHATSAPP WEB STYLE) */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[380px] xl:w-[420px] border-r border-white/10 flex flex-col h-full bg-[#111b21] shrink-0">
        
        {/* Top Header Bar */}
        <div className="h-[60px] bg-[#202c33] px-4 flex items-center justify-between border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            {connectedAvatar ? (
              <img src={connectedAvatar} alt="My Avatar" className="w-10 h-10 rounded-full object-cover border border-white/10" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#00a884] text-white font-black text-sm flex items-center justify-center uppercase shadow-sm border border-white/10">
                {connectedName?.charAt(0) || 'M'}
              </div>
            )}
            <div>
              <div className="text-xs font-bold text-[#e9edef] flex items-center gap-1.5">
                <span>{connectedName || 'MS Digital Store'}</span>
                <span className="w-2 h-2 rounded-full bg-[#00a884] animate-pulse" />
              </div>
              <p className="text-[10px] text-[#8696a0] font-mono">
                {connectedPhone ? `+${connectedPhone}` : 'WhatsApp Web Connected'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[#aebac1]">
            <button
              type="button"
              onClick={onNewChat}
              className="p-2 rounded-full hover:bg-white/10 text-[#aebac1] hover:text-white transition-colors cursor-pointer"
              title="New Chat"
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => { if (activeChat) onRefreshMessages(activeChat.jid); }}
              className="p-2 rounded-full hover:bg-white/10 text-[#aebac1] hover:text-white transition-colors cursor-pointer"
              title="Refresh Chats"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-2.5 bg-[#111b21] border-b border-white/5 space-y-2 shrink-0">
          <div className="relative flex items-center bg-[#202c33] rounded-xl px-3 py-1.5 border border-transparent focus-within:border-[#00a884]/60 transition-all">
            <Search className="w-4 h-4 text-[#8696a0] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search or start new chat"
              className="w-full bg-transparent text-xs text-[#e9edef] placeholder-[#8696a0] outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-[#8696a0] hover:text-white text-xs">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'customers', label: 'Customers' },
              { id: 'groups', label: 'Groups' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id as any)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  filterType === f.id
                    ? 'bg-[#00a884] text-[#111b21] font-bold shadow-xs'
                    : 'bg-[#202c33] text-[#8696a0] hover:text-[#e9edef] hover:bg-[#2a3942]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat List Scrollable */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5 bg-[#111b21]">
          {filteredChats.map(c => {
            const isSelected = selectedJid === c.jid;
            return (
              <div
                key={c.jid}
                onClick={() => onSelectJid(c.jid)}
                className={`h-[72px] px-3.5 flex items-center gap-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#2a3942]'
                    : 'hover:bg-[#202c33]'
                }`}
              >
                {/* Contact Avatar */}
                <div className="relative shrink-0">
                  {(c.avatar || avatarMap[c.jid]) ? (
                    <img src={c.avatar || avatarMap[c.jid]} alt={c.name} className="w-12 h-12 rounded-full object-cover border border-white/10" />
                  ) : (
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base uppercase text-white shadow-xs ${
                      c.jid.startsWith('fb_')
                        ? 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                        : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                    }`}>
                      {c.name.charAt(0) || 'U'}
                    </div>
                  )}
                  {c.jid.startsWith('fb_') && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-[9px] font-black text-white border-2 border-[#111b21]">
                      f
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="text-[13.5px] font-semibold text-[#e9edef] truncate">
                      {c.name}
                    </h4>
                    <span className={`text-[11px] font-mono shrink-0 ${c.unreadCount > 0 ? 'text-[#00a884] font-bold' : 'text-[#8696a0]'}`}>
                      {formatChatListDate(c.lastTimestamp)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[12.5px] text-[#8696a0] truncate flex items-center gap-1">
                      {c.fromMe && (
                        <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb] shrink-0" />
                      )}
                      <span className="truncate">{c.lastMessage || 'No message'}</span>
                    </p>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 min-w-[18px] h-[18px] rounded-full text-[10px] font-black bg-[#00a884] text-[#111b21] flex items-center justify-center shadow-xs">
                          {c.unreadCount}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(c.jid, c.name);
                        }}
                        className="p-1 text-[#8696a0] hover:text-rose-400 hover:bg-rose-950/30 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredChats.length === 0 && (
            <div className="p-10 text-center text-[#8696a0] space-y-2">
              <p className="text-sm font-semibold">No chats found</p>
              <button
                type="button"
                onClick={onNewChat}
                className="text-xs font-bold text-[#00a884] hover:underline cursor-pointer"
              >
                + Start a New Chat
              </button>
            </div>
          )}
        </div>

      </div>


      {/* ========================================================================= */}
      {/* 2. RIGHT CHAT PANEL (OFFICIAL WHATSAPP WEB DOODLE WALLPAPER & THEME) */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col h-full bg-[#0b141a] min-w-0 relative overflow-hidden">
        
        {activeChat ? (
          <>
            {/* Top Chat Header */}
            <div className="h-[60px] bg-[#202c33] px-4 flex items-center justify-between border-b border-white/5 shrink-0 z-10 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                {(activeChat.avatar || avatarMap[activeChat.jid]) ? (
                  <img src={activeChat.avatar || avatarMap[activeChat.jid]} alt={activeChat.name} className="w-10 h-10 rounded-full object-cover border border-white/10" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-sm flex items-center justify-center uppercase">
                    {activeChat.name.charAt(0) || 'U'}
                  </div>
                )}
                
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#e9edef] truncate leading-tight">
                    {activeChat.name}
                  </h3>
                  <p className="text-[11px] text-[#8696a0] font-mono leading-tight truncate">
                    {activeChat.jid.startsWith('fb_') ? 'Facebook Messenger' : `+${activeChat.phone}`}
                    {matchedCustomer && <span className="ml-1 text-[#00a884] font-bold font-sans">• CRM Customer</span>}
                  </p>
                </div>
              </div>

              {/* Top Action Icons */}
              <div className="flex items-center gap-1.5 text-[#aebac1]">
                <button
                  type="button"
                  onClick={() => setShowCrmDrawer(!showCrmDrawer)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    showCrmDrawer || matchedCustomer
                      ? 'bg-[#00a884]/20 text-[#00a884] border border-[#00a884]/30'
                      : 'hover:bg-white/10 text-[#aebac1]'
                  }`}
                  title="CRM Intelligence Drawer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">CRM Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRefreshMessages(activeChat.jid)}
                  className="p-2 rounded-full hover:bg-white/10 text-[#aebac1] hover:text-white transition-colors cursor-pointer"
                  title="Refresh Conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteChat(activeChat.jid, activeChat.name)}
                  className="p-2 rounded-full hover:bg-rose-950/40 text-[#aebac1] hover:text-rose-400 transition-colors cursor-pointer"
                  title="Delete Chat"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Messages Feed with WhatsApp Doodle Wallpaper */}
            <div 
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 relative"
              style={{
                backgroundColor: '#0b141a',
                backgroundImage: `radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)`,
                backgroundSize: '24px 24px'
              }}
            >
              {/* Date Separator Pill */}
              <div className="flex justify-center my-2">
                <span className="bg-[#182229] border border-white/5 text-[#8696a0] text-[11px] font-bold px-3 py-1 rounded-lg uppercase tracking-wider shadow-xs">
                  TODAY
                </span>
              </div>

              {/* Messages Stream */}
              {activeMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.fromMe ? 'items-end' : 'items-start'} group`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 shadow-md relative leading-relaxed ${
                      msg.fromMe
                        ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-xs'
                        : 'bg-[#202c33] text-[#e9edef] rounded-tl-xs'
                    }`}
                  >
                    {/* Render Formatted Markdown & Cards */}
                    {renderMessageContent(msg)}

                    {/* Bubble Timestamp & Status Ticks */}
                    <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-[#8696a0] font-mono select-none">
                      <span>{formatMessageTime(msg.timestamp)}</span>
                      {msg.fromMe && (
                        <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <div ref={messagesEndRef} />
            </div>


            {/* ========================================================================= */}
            {/* 3. BOTTOM INPUT & ATTACHMENT BAR */}
            {/* ========================================================================= */}
            <div className="bg-[#202c33] p-2.5 sm:p-3 border-t border-white/5 shrink-0 relative z-20">
              
              {/* Plus Attachment Popup Menu */}
              {showAttachMenu && (
                <div className="absolute bottom-full left-4 mb-3 bg-[#233138] border border-white/10 rounded-2xl shadow-2xl p-2.5 w-72 space-y-1 backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 z-50">
                  <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#8696a0] border-b border-white/10 mb-1">
                    ⚡ 1-Click Fast Actions
                  </div>

                  {matchedCustomerSubs.length > 0 ? (
                    matchedCustomerSubs.map(sub => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSendInvoicePdf(sub)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#111b21] transition-colors flex items-center gap-2.5 text-xs text-[#e9edef] font-semibold cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-[#ea0038] shrink-0" />
                        <span className="truncate">Send PDF: {sub.service}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-[11px] text-[#8696a0]">
                      No active subscription mapped to this number.
                    </div>
                  )}

                  {matchedCustomer && (matchedCustomer.dueAmount || 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleSendDueNotice}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#111b21] transition-colors flex items-center gap-2.5 text-xs text-rose-300 font-semibold cursor-pointer border-t border-white/5"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Send Payment Due Reminder</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => { setShowQuickModal(true); setShowAttachMenu(false); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#111b21] transition-colors flex items-center gap-2.5 text-xs text-[#00a884] font-semibold cursor-pointer border-t border-white/5"
                  >
                    <Zap className="w-4 h-4 text-[#00a884] shrink-0" />
                    <span>Quick Replies & Shortcuts</span>
                  </button>
                </div>
              )}

              {/* Input Row */}
              <div className="flex items-center gap-2">
                
                {/* Plus (+) Button */}
                <button
                  type="button"
                  onClick={() => setShowAttachMenu(!showAttachMenu)}
                  className={`p-2.5 rounded-full transition-all cursor-pointer ${
                    showAttachMenu ? 'bg-[#00a884] text-[#111b21]' : 'hover:bg-white/10 text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                  title="Attach Invoice PDF & Actions"
                >
                  <Plus className="w-5 h-5" />
                </button>

                {/* Quick Replies Modal Trigger */}
                <button
                  type="button"
                  onClick={() => setShowQuickModal(true)}
                  className="p-2.5 rounded-full hover:bg-white/10 text-[#8696a0] hover:text-[#e9edef] transition-colors cursor-pointer hidden sm:flex"
                  title="Canned Quick Replies"
                >
                  <Zap className="w-5 h-5" />
                </button>

                {/* Input Field */}
                <div className="flex-1 bg-[#2a3942] rounded-xl px-4 py-2 flex items-center border border-transparent focus-within:border-[#00a884]/60 transition-all">
                  <input
                    type="text"
                    value={inputText}
                    onChange={e => setInputText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Type a message or use + for invoices..."
                    className="w-full bg-transparent text-sm text-[#e9edef] placeholder-[#8696a0] outline-none"
                  />
                </div>

                {/* Send Button */}
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={isSending || !inputText.trim()}
                  className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#00c59b] disabled:opacity-40 disabled:hover:bg-[#00a884] text-[#111b21] flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer shrink-0"
                  title="Send Message (Enter)"
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>

              </div>

            </div>
          </>
        ) : (
          /* Empty State */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#111b21] space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#202c33] text-[#00a884] flex items-center justify-center text-2xl shadow-xl">
              💬
            </div>
            <div className="space-y-1 max-w-sm">
              <h3 className="text-lg font-bold text-[#e9edef]">MS Digital Store WhatsApp Web</h3>
              <p className="text-xs text-[#8696a0] leading-relaxed">
                Send and receive live messages without keeping your phone online. Use 1-click A4 PDF invoices and AI auto-replies.
              </p>
            </div>
            <button
              type="button"
              onClick={onNewChat}
              className="px-5 py-2.5 bg-[#00a884] text-[#111b21] font-bold text-xs rounded-xl shadow-lg hover:scale-105 transition-all cursor-pointer"
            >
              + Start a New Conversation
            </button>
          </div>
        )}

      </div>


      {/* ========================================================================= */}
      {/* 4. CRM PROFILE INTELLIGENCE FLYOUT DRAWER */}
      {/* ========================================================================= */}
      {showCrmDrawer && activeChat && (
        <div className="w-full lg:w-72 xl:w-80 bg-[#111b21] border-l border-white/10 flex flex-col h-full overflow-y-auto p-4 space-y-4 shrink-0 animate-in slide-in-from-right-4 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00a884] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" /> CRM Customer Profile
            </span>
            <button onClick={() => setShowCrmDrawer(false)} className="text-[#8696a0] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {matchedCustomer ? (
            <div className="space-y-4">
              {/* Customer Box */}
              <div className="bg-[#202c33] p-4 rounded-2xl border border-white/5 space-y-2">
                <h4 className="text-sm font-bold text-white">{matchedCustomer.name}</h4>
                <p className="text-xs text-[#8696a0] font-mono">ID: {matchedCustomer.id}</p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-xs">
                  <div>
                    <span className="text-[10px] text-[#8696a0] block">Total Spent</span>
                    <span className="font-bold text-[#00a884] font-mono">{currency}{matchedCustomer.totalSpent || 0}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#8696a0] block">Due Balance</span>
                    <span className="font-bold text-rose-400 font-mono">{currency}{matchedCustomer.dueAmount || 0}</span>
                  </div>
                </div>
              </div>

              {/* Subscriptions */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-[#8696a0] uppercase tracking-wider block">
                  Active Services ({matchedCustomerSubs.length})
                </span>
                {matchedCustomerSubs.map(sub => (
                  <div key={sub.id} className="bg-[#202c33] p-3 rounded-xl border border-white/5 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-white">{sub.service}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${sub.status === 'ACTIVE' ? 'bg-[#00a884]/20 text-[#00a884]' : 'bg-rose-500/20 text-rose-400'}`}>
                        {sub.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8696a0]">
                      Expires: <span className="font-mono text-white">{sub.renewalDate || 'N/A'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendInvoicePdf(sub)}
                      className="w-full py-1.5 rounded-lg bg-[#00a884]/20 hover:bg-[#00a884]/30 text-[#00a884] font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" /> Send Invoice PDF
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-[#8696a0] space-y-2">
              <User className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs">No CRM customer profile matches phone +{activeChat.phone}</p>
            </div>
          )}
        </div>
      )}


      {/* ========================================================================= */}
      {/* 5. QUICK REPLIES MODAL */}
      {/* ========================================================================= */}
      {showQuickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#202c33] border border-white/10 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#00a884]" /> Quick Reply Templates
              </h3>
              <button onClick={() => setShowQuickModal(false)} className="text-[#8696a0] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {quickReplies.map(qr => (
                <div
                  key={qr.id}
                  onClick={() => handleInsertQuickReply(qr.text)}
                  className="p-3 bg-[#111b21] hover:bg-[#2a3942] rounded-xl border border-white/5 cursor-pointer transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{qr.label}</span>
                    <span className="text-[10px] font-mono text-[#00a884] bg-[#00a884]/10 px-1.5 py-0.5 rounded">{qr.shortcut}</span>
                  </div>
                  <p className="text-[11px] text-[#8696a0] line-clamp-2">{qr.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default WhatsAppWebChat;
