const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const chatbotService = require('./chatbotService');

class FacebookService {
  constructor() {
    this.configFile = path.join(__dirname, '..', 'facebook_config.json');
    this.config = {
      enabled: true,
      appId: process.env.FB_APP_ID || '',
      appSecret: process.env.FB_APP_SECRET || '',
      pageId: '',
      pageName: 'MS Digital Store',
      pageAccessToken: process.env.FB_PAGE_ACCESS_TOKEN || '',
      pageAvatar: 'https://msdigitalstore.com/wp-content/uploads/2026/08/Logo-1024.png',
      verifyToken: 'ms_digital_fb_verify_token_2026',
      isConnected: false,
      chatbotEnabled: true,
      connectedAt: null,
      autoSyncInstagram: true
    };
    this.logs = [];
    this.loadConfig();
  }

  loadConfig() {
    try {
      if (fsSync.existsSync(this.configFile)) {
        const raw = fsSync.readFileSync(this.configFile, 'utf8');
        const parsed = JSON.parse(raw);
        this.config = { ...this.config, ...parsed };
      }
    } catch (e) {
      console.error('Error loading facebook_config.json:', e.message);
    }
  }

  addLog(level, tag, message, details = null) {
    const entry = {
      id: 'fb_log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
      level,
      tag,
      message,
      details
    };
    this.logs.unshift(entry);
    if (this.logs.length > 300) this.logs.pop();
  }

  async toggleEnabled(enabled) {
    this.config.enabled = Boolean(enabled);
    await this.saveConfig();
    this.addLog('INFO', 'CONFIG', `Facebook integration ${this.config.enabled ? 'Enabled' : 'Disabled'} by admin.`);
    return { success: true, enabled: this.config.enabled, config: this.getStatus() };
  }

  async saveConfig() {
    try {
      await fs.writeFile(this.configFile, JSON.stringify(this.config, null, 2), 'utf8');
    } catch (e) {
      console.error('Error saving facebook_config.json:', e.message);
    }
  }

  /**
   * Fetch all Facebook Pages the user manages using their User Access Token (from 1-Click Login)
   */
  async fetchUserPages(userAccessToken) {
    if (!userAccessToken) {
      throw new Error('User Access Token is required to fetch managed pages.');
    }

    try {
      const url = `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,access_token,category,picture.type(large){url},instagram_business_account&access_token=${userAccessToken}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || 'Failed to fetch Facebook Pages.');
      }

      const pages = (data.data || []).map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        accessToken: p.access_token,
        avatar: p.picture?.data?.url || 'https://msdigitalstore.com/wp-content/uploads/2026/08/Logo-1024.png',
        instagramBusinessAccount: p.instagram_business_account ? p.instagram_business_account.id : null
      }));

      this.addLog('INFO', 'AUTH', `Fetched ${pages.length} Facebook Pages from user 1-click login.`);
      return { success: true, pages };
    } catch (err) {
      this.addLog('ERROR', 'AUTH', `Error fetching Facebook pages: ${err.message}`);
      throw err;
    }
  }

  /**
   * Subscribe page to Webhook messages
   */
  async subscribePageToWebhook(pageId, pageAccessToken) {
    try {
      const subUrl = `https://graph.facebook.com/v19.0/${pageId}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,message_reads,message_deliveries&access_token=${pageAccessToken}`;
      const subRes = await fetch(subUrl, { method: 'POST' });
      const subData = await subRes.json();
      this.addLog('INFO', 'WEBHOOK', `Page webhook subscription result for ${pageId}: ${JSON.stringify(subData)}`);
      return subData;
    } catch (e) {
      console.error('Error subscribing page to webhook:', e.message);
    }
  }

  /**
   * Connect or update Facebook Page (from 1-Click or Manual)
   */
  async connectPage({ pageId, pageName, pageAccessToken, pageAvatar, appId, appSecret, instagramAccountId }) {
    if (!pageId || !pageAccessToken) {
      throw new Error('pageId and pageAccessToken are required to connect Facebook Page.');
    }

    this.config.pageId = pageId;
    this.config.pageName = pageName || 'MS Digital Store';
    this.config.pageAccessToken = pageAccessToken;
    if (pageAvatar) this.config.pageAvatar = pageAvatar;
    if (appId) this.config.appId = appId;
    if (appSecret) this.config.appSecret = appSecret;
    if (instagramAccountId) this.config.instagramAccountId = instagramAccountId;
    this.config.isConnected = true;
    this.config.connectedAt = new Date().toISOString();

    // Auto-subscribe page to webhook
    await this.subscribePageToWebhook(pageId, pageAccessToken);

    await this.saveConfig();
    this.addLog('SUCCESS', 'AUTH', `Facebook Page connected: ${this.config.pageName} (ID: ${pageId})`);
    return { success: true, config: this.config };
  }

  /**
   * Disconnect Facebook Page
   */
  async disconnect() {
    this.config.isConnected = false;
    this.config.pageAccessToken = '';
    this.config.pageId = '';
    this.config.connectedAt = null;
    await this.saveConfig();
    this.addLog('INFO', 'AUTH', 'Facebook Page disconnected by admin.');
    return { success: true };
  }

  /**
   * Send a message through Facebook Graph API
   */
  async sendMessage(recipientId, text) {
    if (!this.config.isConnected || !this.config.pageAccessToken) {
      return { success: false, error: 'Facebook Page is not connected or token is missing.' };
    }

    try {
      const url = `https://graph.facebook.com/v19.0/me/messages?access_token=${this.config.pageAccessToken}`;
      const payload = {
        recipient: { id: recipientId },
        message: { text }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.error) {
        this.addLog('ERROR', 'MSG', `Failed to send FB message to ${recipientId}: ${data.error.message}`, data.error);
        return { success: false, error: data.error.message };
      }

      this.addLog('SUCCESS', 'MSG', `Message delivered to FB user ${recipientId}`);
      return { success: true, messageId: data.message_id };
    } catch (e) {
      this.addLog('ERROR', 'MSG', `Network error sending FB message to ${recipientId}: ${e.message}`);
      return { success: false, error: e.message };
    }
  }

  /**
   * Process incoming Webhook event from Meta (Facebook Messenger & Instagram DM)
   */
  async handleWebhook(body, whatsappService) {
    if (this.config.enabled === false) {
      this.addLog('INFO', 'WEBHOOK', 'Webhook ignored: Facebook integration is disabled by admin.');
      return;
    }
    if (body.object !== 'page') return;

    for (const entry of body.entry || []) {
      const pageId = entry.id;
      for (const event of entry.messaging || []) {
        const senderId = event.sender?.id;
        const recipientId = event.recipient?.id;

        // Skip if message was sent by our own page
        if (senderId === pageId || senderId === this.config.pageId) {
          continue;
        }

        const messageText = event.message?.text;
        if (!messageText) continue;

        let senderName = `Facebook User (${senderId.slice(-4)})`;
        let senderAvatar = 'https://msdigitalstore.com/wp-content/uploads/2026/08/Logo-1024.png';

        // Try to fetch real name and avatar from Graph API
        try {
          const profileRes = await fetch(`https://graph.facebook.com/v19.0/${senderId}?fields=first_name,last_name,name,profile_pic&access_token=${this.config.pageAccessToken}`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            if (profileData.name) {
              senderName = profileData.name;
            } else if (profileData.first_name) {
              senderName = `${profileData.first_name} ${profileData.last_name || ''}`.trim();
            }
            if (profileData.profile_pic) {
              senderAvatar = profileData.profile_pic;
            }
          }
        } catch (e) {}

        const jid = `fb_${senderId}`;
        const timestamp = new Date(event.timestamp || Date.now()).toISOString();

        // 1. Record in WhatsApp / Omnichannel store
        if (whatsappService) {
          whatsappService.contactsMap[jid] = {
            jid,
            phone: senderId,
            name: senderName,
            avatar: senderAvatar,
            platform: 'facebook',
            lastMessage: messageText,
            lastTimestamp: timestamp,
            unreadCount: (whatsappService.contactsMap[jid]?.unreadCount || 0) + 1
          };

          if (!whatsappService.messagesMap[jid]) {
            whatsappService.messagesMap[jid] = [];
          }

          whatsappService.messagesMap[jid].push({
            id: event.message?.mid || 'mid_fb_' + Date.now(),
            jid,
            fromMe: false,
            text: messageText,
            senderName,
            platform: 'facebook',
            timestamp,
            status: 'RECEIVED'
          });

          await Promise.all([
            whatsappService.saveContactsStore(),
            whatsappService.saveMessagesStore()
          ]);
        }

        this.addLog('INFO', 'WEBHOOK', `Received FB message from ${senderId}: "${messageText.substring(0, 60)}"`);

        // 2. Trigger AI Chatbot response if enabled
        if (this.config.chatbotEnabled) {
          try {
            const aiReply = await chatbotService.generateReply(messageText, {
              senderJid: jid,
              platform: 'facebook'
            });

            if (aiReply) {
              const sendResult = await this.sendMessage(senderId, aiReply);
              if (sendResult.success && whatsappService) {
                whatsappService.messagesMap[jid].push({
                  id: 'mid_fb_bot_' + Date.now(),
                  jid,
                  fromMe: true,
                  text: aiReply,
                  senderName: this.config.pageName,
                  platform: 'facebook',
                  timestamp: new Date().toISOString(),
                  status: 'SENT'
                });
                await whatsappService.saveMessagesStore();
              }
            }
          } catch (botErr) {
            console.error('Error generating AI reply for FB:', botErr.message);
          }
        }
      }
    }
  }

  getStatus() {
    return {
      ...this.config,
      webhookVerifyToken: this.config.verifyToken,
      webhookUrl: '/api/facebook/webhook',
      logs: this.logs.slice(0, 50)
    };
  }
}

const facebookService = new FacebookService();
module.exports = facebookService;
