const path = require('path');
const fs = require('fs/promises');
const fsSync = require('fs');
const qrcode = require('qrcode');
const pino = require('pino');

// Import Baileys modules safely
let makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion;
try {
  const baileys = require('@whiskeysockets/baileys');
  makeWASocket = baileys.default || baileys.makeWASocket;
  useMultiFileAuthState = baileys.useMultiFileAuthState;
  DisconnectReason = baileys.DisconnectReason;
  fetchLatestBaileysVersion = baileys.fetchLatestBaileysVersion;
} catch (err) {
  console.error('❌ Failed to load Baileys library:', err.message);
}

class WhatsAppService {
  constructor() {
    this.sock = null;
    this.status = 'DISCONNECTED'; // DISCONNECTED | WAITING_QR | CONNECTING | CONNECTED | EXPIRED | ERROR
    this.qrCodeRaw = null;
    this.qrCodeDataUrl = null;
    this.qrGeneratedAt = null;
    this.qrExpiresAt = null;
    this.connectedUser = null;
    this.connectionTime = null;
    this.lastError = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.authFolder = path.join(__dirname, '..', 'baileys_auth_info');
    this.configPath = path.join(__dirname, '..', 'whatsapp_config.json');
    this.historyPath = path.join(__dirname, '..', 'whatsapp_history.json');
    this.messagesPath = path.join(__dirname, '..', 'whatsapp_messages.json');
    this.contactsPath = path.join(__dirname, '..', 'whatsapp_contacts.json');
    this.config = {
      autoRules: {},
      templates: [],
      quickReplies: [],
      settings: { antiBanDelaySeconds: 4, sendTypingPresence: true }
    };
    this.logs = [];
    this.isManualDisconnect = false;
    this.isInitializing = false;

    // Messages and contacts memory cache
    this.messagesMap = {}; // jid -> Array of messages
    this.contactsMap = {}; // jid -> { name, phone, pushName, lastSeen, avatar }
    this.eventClients = []; // Active Server-Sent Events (SSE) live streams

    // Ensure storage folder exists
    if (!fsSync.existsSync(this.authFolder)) {
      fsSync.mkdirSync(this.authFolder, { recursive: true });
    }

    try {
      if (fsSync.existsSync(this.configPath)) {
        const raw = fsSync.readFileSync(this.configPath, 'utf8');
        this.config = JSON.parse(raw);
      }
    } catch (e) {
      this.config = this.getDefaultConfig();
    }

    this.loadMessagesStore();
    this.loadContactsStore();
    this.addLog('INFO', 'SYSTEM', 'WhatsApp Service initialized with Live Chat & Anti-Ban support.');

    // Auto-connect on startup if session credentials exist on disk
    if (fsSync.existsSync(path.join(this.authFolder, 'creds.json'))) {
      this.addLog('INFO', 'AUTH', 'Saved WhatsApp session found. Auto-connecting in background...');
      setTimeout(() => {
        this.initializeSocket(false);
      }, 1500);
    }
  }

  addLog(level, tag, message, details = null) {
    const entry = {
      id: Date.now() + '-' + Math.round(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      level, // INFO, SUCCESS, WARN, ERROR
      tag,   // AUTH, QR, MSG, SYSTEM, RECONNECT
      message,
      details: details ? (typeof details === 'object' ? JSON.stringify(details) : String(details)) : null
    };
    this.logs.unshift(entry);
    if (this.logs.length > 200) this.logs.pop();
    console.log(`[WhatsAppService][${level}][${tag}] ${message}`);
  }

  async loadConfig() {
    try {
      if (fsSync.existsSync(this.configPath)) {
        const raw = await fs.readFile(this.configPath, 'utf8');
        this.config = JSON.parse(raw);
      } else {
        this.config = this.getDefaultConfig();
        await this.saveConfig();
      }
    } catch (e) {
      this.config = this.getDefaultConfig();
    }
  }

  async saveConfig() {
    try {
      await fs.writeFile(this.configPath, JSON.stringify(this.config, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to save whatsapp config:', e.message);
    }
  }

  loadMessagesStore() {
    try {
      if (fsSync.existsSync(this.messagesPath)) {
        const raw = fsSync.readFileSync(this.messagesPath, 'utf8');
        this.messagesMap = JSON.parse(raw);
      }
    } catch (e) {
      this.messagesMap = {};
    }
  }

  async saveMessagesStore() {
    try {
      await fs.writeFile(this.messagesPath, JSON.stringify(this.messagesMap, null, 2), 'utf8');
    } catch (e) {}
  }

  loadContactsStore() {
    try {
      if (fsSync.existsSync(this.contactsPath)) {
        const raw = fsSync.readFileSync(this.contactsPath, 'utf8');
        this.contactsMap = JSON.parse(raw);
      }
    } catch (e) {
      this.contactsMap = {};
    }
  }

  async saveContactsStore() {
    try {
      await fs.writeFile(this.contactsPath, JSON.stringify(this.contactsMap, null, 2), 'utf8');
    } catch (e) {}
  }

  getDefaultConfig() {
    return {
      autoRules: {
        expiringSoon: {
          enabled: true,
          daysBefore: 3,
          templateId: 'tpl_expiring_soon'
        },
        expired: {
          enabled: true,
          templateId: 'tpl_expired'
        },
        dueReminder: {
          enabled: true,
          templateId: 'tpl_due_reminder'
        },
        orderWelcome: {
          enabled: true,
          templateId: 'tpl_order_welcome'
        }
      },
      templates: [
        {
          id: 'tpl_due_reminder',
          name: 'Due Balance Reminder',
          category: 'Payment',
          body: 'Hello {customer_name},\n\nThis is a friendly reminder from *{company_name}* regarding your pending balance of *{due_amount}* for {product_name}.\n\nPlease clear the payment at your earliest convenience to maintain uninterrupted service.\n\n*Payment Details:*\nbKash / Nagad: 01889560141 (Personal)\n\nThank you for choosing {company_name}!'
        },
        {
          id: 'tpl_expiring_soon',
          name: 'Expiring Soon Alert',
          category: 'Renewal',
          body: 'Hello {customer_name},\n\nYour subscription for *{product_name}* will expire in *{days_left} days* (Expiry Date: {expire_date}).\n\nTo avoid any service disruption, please renew your subscription soon.\n\nRenew Link: {invoice_url}\n\nBest regards,\n*{company_name}*'
        },
        {
          id: 'tpl_order_welcome',
          name: 'Order Delivery & Receipt',
          category: 'Onboarding',
          body: 'Dear {customer_name},\n\nThank you for choosing *{company_name}*! Your order for *{product_name}* is confirmed and active.\n\n*Account Credentials & Instructions:*\n{credentials}\n\nInvoice URL: {invoice_url}\n\nIf you face any issues, feel free to reply directly here.'
        }
      ],
      settings: {
        antiBanDelaySeconds: 5,
        maxBatchSize: 20,
        batchPauseSeconds: 15,
        autoReconnect: true
      }
    };
  }

  /**
   * Save a single message into the chat store
   */
  saveMessageToStore(jid, msg) {
    if (!jid) return;
    if (!this.messagesMap[jid]) {
      this.messagesMap[jid] = [];
    }

    // Check if message already recorded
    const exists = this.messagesMap[jid].some(m => m.id === msg.id);
    if (!exists) {
      this.messagesMap[jid].push(msg);
      // Keep last 150 messages per conversation
      if (this.messagesMap[jid].length > 150) {
        this.messagesMap[jid].shift();
      }
      this.saveMessagesStore();
    }

    // Update contacts table
    const phone = jid.split('@')[0].replace(/[^\d]/g, '');
    if (!this.contactsMap[jid]) {
      this.contactsMap[jid] = {
        jid,
        phone,
        name: (!msg.fromMe && msg.senderName) ? msg.senderName : phone,
        lastMessage: msg.text,
        lastTimestamp: msg.timestamp || new Date().toISOString(),
        unreadCount: msg.fromMe ? 0 : 1
      };
    } else {
      this.contactsMap[jid].lastMessage = msg.text;
      this.contactsMap[jid].lastTimestamp = msg.timestamp || new Date().toISOString();
      if (!msg.fromMe) {
        this.contactsMap[jid].unreadCount = (this.contactsMap[jid].unreadCount || 0) + 1;
        // Only update contact's name if the message is NOT from me
        if (msg.senderName && msg.senderName !== phone && msg.senderName !== 'You') {
          this.contactsMap[jid].name = msg.senderName;
        }
      }
    }
    this.saveContactsStore();

    // Broadcast live real-time event to all connected UI clients
    this.broadcastEvent({
      type: 'NEW_MESSAGE',
      jid,
      message: msg,
      contact: this.contactsMap[jid]
    });
  }

  /**
   * Register SSE event listener for instant real-time live updates
   */
  addEventClient(res) {
    if (!this.eventClients) this.eventClients = [];
    this.eventClients.push(res);
    res.on('close', () => {
      this.eventClients = this.eventClients.filter(c => c !== res);
    });
  }

  /**
   * Broadcast real-time event to UI clients
   */
  broadcastEvent(data) {
    if (!this.eventClients || this.eventClients.length === 0) return;
    const payload = `data: ${JSON.stringify(data)}\n\n`;
    for (const client of this.eventClients) {
      try {
        client.write(payload);
      } catch (e) {}
    }
  }

  /**
   * Normalize any phone string or raw JID to standard Baileys JID format
   */
  normalizeJid(jid) {
    if (!jid) return null;
    if (jid.startsWith('fb_') || jid.startsWith('ig_')) return jid;
    if (jid.endsWith('@g.us') || jid === 'status@broadcast') return jid;
    const phone = jid.split(':')[0].split('@')[0].replace(/[^\d]/g, '');
    if (!phone) return null;
    return `${phone}@s.whatsapp.net`;
  }

  /**
   * Fetch WhatsApp Profile Picture / Avatar
   */
  async fetchProfilePicture(jid) {
    if (!this.sock || !jid || jid === 'status@broadcast') return null;
    const cleanJid = this.normalizeJid(jid);
    if (!cleanJid || cleanJid.startsWith('fb_') || cleanJid.startsWith('ig_')) return null;

    if (this.contactsMap[cleanJid]?.avatar) return this.contactsMap[cleanJid].avatar;
    if (this.contactsMap[jid]?.avatar) return this.contactsMap[jid].avatar;

    try {
      let url = null;
      try {
        url = await this.sock.profilePictureUrl(cleanJid, 'preview');
      } catch (e1) {
        try {
          url = await this.sock.profilePictureUrl(cleanJid, 'image');
        } catch (e2) {}
      }

      if (url) {
        if (!this.contactsMap[cleanJid]) {
          const phone = cleanJid.split('@')[0];
          this.contactsMap[cleanJid] = { jid: cleanJid, phone, name: phone, lastMessage: '', lastTimestamp: new Date().toISOString(), unreadCount: 0 };
        }
        this.contactsMap[cleanJid].avatar = url;
        if (this.contactsMap[jid]) {
          this.contactsMap[jid].avatar = url;
        }
        this.saveContactsStore();
        return url;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  /**
   * Asynchronously sync profile pictures for all contacts in background
   */
  async syncAllContactsAvatars() {
    if (!this.sock || this.status !== 'CONNECTED') return;
    const contactKeys = Object.keys(this.contactsMap);
    (async () => {
      for (const jid of contactKeys) {
        if (!jid.endsWith('@g.us') && !this.contactsMap[jid]?.avatar) {
          try {
            const avatar = await this.fetchProfilePicture(jid);
            if (avatar) {
              this.broadcastEvent({
                type: 'CONTACT_AVATAR_UPDATE',
                jid,
                avatar
              });
            }
          } catch (e) {}
          await new Promise(r => setTimeout(r, 200));
        }
      }
    })().catch(() => {});
  }

  updateContactName(jid, name) {
    if (!jid || !name) return;
    const phone = jid.split('@')[0].replace(/[^\d]/g, '');
    if (!this.contactsMap[jid]) {
      this.contactsMap[jid] = {
        jid,
        phone,
        name,
        lastMessage: '',
        lastTimestamp: new Date().toISOString(),
        unreadCount: 0
      };
    } else {
      this.contactsMap[jid].name = name;
    }
    this.saveContactsStore();
  }

  /**
   * Initialize Baileys WASocket connection
   */
  async initializeSocket(forceNew = false) {
    if (!makeWASocket) {
      this.status = 'ERROR';
      this.lastError = {
        code: 'LIBRARY_MISSING',
        message: 'Baileys library is not installed.',
        possibleCause: 'npm package @whiskeysockets/baileys missing.',
        recommendedFix: 'Run npm install in backend directory.',
        timestamp: new Date().toISOString()
      };
      this.addLog('ERROR', 'SYSTEM', 'Cannot initialize: Baileys library is missing.');
      return;
    }

    if (this.isInitializing) {
      this.addLog('INFO', 'AUTH', 'Initialization already in progress. Skipping duplicate request.');
      return;
    }

    this.isInitializing = true;
    this.isManualDisconnect = false;

    try {
      this.status = 'CONNECTING';
      this.addLog('INFO', 'AUTH', 'Starting WhatsApp Web connection socket...');

      const credsExist = fsSync.existsSync(path.join(this.authFolder, 'creds.json'));
      if (forceNew && !credsExist) {
        await this.clearAuthSession();
      }

      // Load Multi-File Auth State
      const { state, saveCreds } = await useMultiFileAuthState(this.authFolder);

      let version = [2, 3000, 1015901307];
      try {
        if (fetchLatestBaileysVersion) {
          const v = await fetchLatestBaileysVersion();
          version = v.version;
        }
      } catch (err) {}

      const logger = pino({ level: 'silent' });

      this.sock = makeWASocket({
        version,
        logger,
        printQRInTerminal: false,
         auth: state,
        browser: ['MS Digital Store CRM', 'Chrome', '120.0.0.0'],
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 25000,
        retryRequestDelayMs: 2000,
        generateHighQualityLinkPreview: true,
        syncFullHistory: true,
        markOnlineOnConnect: false,
        fireInitQueries: true,
      });

      // Handle Credentials update
      this.sock.ev.on('creds.update', saveCreds);

      // Handle Connection updates (QR, Connecting, Connected, Disconnected)
      this.sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          this.status = 'WAITING_QR';
          this.qrCodeRaw = qr;
          this.qrGeneratedAt = new Date().toISOString();
          this.qrExpiresAt = new Date(Date.now() + 60000).toISOString();

          try {
            this.qrCodeDataUrl = await qrcode.toDataURL(qr, {
              width: 320,
              margin: 2,
              color: {
                dark: '#0f172a',
                light: '#ffffff'
              }
            });
            this.addLog('INFO', 'QR', 'New QR Code generated. Ready for WhatsApp scan.');
          } catch (qrErr) {
            this.addLog('ERROR', 'QR', 'Failed to generate QR Code image: ' + qrErr.message);
          }
        }

        if (connection === 'connecting') {
          this.status = 'CONNECTING';
          this.addLog('INFO', 'AUTH', 'Connecting to WhatsApp servers...');
        }

        if (connection === 'open') {
          this.status = 'CONNECTED';
          this.reconnectAttempts = 0;
          this.qrCodeRaw = null;
          this.qrCodeDataUrl = null;
          this.lastError = null;
          this.connectionTime = new Date().toISOString();

          const user = this.sock.user;
          let userAvatar = null;
          try {
            if (user?.id) {
              const cleanUserId = this.normalizeJid(user.id);
              userAvatar = await this.sock.profilePictureUrl(cleanUserId || user.id, 'image').catch(() => null);
            }
          } catch (e) {}

          this.connectedUser = {
            id: user?.id || 'unknown',
            phone: user?.id ? user.id.split(':')[0].replace(/[^\d]/g, '') : 'Connected',
            name: user?.name || 'MS Digital Store WhatsApp',
            avatar: userAvatar,
            platform: 'WhatsApp Web Multi-Device'
          };

          this.addLog('SUCCESS', 'AUTH', `WhatsApp Connected successfully! Logged in as +${this.connectedUser.phone} (${this.connectedUser.name})`, this.connectedUser);
          this.broadcastEvent({ type: 'STATUS_UPDATE', status: this.getStatus() });
          
          // Auto-fetch profile avatars in background
          this.syncAllContactsAvatars();
        }

        if (qr || connection === 'connecting') {
          this.broadcastEvent({ type: 'STATUS_UPDATE', status: this.getStatus() });
        }

        if (connection === 'close') {
          const statusCode = (lastDisconnect?.error)?.output?.statusCode;
          const errorMsg = lastDisconnect?.error?.message || 'Connection lost';
          const isRestart = statusCode === 515 || statusCode === DisconnectReason?.restartRequired;
          const isConflict = statusCode === 440;
          const isTerminated = statusCode === 428;
          const shouldReconnect = !this.isManualDisconnect && statusCode !== DisconnectReason?.loggedOut;

          this.addLog(isRestart ? 'INFO' : 'WARN', 'AUTH', `Connection closed. Status code: ${statusCode} (${errorMsg})`);

          if (isRestart) {
            this.status = 'CONNECTING';
          } else if (statusCode === DisconnectReason?.loggedOut) {
            this.status = 'DISCONNECTED';
            this.connectedUser = null;
            this.lastError = {
              code: 'LOGGED_OUT_401',
              message: errorMsg,
              possibleCause: 'Device was unlinked or logged out from WhatsApp mobile app.',
              recommendedFix: 'Click Link WhatsApp (Scan QR) and scan a fresh QR Code.',
              timestamp: new Date().toISOString()
            };
            await this.clearAuthSession();
          } else if (isConflict) {
            // 440 = Another WhatsApp Web session is active (conflict)
            this.status = 'DISCONNECTED';
            this.lastError = {
              code: 'CONFLICT_440',
              message: 'Another WhatsApp Web session is active. Only one connection allowed.',
              possibleCause: 'WhatsApp Web is open in another browser/device. Close it first.',
              recommendedFix: 'Close all other WhatsApp Web sessions, then click Reconnect.',
              timestamp: new Date().toISOString()
            };
            this.addLog('WARN', 'AUTH', 'Conflict detected (440). Another WhatsApp Web session is active. NOT auto-reconnecting to avoid loop.');
            // Do NOT auto-reconnect on conflict - it causes an infinite loop
          } else if (isTerminated) {
            // 428 = Connection terminated by server
            this.status = 'DISCONNECTED';
            this.lastError = {
              code: 'TERMINATED_428',
              message: 'Connection terminated by WhatsApp server.',
              possibleCause: 'Too many rapid reconnection attempts or session expired.',
              recommendedFix: 'Wait 30 seconds, then click Reconnect or scan a fresh QR.',
              timestamp: new Date().toISOString()
            };
            this.addLog('WARN', 'AUTH', 'Connection terminated (428). Stopping reconnect to avoid ban.');
            // Do NOT auto-reconnect on 428 - server is rejecting us
          } else {
            this.status = 'DISCONNECTED';
            this.lastError = {
              code: statusCode || 'CONNECTION_CLOSED',
              message: errorMsg,
              possibleCause: 'Network interruption or WhatsApp server timeout.',
              recommendedFix: 'Click Reconnect or scan a fresh QR Code.',
              timestamp: new Date().toISOString()
            };
          }

          // Only auto-reconnect for non-conflict, non-terminated, non-logged-out errors
          if (shouldReconnect && !isConflict && !isTerminated) {
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
              this.reconnectAttempts++;
              const delay = isRestart ? 1500 : Math.min(this.reconnectAttempts * 2500, 15000);
              this.addLog('INFO', 'RECONNECT', `Attempting auto-reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay / 1000}s...`);
              setTimeout(() => {
                this.isInitializing = false;
                this.initializeSocket(false);
              }, delay);
            } else {
              this.status = 'ERROR';
              this.addLog('ERROR', 'RECONNECT', 'Max auto-reconnection attempts reached.');
            }
          }
        }
      });

      // Handle Incoming & Outgoing Messages for Two-Way Live Chat
      this.sock.ev.on('messages.upsert', async ({ messages }) => {
        if (!Array.isArray(messages)) return;

        for (const msg of messages) {
          if (!msg.message) continue;
          const jid = msg.key.remoteJid;
          if (!jid || jid === 'status@broadcast' || jid.includes('@lid')) continue;
          if (this.connectedUser?.phone && jid.includes(this.connectedUser.phone)) continue;

          const isFromMe = Boolean(msg.key.fromMe);
          const text = msg.message?.conversation ||
                       msg.message?.extendedTextMessage?.text ||
                       msg.message?.imageMessage?.caption ||
                       msg.message?.videoMessage?.caption ||
                       msg.message?.documentMessage?.caption ||
                       (msg.message?.documentMessage ? '📄 Document Attachment' : '') ||
                       (msg.message?.imageMessage ? '📷 Photo' : '') ||
                       (msg.message?.audioMessage ? '🎵 Voice Note' : '') ||
                       '';

          const timestamp = msg.messageTimestamp
            ? new Date(Number(msg.messageTimestamp) * 1000).toISOString()
            : new Date().toISOString();

          const senderName = msg.pushName || (isFromMe ? 'You' : jid.split('@')[0]);

          this.saveMessageToStore(jid, {
            id: msg.key.id,
            jid,
            fromMe: isFromMe,
            text,
            senderName,
            timestamp,
            status: isFromMe ? 'DELIVERED' : 'RECEIVED'
          });

          if (!isFromMe && msg.pushName) {
            this.updateContactName(jid, msg.pushName);
          }

          // Human Handover Auto-Pause: If admin manually sends a message, pause AI bot for this contact
          if (isFromMe && !jid.endsWith('@g.us')) {
            try {
              const chatbotService = require('./chatbotService');
              chatbotService.pauseForCustomer(jid, 60);
            } catch (e) {}
          }

          // Incoming Message from Customer: Trigger Gemini AI Chatbot
          if (!isFromMe && !jid.endsWith('@g.us') && text && text.trim().length > 0) {
            setTimeout(async () => {
              try {
                const chatbotService = require('./chatbotService');
                const customerPhone = jid.split('@')[0].replace(/[^\d]/g, '');

                // Simulate human-like typing indicator
                try {
                  if (this.sock) await this.sock.sendPresenceUpdate('composing', jid);
                } catch (e) {}

                const reply = await chatbotService.generateReply(jid, customerPhone, text, senderName);

                try {
                  if (this.sock) await this.sock.sendPresenceUpdate('paused', jid);
                } catch (e) {}

                if (reply && reply.trim()) {
                  await this.sendMessage(customerPhone, reply, { recipientName: senderName });
                  this.addLog('SUCCESS', 'AI_BOT', `Gemini AI replied to ${customerPhone} (${senderName})`);
                }
              } catch (botErr) {
                console.error('❌ [WhatsApp][Chatbot] Error processing AI reply:', botErr.message);
              }
            }, 1200);
          }
        }
      });

      // Handle Contacts sync (Disabled name updating to prevent mismatches)
      this.sock.ev.on('contacts.upsert', (contacts) => {
        // We no longer update names from contacts.upsert to avoid mismatched names.
        // Names will only be set from active incoming/outgoing messages via msg.pushName
      });

      // Handle WhatsApp Historical Chat and Messages Sync on Connect
      this.sock.ev.on('messaging-history.set', ({ chats, contacts, messages }) => {
        // We no longer update names from history contacts array to avoid mismatches.
        if (Array.isArray(chats)) {
          for (const chat of chats) {
            if (!chat.id || chat.id === 'status@broadcast' || chat.id.includes('@lid')) continue;
            if (this.connectedUser?.phone && chat.id.includes(this.connectedUser.phone)) continue;
            if (chat.name === 'You') continue;
            const jid = chat.id;
            const phone = jid.split('@')[0].replace(/[^\d]/g, '');
            if (!this.contactsMap[jid]) {
              this.contactsMap[jid] = {
                jid,
                phone,
                name: phone, // Default to phone number, let messages update the real name
                lastMessage: '',
                lastTimestamp: chat.conversationTimestamp ? new Date(Number(chat.conversationTimestamp) * 1000).toISOString() : new Date().toISOString(),
                unreadCount: chat.unreadCount || 0
              };
            }
          }
        }
        if (Array.isArray(messages)) {
          for (const msg of messages) {
            if (!msg.message) continue;
            const jid = msg.key.remoteJid;
            if (!jid || jid === 'status@broadcast' || jid.includes('@lid')) continue;
            if (this.connectedUser?.phone && jid.includes(this.connectedUser.phone)) continue;
            const isFromMe = Boolean(msg.key.fromMe);
            const text = msg.message?.conversation ||
                         msg.message?.extendedTextMessage?.text ||
                         msg.message?.imageMessage?.caption ||
                         msg.message?.documentMessage?.caption ||
                         '';
            if (!text) continue;
            const timestamp = msg.messageTimestamp ? new Date(Number(msg.messageTimestamp) * 1000).toISOString() : new Date().toISOString();
            const senderName = msg.pushName || (isFromMe ? 'You' : jid.split('@')[0]);

            this.saveMessageToStore(jid, {
              id: msg.key.id || ('hist-' + Date.now()),
              jid,
              fromMe: isFromMe,
              text,
              senderName,
              timestamp,
              status: isFromMe ? 'DELIVERED' : 'RECEIVED'
            });
          }
        }
        this.saveContactsStore();
        this.saveMessagesStore();
        this.addLog('SUCCESS', 'AUTH', `WhatsApp Chat History Synced (${Object.keys(this.contactsMap).length} contacts loaded).`);
        
        // Auto-fetch profile avatars in background
        this.syncAllContactsAvatars();
      });

    } catch (error) {
      this.status = 'ERROR';
      this.lastError = {
        code: 'INITIALIZATION_FAILED',
        message: error.message,
        possibleCause: 'Failed to initialize Baileys socket.',
        recommendedFix: 'Click Reset Session and try generating QR Code again.',
        timestamp: new Date().toISOString()
      };
      this.addLog('ERROR', 'AUTH', 'Failed to initialize socket: ' + error.message);
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Clear auth session files completely
   */
  async clearAuthSession() {
    try {
      if (fsSync.existsSync(this.authFolder)) {
        const files = await fs.readdir(this.authFolder);
        for (const file of files) {
          await fs.unlink(path.join(this.authFolder, file)).catch(() => {});
        }
        await fs.rm(this.authFolder, { recursive: true, force: true }).catch(() => {});
      }
      this.connectedUser = null;
      this.qrCodeDataUrl = null;
      this.qrCodeRaw = null;
      
      // Clear memory caches so old chats don't show up for a new number
      this.messagesMap = {};
      this.contactsMap = {};
      await this.saveMessagesStore();
      await this.saveContactsStore();

      this.addLog('INFO', 'AUTH', 'Auth session and old chat cache cleared.');
    } catch (e) {
      console.error('Error clearing auth session:', e.message);
    }
  }

  /**
   * Disconnect or logout session
   */
  async disconnect(fullLogout = false) {
    this.isManualDisconnect = true;
    try {
      if (this.sock) {
        if (fullLogout) {
          try {
            await this.sock.logout();
          } catch (e) {}
        }
        try {
          this.sock.end(undefined);
        } catch (e) {}
        this.sock = null;
      }

      if (fullLogout) {
        await this.clearAuthSession();
      }

      this.status = 'DISCONNECTED';
      this.connectedUser = null;
      this.qrCodeDataUrl = null;
      this.qrCodeRaw = null;
      this.addLog('INFO', 'AUTH', fullLogout ? 'WhatsApp session completely logged out.' : 'WhatsApp disconnected by user.');
      return { success: true };
    } catch (err) {
      this.addLog('ERROR', 'AUTH', 'Error during disconnect: ' + err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Format any phone string to Baileys JID (8801XXXXXXXXX@s.whatsapp.net)
   */
  formatPhoneToJid(phoneStr) {
    if (!phoneStr) return null;
    let cleaned = phoneStr.replace(/[^\d]/g, '');
    if (cleaned.startsWith('01')) {
      cleaned = '88' + cleaned;
    } else if (cleaned.length === 10 && cleaned.startsWith('1')) {
      cleaned = '880' + cleaned;
    }
    if (cleaned.length < 10) return null;
    return `${cleaned}@s.whatsapp.net`;
  }

  /**
   * Send a direct text message
   */
  async sendMessage(toPhone, messageText, options = {}) {
    if (this.status !== 'CONNECTED' || !this.sock) {
      const err = 'WhatsApp is not connected. Please scan QR Code first.';
      this.addLog('WARN', 'MSG', `Cannot send message to ${toPhone}: ${err}`);
      return { success: false, error: err };
    }

    const jid = this.formatPhoneToJid(toPhone);
    if (!jid) {
      const err = 'Invalid phone number format.';
      this.addLog('ERROR', 'MSG', `Invalid phone number: ${toPhone}`);
      return { success: false, error: err };
    }

    try {
      // Simulate typing presence
      try {
        await this.sock.sendPresenceUpdate('composing', jid);
        await new Promise(r => setTimeout(r, 600));
      } catch (e) {}

      const result = await this.sock.sendMessage(jid, { text: messageText });

      try {
        await this.sock.sendPresenceUpdate('paused', jid);
      } catch (e) {}

      this.addLog('SUCCESS', 'MSG', `Message sent successfully to ${toPhone}`);

      this.saveMessageToStore(jid, {
        id: result?.key?.id || ('msg-' + Date.now()),
        jid,
        fromMe: true,
        text: messageText,
        senderName: 'You',
        timestamp: new Date().toISOString(),
        status: 'DELIVERED'
      });

      return {
        success: true,
        messageId: result?.key?.id,
        recipient: toPhone,
        status: 'DELIVERED'
      };
    } catch (err) {
      this.addLog('ERROR', 'MSG', `Failed to send message to ${toPhone}: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Send Official A4 PDF Document Invoice to customer WhatsApp
   */
  async sendInvoicePdf(toPhone, invoiceData, options = {}) {
    if (this.status !== 'CONNECTED' || !this.sock) {
      return { success: false, error: 'WhatsApp is not connected.' };
    }

    const jid = this.formatPhoneToJid(toPhone);
    if (!jid) {
      return { success: false, error: 'Invalid phone number format.' };
    }

    try {
      const pdfService = require('./pdfService');
      const pdfBuffer = await pdfService.generateInvoicePdf(invoiceData, options.companySettings || {});

      const invoiceNumber = invoiceData.invoiceNumber || invoiceData.id || 'INV';
      const fileName = `Invoice-${invoiceNumber}.pdf`;
      const caption = options.caption || `📄 *Official Invoice #${invoiceNumber}*\n*${options.companySettings?.company_name || 'MS Digital Store'}*\n\nPlease find your official A4 invoice PDF attached. Thank you for your business!`;

      try {
        await this.sock.sendPresenceUpdate('composing', jid);
        await new Promise(r => setTimeout(r, 1200));
      } catch (e) {}

      const result = await this.sock.sendMessage(jid, {
        document: pdfBuffer,
        mimetype: 'application/pdf',
        fileName: fileName,
        caption: caption
      });

      this.addLog('SUCCESS', 'MSG', `A4 PDF Invoice sent successfully to ${toPhone}`);

      this.saveMessageToStore(jid, {
        id: result?.key?.id || ('pdf-' + Date.now()),
        jid,
        fromMe: true,
        text: caption,
        hasDocument: true,
        fileName,
        timestamp: new Date().toISOString(),
        status: 'DELIVERED'
      });

      return {
        success: true,
        messageId: result?.key?.id,
        recipient: toPhone,
        fileName
      };
    } catch (err) {
      this.addLog('ERROR', 'MSG', `Failed to send PDF invoice to ${toPhone}: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Enhanced Anti-Ban Bulk Broadcast System
   */
  async sendBulkMessages(recipients, templateBody, options = {}) {
    if (this.status !== 'CONNECTED' || !this.sock) {
      return { success: false, error: 'WhatsApp is not connected.' };
    }

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return { success: false, error: 'No recipients provided.' };
    }

    const baseDelaySec = Number(options.delaySeconds) || this.config?.settings?.antiBanDelaySeconds || 5;
    const maxBatch = Number(options.batchSize) || this.config?.settings?.maxBatchSize || 20;
    const pauseSec = Number(options.pauseSeconds) || this.config?.settings?.batchPauseSeconds || 15;

    this.addLog('INFO', 'MSG', `Starting safe bulk broadcast to ${recipients.length} recipients (Delay: ${baseDelaySec}s, Batch: ${maxBatch})...`);

    const results = {
      total: recipients.length,
      successCount: 0,
      failedCount: 0,
      items: []
    };

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      const phone = recipient.phone || recipient.phones?.[0];
      const name = recipient.name || 'Valued Customer';

      if (!phone) {
        results.failedCount++;
        results.items.push({ phone: 'N/A', name, status: 'FAILED', error: 'No phone number' });
        continue;
      }

      // Replace template placeholders dynamically
      let text = templateBody
        .replace(/{customer_name}/g, name)
        .replace(/{company_name}/g, recipient.companyName || 'MS Digital Store')
        .replace(/{product_name}/g, recipient.productName || recipient.service || 'Digital Subscription')
        .replace(/{due_amount}/g, recipient.dueAmount ? `৳${recipient.dueAmount}` : '৳0')
        .replace(/{total_amount}/g, recipient.totalAmount ? `৳${recipient.totalAmount}` : '৳0')
        .replace(/{expire_date}/g, recipient.expireDate || recipient.renewalDate || 'N/A')
        .replace(/{days_left}/g, recipient.daysLeft || '0')
        .replace(/{invoice_url}/g, recipient.invoiceUrl || 'https://msdigitalstore.com');

      const sendResult = await this.sendMessage(phone, text, { recipientName: name });
      if (sendResult.success) {
        results.successCount++;
        results.items.push({ phone, name, status: 'DELIVERED' });
      } else {
        results.failedCount++;
        results.items.push({ phone, name, status: 'FAILED', error: sendResult.error });
      }

      // 1. Batch Pacing Cooldown
      if ((i + 1) % maxBatch === 0 && i < recipients.length - 1) {
        this.addLog('INFO', 'MSG', `Batch of ${maxBatch} reached. Anti-Ban cooldown pause for ${pauseSec}s...`);
        await new Promise(resolve => setTimeout(resolve, pauseSec * 1000));
      } else if (i < recipients.length - 1) {
        // 2. Random jitter anti-ban delay (baseDelay + 0 to 2.5s jitter)
        const jitter = Math.floor(Math.random() * 2500);
        await new Promise(resolve => setTimeout(resolve, (baseDelaySec * 1000) + jitter));
      }
    }

    this.addLog('SUCCESS', 'MSG', `Bulk broadcast finished: ${results.successCount} delivered, ${results.failedCount} failed.`);
    return { success: true, ...results };
  }

  /**
   * Get list of conversations / chats
   */
  getChats(searchQuery = '') {
    const q = (searchQuery || '').toLowerCase().trim();
    const chatList = Object.values(this.contactsMap).map(c => {
      const messages = this.messagesMap[c.jid] || [];
      const lastMsg = messages[messages.length - 1];
      return {
        jid: c.jid,
        phone: c.phone,
        name: c.name || c.phone,
        platform: c.platform || (c.jid.startsWith('fb_') ? 'facebook' : c.jid.startsWith('ig_') ? 'instagram' : 'whatsapp'),
        avatar: c.avatar,
        lastMessage: lastMsg?.text || c.lastMessage || 'No messages',
        lastTimestamp: lastMsg?.timestamp || c.lastTimestamp || new Date().toISOString(),
        unreadCount: c.unreadCount || 0,
        fromMe: lastMsg ? lastMsg.fromMe : false
      };
    });

    // Sort by latest timestamp
    chatList.sort((a, b) => new Date(b.lastTimestamp).getTime() - new Date(a.lastTimestamp).getTime());

    // Filter out @lid, status@broadcast, self, and invalid contacts
    const filteredChatList = chatList.filter(c => {
      if (c.jid.includes('@lid')) return false;
      if (c.jid === 'status@broadcast') return false;
      if (c.name.toLowerCase() === 'you') return false;
      if (this.connectedUser?.phone && c.phone.includes(this.connectedUser.phone)) return false;
      return true;
    });

    if (!q) return filteredChatList;

    return filteredChatList.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  }

  /**
   * Get all messages for a specific conversation JID
   */
  getMessages(jid) {
    if (!jid) return [];
    const formattedJid = (jid.startsWith('fb_') || jid.startsWith('ig_') || jid.includes('@'))
      ? jid
      : this.formatPhoneToJid(jid);
    if (!formattedJid) return [];

    // Clear unread count on view
    if (this.contactsMap[formattedJid]) {
      this.contactsMap[formattedJid].unreadCount = 0;
      this.saveContactsStore();
    }

    return this.messagesMap[formattedJid] || [];
  }

  /**
   * Search all WhatsApp Contacts
   */
  getContacts(query = '') {
    const q = (query || '').toLowerCase().trim();
    const list = Object.values(this.contactsMap);
    if (!q) return list;
    return list.filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q));
  }

  /**
   * Delete a conversation thread and all its stored messages
   */
  async deleteChat(jid) {
    if (!jid) return { success: false, error: 'JID required' };
    const formattedJid = (jid.startsWith('fb_') || jid.startsWith('ig_') || jid.includes('@'))
      ? jid
      : this.formatPhoneToJid(jid);
    if (!formattedJid) return { success: false, error: 'Invalid JID' };

    delete this.contactsMap[formattedJid];
    delete this.messagesMap[formattedJid];

    await Promise.all([
      this.saveContactsStore(),
      this.saveMessagesStore()
    ]);

    this.addLog('INFO', 'MSG', `Deleted chat conversation for ${formattedJid}`);
    return { success: true };
  }

  /**
   * Get full system health and status payload
   */
  getStatus() {
    return {
      status: this.status,
      connectedUser: this.connectedUser,
      connectionTime: this.connectionTime,
      qrCodeDataUrl: this.qrCodeDataUrl,
      qrGeneratedAt: this.qrGeneratedAt,
      qrExpiresAt: this.qrExpiresAt,
      lastError: this.lastError,
      reconnectAttempts: this.reconnectAttempts,
      config: this.config,
      uptimeSeconds: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }
}

const whatsappService = new WhatsAppService();
module.exports = whatsappService;
