const express = require('express');
const router = express.Router();
const facebookService = require('../services/facebookService');
const whatsappService = require('../services/whatsappService');

// 1. Get Facebook Page Connection Status
router.get('/status', (req, res) => {
  res.json(facebookService.getStatus());
});

// 2. Fetch User Pages via 1-Click Login User Access Token
router.post('/fetch-pages', async (req, res) => {
  try {
    const { userAccessToken } = req.body;
    if (!userAccessToken) {
      return res.status(400).json({ success: false, error: 'User Access Token is required.' });
    }
    const result = await facebookService.fetchUserPages(userAccessToken);
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 3. Connect Facebook Page (1-Click Selection or Direct Connection)
router.post('/connect', async (req, res) => {
  try {
    const { pageId, pageName, pageAccessToken, pageAvatar, appId, appSecret, instagramAccountId } = req.body;
    const result = await facebookService.connectPage({
      pageId,
      pageName,
      pageAccessToken,
      pageAvatar,
      appId,
      appSecret,
      instagramAccountId
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 4. Save App ID & App Secret Settings
router.post('/save-app-id', async (req, res) => {
  try {
    const { appId, appSecret } = req.body;
    if (appId !== undefined) facebookService.config.appId = appId;
    if (appSecret !== undefined) facebookService.config.appSecret = appSecret;
    await facebookService.saveConfig();
    res.json({ success: true, config: facebookService.getStatus() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Disconnect Facebook Page
router.post('/disconnect', async (req, res) => {
  try {
    const result = await facebookService.disconnect();
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5.1 Toggle Facebook Integration Status (Enable/Disable Master Switch)
router.post('/toggle-enabled', async (req, res) => {
  try {
    const { enabled } = req.body;
    const result = await facebookService.toggleEnabled(enabled);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Meta Webhook Verification (GET /webhook)
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === facebookService.config.verifyToken) {
      console.log('✅ Meta Facebook Webhook Verified Successfully!');
      return res.status(200).send(challenge);
    } else {
      return res.sendStatus(403);
    }
  }
  res.sendStatus(400);
});

// 5. Meta Webhook Receiver (POST /webhook)
router.post('/webhook', async (req, res) => {
  try {
    const body = req.body;
    if (body.object === 'page') {
      res.status(200).send('EVENT_RECEIVED');
      await facebookService.handleWebhook(body, whatsappService);
    } else {
      res.sendStatus(404);
    }
  } catch (err) {
    console.error('Error handling Facebook webhook:', err.message);
    if (!res.headersSent) res.sendStatus(500);
  }
});

// 6. Send Message to Facebook Messenger User
router.post('/send', async (req, res) => {
  const { recipientId, message } = req.body;
  if (!recipientId || !message) {
    return res.status(400).json({ success: false, error: 'recipientId and message are required.' });
  }
  const result = await facebookService.sendMessage(recipientId, message);
  if (result.success) {
    const jid = `fb_${recipientId}`;
    if (whatsappService) {
      if (!whatsappService.messagesMap[jid]) {
        whatsappService.messagesMap[jid] = [];
      }
      whatsappService.messagesMap[jid].push({
        id: result.messageId || 'mid_fb_out_' + Date.now(),
        jid,
        fromMe: true,
        text: message,
        senderName: 'You',
        platform: 'facebook',
        timestamp: new Date().toISOString(),
        status: 'DELIVERED'
      });
      if (whatsappService.contactsMap[jid]) {
        whatsappService.contactsMap[jid].lastMessage = message;
        whatsappService.contactsMap[jid].lastTimestamp = new Date().toISOString();
      }
      await Promise.all([
        whatsappService.saveContactsStore(),
        whatsappService.saveMessagesStore()
      ]);
    }
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

// 7. Inject Test Incoming Facebook Message
router.post('/test-message', async (req, res) => {
  try {
    const { senderId = 'test_cust_101', senderName = 'Raiyan Ahmed (Customer)', message = 'Hello MS Digital Store! I want to order YouTube Premium.' } = req.body;
    
    const fakeWebhookEvent = {
      object: 'page',
      entry: [
        {
          id: facebookService.config.pageId || '904553659418541',
          time: Date.now(),
          messaging: [
            {
              sender: { id: senderId },
              recipient: { id: facebookService.config.pageId || '904553659418541' },
              timestamp: Date.now(),
              message: {
                mid: 'mid_fb_test_' + Date.now(),
                text: message
              }
            }
          ]
        }
      ]
    };

    await facebookService.handleWebhook(fakeWebhookEvent, whatsappService);
    res.json({ success: true, message: 'Test Facebook message received and processed!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
