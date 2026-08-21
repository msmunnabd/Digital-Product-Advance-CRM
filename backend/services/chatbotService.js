const { getConn } = require('../config/db');

/**
 * AI Chatbot Service Powered by Google Gemini API
 * Provides 24/7 intelligent customer sales & support on WhatsApp
 * with live Product Catalog knowledge and direct website call-to-actions.
 */
class ChatbotService {
  constructor() {
    this.pausedContacts = new Map(); // phone/jid -> pauseExpiryTimestamp
    this.defaultModel = 'gemini-1.5-flash';
  }

  /**
   * Pause chatbot auto-reply for a specific phone/JID when human agent intervenes
   */
  pauseForCustomer(phoneOrJid, minutes = 60) {
    const key = phoneOrJid.replace(/[^\d]/g, '');
    const expiry = Date.now() + (minutes * 60 * 1000);
    this.pausedContacts.set(key, expiry);
    console.log(`🤖 [Chatbot] Auto-reply paused for ${key} for ${minutes} minutes.`);
  }

  /**
   * Check if chatbot is paused for a specific customer
   */
  isPausedForCustomer(phoneOrJid) {
    const key = phoneOrJid.replace(/[^\d]/g, '');
    const expiry = this.pausedContacts.get(key);
    if (!expiry) return false;
    if (Date.now() > expiry) {
      this.pausedContacts.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Fetch company settings & chatbot config
   */
  async getSettings() {
    let settings = {};
    try {
      const conn = await getConn();
      const [rows] = await conn.execute('SELECT * FROM company_settings LIMIT 1');
      await conn.end();
      if (rows.length > 0) settings = rows[0];
    } catch (e) {
      try {
        const fs = require('fs/promises');
        const path = require('path');
        const snap = JSON.parse(await fs.readFile(path.join(__dirname, '..', 'db_snapshot.json'), 'utf8'));
        settings = snap.company_settings || {};
      } catch (err) {}
    }
    return settings;
  }

  /**
   * Fetch active catalog products from database
   */
  async getActiveProducts() {
    let products = [];
    try {
      const conn = await getConn();
      const [rows] = await conn.execute('SELECT * FROM products WHERE is_active_for_bot = 1 OR is_active_for_bot IS NULL ORDER BY name ASC');
      await conn.end();
      products = rows;
    } catch (e) {
      try {
        const fs = require('fs/promises');
        const path = require('path');
        const snap = JSON.parse(await fs.readFile(path.join(__dirname, '..', 'db_snapshot.json'), 'utf8'));
        products = (snap.products || []).filter(p => p.is_active_for_bot !== 0);
      } catch (err) {}
    }
    return products;
  }

  /**
   * Generate System Prompt dynamically with live product catalog and business rules
   */
  buildSystemInstruction(settings, products) {
    const companyName = settings.company_name || 'MS Digital Store';
    const companyTagline = settings.company_tagline || 'Premium Digital Subscriptions & Software Licenses';
    const websiteUrl = settings.website_url || 'https://msdigitalstore.com';
    const companyPhone = settings.company_phone || '+88 01889560141';
    const dueNotice = settings.due_payment_notice || 'বিকাশ / নগদ (Personal): 01889560141';

    let productCatalogText = '';
    if (products.length > 0) {
      productCatalogText = products.map((p, idx) => {
        const link = p.product_link || `${websiteUrl}/products`;
        const highlights = p.highlights ? `• Highlights: ${p.highlights}` : '';
        const keywords = p.keywords ? `• Keywords/Aliases: ${p.keywords}` : '';
        return `${idx + 1}. [${p.name}] (${p.type || 'Subscription'})
${highlights}
${keywords}
• Direct Website Order Link: ${link}`;
      }).join('\n\n');
    } else {
      productCatalogText = `All popular digital subscriptions (Google AI Pro, Gemini Advanced, Netflix 4K, ChatGPT Plus, Canva Pro, Amazon Prime, Spotify, Adobe Cloud, Office/Windows Keys) are available on our website: ${websiteUrl}`;
    }

    return `You are the official AI Sales & Customer Support Representative of ${companyName} (${websiteUrl}).
Tagline: ${companyTagline}
Website URL: ${websiteUrl}
Support Hotline / WhatsApp: ${companyPhone}
bKash/Nagad Payment Instructions: ${dueNotice}

=== OFFICIAL PRODUCT CATALOG & DIRECT WEBSITE LINKS ===
${productCatalogText}
======================================================

=== CORE CONVERSATIONAL RULES & STRATEGY ===
1. Tone & Language:
   - Always be extremely polite, friendly, warm, trustworthy, and helpful.
   - Reply naturally in the same language the customer uses (Bangla / Bengali, English, or Banglish).
   - Use clean, structured formatting with bullet points and friendly emojis (✨, 💳, 🛒, 👉, ❤️).

2. Sales & Product Inquiries:
   - When a customer asks about a product (price, features, availability):
     a) Briefly mention 2-3 key highlights/benefits.
     b) Inform them that exciting dynamic flash discounts/offers are available on the website.
     c) Always provide the direct product website link asking them to place the order online.
     d) If they want to pay via bKash/Nagad manually, provide payment instructions.

3. Accuracy:
   - Do NOT invent false claims or unrealistic warranties.
   - If asked about a service not in catalog, warmly state that we specialize in popular subscriptions and offer to connect with a human agent.

4. Brevity & WhatsApp UX:
   - Keep messages concise, easy to read on mobile screens, and avoid huge walls of plain text.`;
  }

  /**
   * Main Generator: Process incoming text and generate smart AI reply
   */
  async generateReply(jid, customerPhone, incomingText, customerName = 'Customer') {
    const settings = await this.getSettings();

    // 1. Check if chatbot feature is enabled
    if (settings.chatbot_enabled === 0 || settings.chatbot_enabled === false) {
      return null;
    }

    // 2. Ignore group chats if configured
    if (settings.chatbot_ignore_groups && jid.endsWith('@g.us')) {
      return null;
    }

    // 3. Check if contact is currently paused (Human agent takeover)
    if (this.isPausedForCustomer(customerPhone)) {
      return null;
    }

    // 4. Check for Human Handover keywords
    const takeoverKeywords = (settings.chatbot_human_takeover_keywords || 'human, admin, agent, মানুষ, কথা বলতে চাই')
      .split(',')
      .map(k => k.trim().toLowerCase())
      .filter(Boolean);

    const lowerText = incomingText.toLowerCase();
    const isTakeoverTriggered = takeoverKeywords.some(kw => lowerText.includes(kw));

    if (isTakeoverTriggered) {
      this.pauseForCustomer(customerPhone, settings.chatbot_pause_minutes_on_human_reply || 60);
      return `ধন্যবাদ ${customerName}! আমাদের একজন প্রতিনিধি (Human Agent) শীঘ্রই আপনার সাথে যোগাযোগ করবেন। অনুগ্রহ করে একটু অপেক্ষা করুন। 🙏`;
    }

    // 5. Query Google Gemini AI
    return await this.callGeminiAPI(incomingText, customerPhone, customerName, settings);
  }

  /**
   * Execute request to Google Gemini with automatic model fallback
   */
  async callGeminiAPI(incomingText, customerPhone, customerName, settings) {
    const apiKey = settings.chatbot_gemini_api_key || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ [Chatbot] No Gemini API Key configured in Company Settings or process.env.GEMINI_API_KEY');
      return null;
    }

    const products = await this.getActiveProducts();
    const systemPrompt = settings.chatbot_system_prompt && settings.chatbot_system_prompt.trim().length > 20
      ? settings.chatbot_system_prompt
      : this.buildSystemInstruction(settings, products);

    const candidateModels = [
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-1.5-flash'
    ];

    for (const modelName of candidateModels) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

        const payload = {
          contents: [
            {
              role: 'user',
              parts: [{ text: incomingText }]
            }
          ],
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            maxOutputTokens: 600,
          }
        };

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const data = await response.json();
          const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (replyText && replyText.trim()) {
            console.log(`🤖 [Chatbot] Generated reply (${modelName}) for ${customerPhone}: ${replyText.substring(0, 80)}...`);
            return replyText.trim();
          }
        }
      } catch (e) {
        continue;
      }
    }

    return null;
  }

  /**
   * Test endpoint simulation with automatic model fallback
   */
  async testReply(testMessage, apiKeyOverride = null, modelOverride = null, promptOverride = null) {
    const settings = await this.getSettings();
    const apiKey = apiKeyOverride || settings.chatbot_gemini_api_key || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return { success: false, error: 'Gemini API Key is missing. Please enter your API key in Settings.' };
    }

    const products = await this.getActiveProducts();
    const systemPrompt = promptOverride || this.buildSystemInstruction(settings, products);
    const candidateModels = [
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-1.5-flash'
    ];

    let lastError = null;

    for (const modelName of candidateModels) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

        const payload = {
          contents: [
            {
              role: 'user',
              parts: [{ text: testMessage }]
            }
          ],
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            maxOutputTokens: 600,
          }
        };

        const startTime = Date.now();
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const responseTimeMs = Date.now() - startTime;

        if (response.ok) {
          const data = await response.json();
          const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          return {
            success: true,
            reply: replyText || 'Success',
            model: modelName,
            responseTimeMs
          };
        } else {
          const errData = await response.json().catch(() => ({}));
          lastError = errData.error?.message || `Gemini API returned status ${response.status}`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    return { success: false, error: lastError || 'Failed to connect to Gemini API. Please verify your API key.' };
  }
}

const chatbotService = new ChatbotService();
module.exports = chatbotService;
