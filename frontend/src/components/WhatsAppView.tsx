import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  QrCode,
  Send,
  Users,
  Clock,
  FileText,
  History,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Power,
  ShieldCheck,
  Zap,
  Sliders,
  Copy,
  Check,
  Search,
  Trash2,
  Plus,
  Terminal,
  Activity,
  PhoneCall,
  Smartphone,
  ExternalLink,
  ChevronRight,
  Info,
  Sparkles,
  Link2,
  Paperclip,
  CheckCheck,
  UserCheck,
  ArrowRight,
  RotateCcw,
  Download,
  Flame,
  Filter
} from 'lucide-react';
import { Customer, SubscriptionItem } from '../types';
import { fetchWithAuth } from '../utils/api';
import { WhatsAppWebChat } from './WhatsAppWebChat';

interface WhatsAppStatus {
  status: 'DISCONNECTED' | 'WAITING_QR' | 'CONNECTING' | 'CONNECTED' | 'EXPIRED' | 'ERROR';
  connectedUser?: {
    id: string;
    phone: string;
    name: string;
    avatar?: string | null;
    platform: string;
  } | null;
  connectionTime?: string | null;
  qrCodeDataUrl?: string | null;
  qrGeneratedAt?: string | null;
  qrExpiresAt?: string | null;
  lastError?: {
    code: string;
    message: string;
    possibleCause: string;
    recommendedFix: string;
    timestamp: string;
  } | null;
  reconnectAttempts: number;
  uptimeSeconds: number;
}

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

export interface QuickReplyItem {
  id: string;
  label: string;
  shortcut: string;
  text: string;
}

interface MessageTemplate {
  id: string;
  name: string;
  category: string;
  body: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';
  tag: string;
  message: string;
  details?: string | null;
}

interface WhatsAppViewProps {
  customers: Customer[];
  subscriptions: SubscriptionItem[];
  currency?: string;
  companySettings?: {
    company_name?: string;
    company_tagline?: string;
    company_phone?: string;
    website_url?: string;
    due_payment_notice?: string;
  };
}

export const WhatsAppView: React.FC<WhatsAppViewProps> = ({
  customers = [],
  subscriptions = [],
  currency = '৳',
  companySettings,
}) => {
  const [activeTab, setActiveTab] = useState<'inbox' | 'bulk' | 'direct' | 'templates' | 'testing'>('inbox');
  const [statusData, setStatusData] = useState<WhatsAppStatus | null>(null);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // 1. Live Inbox & Two-Way Chat State
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [selectedJid, setSelectedJid] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatFilter, setChatFilter] = useState<'all' | 'customers' | 'unread'>('all');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'whatsapp' | 'facebook' | 'instagram'>('all');
  const [chatInputText, setChatInputText] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatMessage, setNewChatMessage] = useState('');

  // Quick Replies & Slash Command State
  const [quickReplies, setQuickReplies] = useState<QuickReplyItem[]>([
    { id: 'qr_bkash', label: '💳 bKash Info', shortcut: '/bkash', text: 'বিকাশ / নগদ (Personal): 01889560141\nঅনুগ্রহ করে টাকা পাঠিয়ে লাস্ট ৪ ডিজিট এখানে জানান।' },
    { id: 'qr_rules', label: '📌 Rules', shortcut: '/rules', text: '১. কোনো প্রকার পাসওয়ার্ড পরিবর্তন করবেন না।\n২. নির্ধারিত স্ক্রিনের বাইরে অন্য স্ক্রিন ব্যবহার নিষিদ্ধ।' },
    { id: 'qr_thanks', label: '⚡ Thank You', shortcut: '/thanks', text: 'Thank you for choosing MS Digital Store! Feel free to reach out anytime.' }
  ]);
  const [showSlashSuggestions, setShowSlashSuggestions] = useState(false);
  const [slashFilterQuery, setSlashFilterQuery] = useState('');

  // 2. Bulk Broadcast State (Anti-Ban Engine)
  const [bulkAudienceType, setBulkAudienceType] = useState<'all' | 'due' | 'due_soon' | 'expired' | 'custom'>('due_soon');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [bulkTemplateBody, setBulkTemplateBody] = useState<string>('');
  const [antiBanDelay, setAntiBanDelay] = useState<number>(5);
  const [batchSize, setBatchSize] = useState<number>(20);
  const [batchPause, setBatchPause] = useState<number>(15);
  const [isSendingBulk, setIsSendingBulk] = useState<boolean>(false);
  const [bulkProgress, setBulkProgress] = useState<{ sent: number; total: number; failed: number } | null>(null);

  // 3. Direct Message & A4 PDF State
  const [directPhone, setDirectPhone] = useState<string>('');
  const [directName, setDirectName] = useState<string>('');
  const [directMessage, setDirectMessage] = useState<string>('');
  const [directSendPdf, setDirectSendPdf] = useState<boolean>(true);
  const [isSendingDirect, setIsSendingDirect] = useState<boolean>(false);

  // 4. Testing Panel State
  const [testPhone, setTestPhone] = useState<string>('');
  const [testMessage, setTestMessage] = useState<string>('');
  const [isSendingTest, setIsSendingTest] = useState<boolean>(false);
  const [selectedErrorType, setSelectedErrorType] = useState<string>('AUTH_FAILED');

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const lastMsgCountRef = useRef<number>(0);
  const pollIntervalRef = useRef<any>(null);

  const [fbEnabled, setFbEnabled] = useState<boolean>(true);

  const showAlert = (type: 'success' | 'error' | 'info', text: string) => {
    setActionAlert({ type, text });
    setTimeout(() => setActionAlert(null), 5000);
  };

  const fetchStatus = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/status');
      if (res.ok) {
        const data: WhatsAppStatus = await res.json();
        setStatusData(prev => {
          if (prev?.status === data.status && prev?.reconnectAttempts === data.reconnectAttempts) {
            return prev;
          }
          return data;
        });
        if (data.status === 'CONNECTED' && showQrModal) {
          setShowQrModal(false);
          showAlert('success', `WhatsApp Connected as +${data.connectedUser?.phone || 'Active'}!`);
        }
      }
    } catch (e) {}
  };

  const fetchFbStatus = async () => {
    try {
      const res = await fetchWithAuth('/api/facebook/status');
      if (res.ok) {
        const data = await res.json();
        setFbEnabled(data.config?.enabled !== false);
      }
    } catch (e) {}
  };

  const fetchChats = async () => {
    try {
      const res = await fetchWithAuth(`/api/whatsapp/chats?q=${encodeURIComponent(chatSearchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        const incomingChats = data.chats || [];
        setChats(prev => {
          if (prev.length === incomingChats.length && prev[0]?.lastTimestamp === incomingChats[0]?.lastTimestamp) {
            return prev;
          }
          return incomingChats;
        });
        if (!selectedJid && incomingChats.length > 0) {
          setSelectedJid(incomingChats[0].jid);
        }
      }
    } catch (e) {}
  };

  const fetchMessagesForJid = async (jid: string, isInitial = false) => {
    try {
      const res = await fetchWithAuth(`/api/whatsapp/messages?jid=${encodeURIComponent(jid)}`);
      if (res.ok) {
        const data = await res.json();
        const incomingMsgs: ChatMessage[] = data.messages || [];
        
        setActiveMessages(prev => {
          if (
            !isInitial &&
            prev.length === incomingMsgs.length &&
            prev[prev.length - 1]?.id === incomingMsgs[incomingMsgs.length - 1]?.id
          ) {
            return prev;
          }
          return incomingMsgs;
        });

        if (isInitial || incomingMsgs.length > lastMsgCountRef.current) {
          lastMsgCountRef.current = incomingMsgs.length;
          setTimeout(() => {
            if (messagesContainerRef.current) {
              messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
            }
          }, 50);
        }
      }
    } catch (e) {}
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/templates');
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
        if (data.length > 0 && !bulkTemplateBody) {
          setBulkTemplateBody(data[1]?.body || data[0]?.body);
        }
      }
    } catch (e) {}
  };

  const fetchLogs = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {}
  };

  const fetchQuickReplies = async () => {
    try {
      const res = await fetchWithAuth('/api/whatsapp/quick-replies');
      if (res.ok) {
        const data = await res.json();
        if (data.quickReplies && data.quickReplies.length > 0) {
          setQuickReplies(data.quickReplies);
        }
      }
    } catch (e) {}
  };

  // Poll chats & active thread messages every 3.5 seconds
  useEffect(() => {
    fetchStatus();
    fetchFbStatus();
    fetchChats();
    fetchTemplates();
    fetchLogs();
    fetchQuickReplies();

    pollIntervalRef.current = setInterval(() => {
      fetchStatus();
      fetchFbStatus();
      fetchChats();
      if (selectedJid) {
        fetchMessagesForJid(selectedJid, false);
      }
    }, 5000);

    // Instant Real-Time Server-Sent Events (SSE) Stream
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/whatsapp/live-stream');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'NEW_MESSAGE') {
            fetchChats();
            if (selectedJid && (data.jid === selectedJid || data.message?.jid === selectedJid)) {
              fetchMessagesForJid(selectedJid, false);
            }
          } else if (data.type === 'STATUS_UPDATE') {
            if (data.status) setStatusData(data.status);
          } else if (data.type === 'CHATS_UPDATE') {
            fetchChats();
          }
        } catch (e) {}
      };
    } catch (e) {}

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (eventSource) eventSource.close();
    };
  }, [selectedJid, chatSearchQuery]);

  useEffect(() => {
    if (selectedJid) {
      lastMsgCountRef.current = 0;
      fetchMessagesForJid(selectedJid, true);
    }
  }, [selectedJid]);

  // Slash commands autocomplete calculation
  const slashMatchingReplies = chatInputText.startsWith('/')
    ? quickReplies.filter((qr) => {
        const query = chatInputText.slice(1).toLowerCase().trim();
        if (!query) return true;
        return (
          qr.shortcut.toLowerCase().includes(query) ||
          qr.label.toLowerCase().includes(query) ||
          qr.text.toLowerCase().includes(query)
        );
      })
    : [];

  const handleConnect = async (forceNew = false) => {
    setIsConnecting(true);
    try {
      const res = await fetchWithAuth('/api/whatsapp/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceNew }),
      });
      const data = await res.json();
      if (data.status === 'CONNECTED') {
        setStatusData(data);
        showAlert('success', `WhatsApp is already active for +${data.connectedUser?.phone || 'account'}!`);
      } else {
        setShowQrModal(true);
        fetchStatus();
      }
    } catch (err: any) {
      showAlert('error', 'Failed to connect: ' + err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect WhatsApp?')) return;
    try {
      const res = await fetchWithAuth('/api/whatsapp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullLogout: false }),
      });
      const data = await res.json();
      if (data.success) {
        showAlert('info', 'WhatsApp session disconnected.');
        fetchStatus();
      }
    } catch (err: any) {
      showAlert('error', 'Error during disconnect: ' + err.message);
    }
  };

  // Send live chat message in inbox (Omnichannel: WhatsApp or Facebook)
  const handleSendLiveMessage = async (customText?: string) => {
    const textToSend = (customText !== undefined ? customText : chatInputText).trim();
    if (!selectedJid || !textToSend) return;
    setChatInputText('');
    setShowSlashSuggestions(false);
    setIsSendingChat(true);

    try {
      let res;
      if (selectedJid.startsWith('fb_')) {
        res = await fetchWithAuth('/api/facebook/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientId: selectedJid.replace('fb_', ''),
            message: textToSend,
          }),
        });
      } else {
        res = await fetchWithAuth('/api/whatsapp/send-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jid: selectedJid,
            message: textToSend,
          }),
        });
      }

      const data = await res.json();
      if (data.success) {
        fetchMessagesForJid(selectedJid, true);
        fetchChats();
      } else {
        showAlert('error', data.error || 'Failed to send message');
      }
    } catch (e: any) {
      showAlert('error', 'Network error: ' + e.message);
    } finally {
      setIsSendingChat(false);
    }
  };

  // Delete a chat conversation thread
  const handleDeleteChat = async (jid: string, name?: string) => {
    if (!confirm(`Are you sure you want to delete the conversation history with ${name || jid}?`)) {
      return;
    }
    try {
      const res = await fetchWithAuth(`/api/whatsapp/chats/${encodeURIComponent(jid)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', 'Conversation deleted successfully.');
        setChats(prev => prev.filter(c => c.jid !== jid));
        if (selectedJid === jid) {
          setSelectedJid(null);
          setActiveMessages([]);
        }
      } else {
        showAlert('error', data.error || 'Failed to delete chat');
      }
    } catch (e: any) {
      showAlert('error', 'Network error: ' + e.message);
    }
  };

  // Start a new chat with any number
  const handleStartNewChat = async () => {
    if (!newChatPhone.trim()) {
      alert('Please enter a valid phone number');
      return;
    }
    const initialText = newChatMessage.trim() || 'Hello! This is MS Digital Store.';
    try {
      const res = await fetchWithAuth('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: newChatPhone.trim(),
          message: initialText,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowNewChatModal(false);
        setNewChatPhone('');
        setNewChatMessage('');
        showAlert('success', 'Chat started successfully!');
        fetchChats();
      } else {
        alert(data.error || 'Failed to start chat');
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  };

  // Filtered Chats
  const filteredChats = chats.filter(c => {
    if (chatFilter === 'unread') return c.unreadCount > 0;
    if (chatFilter === 'customers') {
      return customers.some(cust => cust.phones?.some(p => p.replace(/[^\d]/g, '').includes(c.phone) || c.phone.includes(p.replace(/[^\d]/g, ''))));
    }
    return true;
  });

  // Selected Active Chat & Matched CRM Customer
  const activeChat = chats.find(c => c.jid === selectedJid);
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

  // Filter Target Recipients for Bulk Broadcast
  const getBulkRecipients = () => {
    if (bulkAudienceType === 'all') {
      return customers.map(c => ({
        name: c.name,
        phone: c.phones?.[0],
        dueAmount: c.dueAmount,
        companyName: companySettings?.company_name || 'MS Digital Store',
      }));
    }
    if (bulkAudienceType === 'due') {
      return customers
        .filter(c => (c.dueAmount || 0) > 0)
        .map(c => ({
          name: c.name,
          phone: c.phones?.[0],
          dueAmount: c.dueAmount,
          companyName: companySettings?.company_name || 'MS Digital Store',
        }));
    }
    if (bulkAudienceType === 'due_soon') {
      return subscriptions
        .filter(s => s.status === 'DUE SOON' || s.status === 'ACTIVE')
        .map(s => {
          const cust = customers.find(c => c.id === s.customerId);
          return {
            name: cust?.name || s.customerName || 'Customer',
            phone: cust?.phones?.[0] || '',
            productName: s.service,
            expireDate: s.renewalDate,
            daysLeft: s.renewalDate ? Math.max(1, Math.ceil((new Date(s.renewalDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : '3',
            dueAmount: s.dueAmount,
            companyName: companySettings?.company_name || 'MS Digital Store',
          };
        });
    }
    if (bulkAudienceType === 'expired') {
      return subscriptions
        .filter(s => s.status === 'EXPIRED')
        .map(s => {
          const cust = customers.find(c => c.id === s.customerId);
          return {
            name: cust?.name || s.customerName || 'Customer',
            phone: cust?.phones?.[0] || '',
            productName: s.service,
            expireDate: s.renewalDate,
            companyName: companySettings?.company_name || 'MS Digital Store',
          };
        });
    }
    if (bulkAudienceType === 'custom') {
      return customers
        .filter(c => selectedCustomerIds.includes(c.id))
        .map(c => ({
          name: c.name,
          phone: c.phones?.[0],
          dueAmount: c.dueAmount,
          companyName: companySettings?.company_name || 'MS Digital Store',
        }));
    }
    return [];
  };

  const handleSendBulkBroadcast = async () => {
    const recipients = getBulkRecipients().filter(r => Boolean(r.phone));
    if (recipients.length === 0) {
      showAlert('error', 'No valid recipients selected.');
      return;
    }
    if (!bulkTemplateBody.trim()) {
      showAlert('error', 'Template message cannot be empty.');
      return;
    }

    if (!confirm(`Are you sure you want to broadcast to ${recipients.length} recipients?\nAnti-Ban random delay: ${antiBanDelay}s per message.`)) {
      return;
    }

    setIsSendingBulk(true);
    setBulkProgress({ sent: 0, total: recipients.length, failed: 0 });

    try {
      const res = await fetchWithAuth('/api/whatsapp/send-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipients,
          templateBody: bulkTemplateBody,
          delaySeconds: antiBanDelay,
          batchSize: batchSize,
          pauseSeconds: batchPause,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setBulkProgress({ sent: data.successCount, total: data.total, failed: data.failedCount });
        showAlert('success', `Broadcast completed! Sent: ${data.successCount}, Failed: ${data.failedCount}`);
        fetchChats();
      } else {
        showAlert('error', data.error || 'Bulk broadcast failed.');
      }
    } catch (err: any) {
      showAlert('error', 'Error in broadcast: ' + err.message);
    } finally {
      setIsSendingBulk(false);
    }
  };

  const isConnected = statusData?.status === 'CONNECTED';

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER & CONNECTION BAR */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">
                WhatsApp Live Central
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                isConnected
                  ? 'bg-emerald-500 text-white shadow-xs animate-pulse'
                  : statusData?.status === 'WAITING_QR'
                  ? 'bg-amber-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}>
                {statusData?.status || 'DISCONNECTED'}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {isConnected
                ? `Logged in: +${statusData?.connectedUser?.phone} (${statusData?.connectedUser?.name || 'MS Digital Store'}) • Baileys Web Multi-Device`
                : 'Scan QR Code to connect your WhatsApp account for 1-click messaging & live inbox'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          {isConnected ? (
            <>
              <button
                type="button"
                onClick={() => { fetchStatus(); fetchChats(); showAlert('info', 'Status and chats refreshed'); }}
                className="p-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Refresh Status"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:border-rose-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" /> Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleConnect(false)}
              disabled={isConnecting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold transition-all shadow-md shadow-emerald-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              {isConnecting ? 'Generating QR...' : 'Link WhatsApp (Scan QR)'}
            </button>
          )}
        </div>
      </div>

      {/* Action Alert Banner */}
      {actionAlert && (
        <div className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 animate-in fade-in ${
          actionAlert.type === 'success'
            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
            : actionAlert.type === 'error'
            ? 'bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
            : 'bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-300'
        }`}>
          {actionAlert.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{actionAlert.text}</span>
        </div>
      )}

      {/* 2. NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('inbox')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'inbox'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" /> 💬 Live Chat & Inbox
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bulk')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'bulk'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <Flame className="w-4 h-4" /> 🚀 Bulk Broadcast (Anti-Ban)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('direct')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'direct'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <Send className="w-4 h-4" /> ⚡ 1-Click Direct & A4 PDF
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'templates'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" /> 📋 Templates Manager
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('testing')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'testing'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <Terminal className="w-4 h-4" /> 🧪 Diagnostic & Logs
        </button>
      </div>

      {/* TAB 1: LIVE CHAT & INBOX (OFFICIAL WHATSAPP WEB EXPERIENCE) */}
      {activeTab === 'inbox' && (
        <WhatsAppWebChat
          chats={filteredChats}
          selectedJid={selectedJid}
          onSelectJid={setSelectedJid}
          activeMessages={activeMessages}
          onSendMessage={async (text) => {
            await handleSendLiveMessage(text);
          }}
          onDeleteChat={handleDeleteChat}
          onRefreshMessages={(jid) => fetchMessagesForJid(jid, true)}
          onNewChat={() => setShowNewChatModal(true)}
          quickReplies={quickReplies}
          customers={customers}
          subscriptions={subscriptions}
          currency={currency}
          companySettings={companySettings}
          isConnected={statusData?.status === 'CONNECTED'}
          connectedPhone={statusData?.connectedUser?.phone}
          connectedName={statusData?.connectedUser?.name}
          connectedAvatar={statusData?.connectedUser?.avatar}
        />
      )}

      {/* TAB 2: BULK BROADCAST & PROMO CAMPAIGN (ANTI-BAN PROTECTED) */}
      {activeTab === 'bulk' && (
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-purple-600" /> Safe Bulk Broadcast & Promo Engine
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Send personalized offers & renewal notifications with built-in Anti-Ban Jitter & Batch Cooldown protection
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Audience & Template Editor */}
            <div className="lg:col-span-2 space-y-4">
              {/* Audience Select */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-2">
                  1. Select Target Audience
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'due_soon', label: '⏰ Due Soon', count: subscriptions.filter(s => s.status === 'DUE SOON' || s.status === 'ACTIVE').length },
                    { id: 'due', label: '💰 Due Customers', count: customers.filter(c => (c.dueAmount || 0) > 0).length },
                    { id: 'expired', label: '🛑 Expired Subs', count: subscriptions.filter(s => s.status === 'EXPIRED').length },
                    { id: 'all', label: '👥 All Customers', count: customers.length },
                  ].map(aud => (
                    <button
                      key={aud.id}
                      type="button"
                      onClick={() => setBulkAudienceType(aud.id as any)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        bulkAudienceType === aud.id
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 font-bold shadow-xs'
                          : 'border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <p className="text-xs font-black">{aud.label}</p>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5 block">{aud.count} recipients</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Template Body */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    2. Broadcast Message Template
                  </label>
                </div>

                <div className="flex flex-wrap gap-1 bg-gray-50 dark:bg-slate-800/60 p-2 rounded-xl border border-gray-200 dark:border-slate-700">
                  {['{customer_name}', '{product_name}', '{due_amount}', '{expire_date}', '{days_left}', '{invoice_url}'].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setBulkTemplateBody(prev => prev + ' ' + tag)}
                      className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-200 cursor-pointer"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={8}
                  value={bulkTemplateBody}
                  onChange={(e) => setBulkTemplateBody(e.target.value)}
                  placeholder="Enter broadcast message with placeholders..."
                  className="w-full p-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 leading-relaxed"
                />
              </div>
            </div>

            {/* Right Col: Anti-Ban Protection Settings */}
            <div className="space-y-4 bg-gray-50/50 dark:bg-slate-800/30 p-5 rounded-3xl border border-gray-200 dark:border-slate-800">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Anti-Ban Safeguards
              </h4>

              {/* Slider: Delay */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Random Jitter Delay:</span>
                  <span className="text-purple-600 font-mono">{antiBanDelay}s - {antiBanDelay + 2.5}s</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="12"
                  value={antiBanDelay}
                  onChange={(e) => setAntiBanDelay(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
                <p className="text-[10px] text-gray-400">Randomized delay per message prevents spam detection algorithms.</p>
              </div>

              {/* Batch Size */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Max Batch Size:</span>
                  <span className="text-purple-600 font-mono">{batchSize} msgs</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="50"
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
              </div>

              {/* Progress Box */}
              {bulkProgress && (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-purple-200 dark:border-purple-900 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Broadcast Progress:</span>
                    <span>{bulkProgress.sent} / {bulkProgress.total}</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-600 h-full transition-all duration-300"
                      style={{ width: `${(bulkProgress.sent / bulkProgress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSendBulkBroadcast}
                disabled={isSendingBulk}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-black transition-all shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Flame className="w-4 h-4" />
                {isSendingBulk ? 'Broadcasting with Anti-Ban...' : `Launch Broadcast (${getBulkRecipients().length} Recipients)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT MESSAGE & A4 PDF */}
      {activeTab === 'direct' && (
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl max-w-2xl mx-auto space-y-4 animate-in fade-in">
          <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-600" /> Direct 1-Click Message & A4 PDF Send
          </h3>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Recipient Phone Number</label>
            <input
              type="text"
              value={directPhone}
              onChange={(e) => setDirectPhone(e.target.value)}
              placeholder="01889560141 or +8801889560141"
              className="w-full p-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Message Text</label>
            <textarea
              rows={6}
              value={directMessage}
              onChange={(e) => setDirectMessage(e.target.value)}
              placeholder="Type your message..."
              className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs"
            />
          </div>

          <label className="flex items-center gap-3 p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800 cursor-pointer">
            <input
              type="checkbox"
              checked={directSendPdf}
              onChange={(e) => setDirectSendPdf(e.target.checked)}
              className="rounded text-blue-600 w-4 h-4"
            />
            <div>
              <p className="text-xs font-bold text-blue-950 dark:text-blue-200">Attach Official A4 PDF Invoice Document</p>
              <p className="text-[11px] text-gray-500">Auto-generates clean vector A4 PDF file directly to WhatsApp.</p>
            </div>
          </label>

          <button
            type="button"
            onClick={async () => {
              if (!directPhone.trim() || !directMessage.trim()) {
                alert('Please enter phone and message.');
                return;
              }
              setIsSendingDirect(true);
              try {
                const endpoint = directSendPdf ? '/api/whatsapp/send-pdf' : '/api/whatsapp/send';
                const body = directSendPdf
                  ? {
                      phone: directPhone,
                      caption: directMessage,
                      invoice: {
                        id: 'INV-MANUAL',
                        invoiceNumber: 'INV-MANUAL',
                        customerName: directName || 'Customer',
                        customerPhone: directPhone,
                        service: 'Digital Subscription',
                        total: 1000,
                        paidAmount: 1000,
                        dueAmount: 0,
                        status: 'PAID'
                      },
                      companySettings
                    }
                  : { phone: directPhone, message: directMessage };

                const res = await fetchWithAuth(endpoint, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(body),
                });
                const data = await res.json();
                if (data.success) {
                  showAlert('success', 'Message sent successfully!');
                  setDirectMessage('');
                } else {
                  showAlert('error', data.error || 'Failed to send message');
                }
              } catch (e: any) {
                showAlert('error', e.message);
              } finally {
                setIsSendingDirect(false);
              }
            }}
            disabled={isSendingDirect}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs transition-all shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50"
          >
            {isSendingDirect ? 'Sending via WhatsApp...' : '🚀 Send Direct Message'}
          </button>
        </div>
      )}

      {/* TAB 4: TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 animate-in fade-in">
          <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" /> WhatsApp Message Templates
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {templates.map(tpl => (
              <div key={tpl.id} className="p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 uppercase">{tpl.category}</span>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white">{tpl.name}</h4>
                <p className="text-xs text-gray-500 font-mono whitespace-pre-wrap">{tpl.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TESTING & LOGS */}
      {activeTab === 'testing' && (
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 animate-in fade-in">
          <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-600" /> WhatsApp Diagnostics & Live Engine Logs
          </h3>

          <div className="p-4 bg-slate-950 text-slate-200 rounded-2xl font-mono text-xs max-h-96 overflow-y-auto space-y-1.5">
            {logs.map(l => (
              <div key={l.id} className="flex gap-2">
                <span className="text-gray-500">[{new Date(l.timestamp).toLocaleTimeString()}]</span>
                <span className={`font-bold ${l.level === 'SUCCESS' ? 'text-emerald-400' : l.level === 'ERROR' ? 'text-rose-400' : 'text-blue-400'}`}>[{l.tag}]</span>
                <span>{l.message}</span>
              </div>
            ))}
            {logs.length === 0 && <p className="text-gray-500">No logs available.</p>}
          </div>
        </div>
      )}

      {/* QR MODAL */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-base font-black text-gray-900 dark:text-white">Scan WhatsApp QR Code</h3>
            {statusData?.qrCodeDataUrl ? (
              <img src={statusData.qrCodeDataUrl} alt="QR Code" className="mx-auto w-64 h-64 rounded-2xl shadow-md border" />
            ) : (
              <div className="w-64 h-64 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
              </div>
            )}
            <p className="text-xs text-gray-500">Open WhatsApp on your phone ➔ Linked Devices ➔ Link a Device ➔ Scan this QR Code.</p>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 bg-gray-200 dark:bg-slate-800 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* NEW CHAT MODAL */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-base font-black text-gray-900 dark:text-white">Start New WhatsApp Chat</h3>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Phone Number *</label>
              <input
                type="text"
                value={newChatPhone}
                onChange={(e) => setNewChatPhone(e.target.value)}
                placeholder="01889560141"
                className="w-full p-2.5 bg-gray-50 dark:bg-slate-800 border rounded-xl text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Initial Message</label>
              <textarea
                rows={3}
                value={newChatMessage}
                onChange={(e) => setNewChatMessage(e.target.value)}
                placeholder="Hello! This is MS Digital Store..."
                className="w-full p-2.5 bg-gray-50 dark:bg-slate-800 border rounded-xl text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="flex-1 py-2.5 bg-gray-200 dark:bg-slate-800 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30"
              >
                Send & Open Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
