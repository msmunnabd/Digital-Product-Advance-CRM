const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const pdfService = require('../services/pdfService');
const { getConn } = require('../config/db');

// 1. Get Connection Status & QR Code
router.get('/status', (req, res) => {
  res.json(whatsappService.getStatus());
});

// 1.1 Real-Time Server-Sent Events (SSE) Live Stream
router.get('/live-stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  whatsappService.addEventClient(res);
  res.write(`data: ${JSON.stringify({ type: 'HANDSHAKE', status: whatsappService.getStatus() })}\n\n`);
});

// 1.2 Fetch Avatar / Profile Picture URL for contact
router.get('/avatar', async (req, res) => {
  const jid = req.query.jid;
  if (!jid) return res.status(400).json({ error: 'JID required' });
  const avatar = await whatsappService.fetchProfilePicture(jid);
  res.json({ success: true, avatar });
});

// 2. Start Connection / Generate QR Code
router.post('/connect', async (req, res) => {
  try {
    const forceNew = req.body.forceNew || false;
    await whatsappService.initializeSocket(forceNew);
    res.json({
      success: true,
      message: 'WhatsApp connection initiated.',
      ...whatsappService.getStatus()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Disconnect or Logout Session
router.post('/disconnect', async (req, res) => {
  try {
    const fullLogout = req.body.fullLogout !== false;
    const result = await whatsappService.disconnect(fullLogout);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Send Single Direct Message
router.post('/send', async (req, res) => {
  const { phone, message, recipientName } = req.body;
  if (!phone || !message) {
    return res.status(400).json({ success: false, error: 'Phone number and message text are required.' });
  }

  const result = await whatsappService.sendMessage(phone, message, { recipientName });
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

// 5. Send Official A4 PDF Document Invoice
router.post('/send-pdf', async (req, res) => {
  try {
    const { phone, invoice, caption, companySettings } = req.body;
    if (!phone || !invoice) {
      return res.status(400).json({ success: false, error: 'Phone number and invoice data are required.' });
    }

    let settings = companySettings;
    if (!settings) {
      try {
        const conn = await getConn();
        const [rows] = await conn.execute('SELECT * FROM company_settings LIMIT 1');
        await conn.end();
        if (rows.length > 0) settings = rows[0];
      } catch (e) {}
    }

    const result = await whatsappService.sendInvoicePdf(phone, invoice, {
      companySettings: settings || {},
      caption
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. Direct Stream / Download of A4 Invoice PDF
router.post('/generate-pdf', async (req, res) => {
  try {
    const { invoice, companySettings } = req.body;
    if (!invoice) {
      return res.status(400).json({ error: 'Invoice data required' });
    }

    const pdfBuffer = await pdfService.generateInvoicePdf(invoice, companySettings || {});
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="Invoice-${invoice.invoiceNumber || invoice.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Get All WhatsApp Chats / Conversation Threads
router.get('/chats', (req, res) => {
  const query = req.query.q || '';
  const chats = whatsappService.getChats(query);
  res.json({ success: true, chats });
});

// 8. Get Messages History for a Specific Chat JID/Phone
router.get('/messages', (req, res) => {
  const jid = req.query.jid || req.query.phone;
  if (!jid) {
    return res.status(400).json({ success: false, error: 'JID or phone is required.' });
  }
  const messages = whatsappService.getMessages(jid);
  res.json({ success: true, messages });
});

// 9. Send Live Chat Message in Inbox
router.post('/send-chat', async (req, res) => {
  const { jid, phone, message } = req.body;
  const target = phone || (jid ? jid.split('@')[0] : null);
  if (!target || !message) {
    return res.status(400).json({ success: false, error: 'Target phone/jid and message are required.' });
  }

  const result = await whatsappService.sendMessage(target, message);
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

// 10. Search WhatsApp Contacts
router.get('/contacts', (req, res) => {
  const query = req.query.q || '';
  const contacts = whatsappService.getContacts(query);
  res.json({ success: true, contacts });
});

// 11. Send Safe Bulk Broadcast with Anti-Ban Queue
router.post('/send-bulk', async (req, res) => {
  const { recipients, templateBody, delaySeconds, batchSize, pauseSeconds } = req.body;
  if (!Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({ success: false, error: 'Recipients list is empty.' });
  }
  if (!templateBody) {
    return res.status(400).json({ success: false, error: 'Message template body is required.' });
  }

  const result = await whatsappService.sendBulkMessages(recipients, templateBody, {
    delaySeconds,
    batchSize,
    pauseSeconds
  });
  res.json(result);
});

// 12. Test Ping Diagnostic Send
router.post('/test-ping', async (req, res) => {
  const { phone, message } = req.body;
  const testPhone = phone || whatsappService.connectedUser?.phone;
  if (!testPhone) {
    return res.status(400).json({ success: false, error: 'No phone number provided and no WhatsApp user connected.' });
  }

  const testMsg = message || `🧪 *MS Digital Store CRM — Diagnostic Test*\n\nWhatsApp Connection is Active and Healthy!\n• Time: ${new Date().toLocaleString()}\n• Platform: Baileys Web Multi-Device\n• Status: 100% Operational`;
  const result = await whatsappService.sendMessage(testPhone, testMsg, { recipientName: 'Admin / Tester' });
  res.json(result);
});

// 13. Simulate Error for Diagnostic Testing
router.post('/simulate-error', (req, res) => {
  const { errorType } = req.body;
  const simulated = whatsappService.simulateError(errorType);
  res.json({ success: true, simulatedError: simulated, status: whatsappService.status });
});

// 14. Get / Save Message Templates
router.get('/templates', (req, res) => {
  res.json(whatsappService.config?.templates || []);
});

router.post('/templates', async (req, res) => {
  const { templates } = req.body;
  if (!Array.isArray(templates)) {
    return res.status(400).json({ success: false, error: 'Templates must be an array.' });
  }
  whatsappService.config.templates = templates;
  await whatsappService.saveConfig();
  res.json({ success: true, templates: whatsappService.config.templates });
});

// 15. Get Live Debug Logs
router.get('/logs', (req, res) => {
  res.json(whatsappService.logs || []);
});

// 16. Get / Update Automated Trigger Rules & Settings
router.get('/auto-rules', (req, res) => {
  res.json({
    autoRules: whatsappService.config?.autoRules || {},
    settings: whatsappService.config?.settings || {}
  });
});

router.post('/auto-rules', async (req, res) => {
  const { autoRules, settings } = req.body;
  if (autoRules) whatsappService.config.autoRules = autoRules;
  if (settings) whatsappService.config.settings = settings;
  await whatsappService.saveConfig();
  res.json({ success: true, config: whatsappService.config });
});

// 17. Delete a Conversation Thread
router.delete('/chats/:jid', async (req, res) => {
  try {
    const jid = req.params.jid;
    const result = await whatsappService.deleteChat(jid);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 18. Get Quick Replies & Slash Shortcuts
router.get('/quick-replies', (req, res) => {
  res.json({
    success: true,
    quickReplies: whatsappService.config?.quickReplies || []
  });
});

// 19. Save Quick Replies & Slash Shortcuts
router.post('/quick-replies', async (req, res) => {
  try {
    const { quickReplies } = req.body;
    if (!Array.isArray(quickReplies)) {
      return res.status(400).json({ success: false, error: 'quickReplies must be an array' });
    }
    whatsappService.config.quickReplies = quickReplies;
    await whatsappService.saveConfig();
    res.json({ success: true, quickReplies: whatsappService.config.quickReplies });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
