const { getConn } = require('../config/db');
const whatsappService = require('./whatsappService');

/**
 * Automated Cron Service
 * Handles automatic subscription lifecycle transitions (ACTIVE -> DUE SOON -> EXPIRED),
 * database synchronization, and automated WhatsApp alert triggers.
 */
class CronService {
  constructor() {
    this.intervalId = null;
    this.sentAlertsToday = new Set(); // Cache keys for alerts sent today
  }

  async runDailySubscriptionSync() {
    console.log('⏰ [CronService] Running automated subscription lifecycle sync...');
    let conn;
    try {
      conn = await getConn();

      // 1. Expire subscriptions whose renewal_date is strictly in the past (< CURDATE())
      const [expiredResult] = await conn.execute(`
        UPDATE subscriptions 
        SET status = 'EXPIRED' 
        WHERE renewal_date IS NOT NULL 
          AND renewal_date < CURDATE() 
          AND status IN ('ACTIVE', 'DUE SOON')
      `);

      if (expiredResult.affectedRows > 0) {
        console.log(`📌 [CronService] Marked ${expiredResult.affectedRows} subscription(s) as EXPIRED.`);
      }

      // 2. Mark subscriptions expiring within next 5 days as DUE SOON
      const [dueSoonResult] = await conn.execute(`
        UPDATE subscriptions 
        SET status = 'DUE SOON' 
        WHERE renewal_date IS NOT NULL 
          AND renewal_date >= CURDATE() 
          AND renewal_date <= DATE_ADD(CURDATE(), INTERVAL 5 DAY) 
          AND status = 'ACTIVE'
      `);

      if (dueSoonResult.affectedRows > 0) {
        console.log(`📌 [CronService] Marked ${dueSoonResult.affectedRows} subscription(s) as DUE SOON.`);
      }

      // 3. Sync customer due balances dynamically
      const [syncResult] = await conn.execute(`
        UPDATE customers c
        SET due_amount = (
          COALESCE((SELECT SUM(due_amount) FROM orders WHERE customer_id = c.id), 0) +
          COALESCE((SELECT SUM(due_amount) FROM subscriptions WHERE customer_id = c.id AND status != 'CANCELLED'), 0)
        )
      `);

      console.log(`✅ [CronService] Synced customer due balances (${syncResult.affectedRows} updated).`);

      // 4. Run Automated WhatsApp Reminders if connected & enabled
      const [settingsRows] = await conn.execute('SELECT * FROM company_settings LIMIT 1');
      if (settingsRows.length > 0) {
        await this.runAutomatedWhatsAppAlerts(conn, settingsRows[0]);
      }
    } catch (error) {
      console.error('❌ [CronService] Error running subscription sync:', error.message);
    } finally {
      if (conn) await conn.end();
    }
  }

  async runAutomatedWhatsAppAlerts(conn, settings) {
    if (whatsappService.status !== 'CONNECTED') {
      return;
    }

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const baseUrl = (settings.website_url || 'https://msdigitalstore.com').replace(/\/+$/, '');
      const leadDays = Number(settings.wa_reminder_lead_days) || 3;

      // 1. Expiring Soon Alert (Configurable Lead Days: 1, 2, 3, 5, 7 days before)
      if (settings?.auto_wa_expiring_soon) {
        const [expiringSubs] = await conn.execute(`
          SELECT s.*, c.name AS customer_name, c.phones AS customer_phones
          FROM subscriptions s
          JOIN customers c ON s.customer_id = c.id
          WHERE s.renewal_date = DATE_ADD(CURDATE(), INTERVAL ? DAY)
            AND s.status IN ('ACTIVE', 'DUE SOON')
        `, [leadDays]);

        for (const sub of expiringSubs) {
          const alertKey = `expiring_${leadDays}d_${sub.id}_${todayStr}`;
          if (this.sentAlertsToday.has(alertKey)) continue;

          let phones = [];
          try {
            phones = typeof sub.customer_phones === 'string' ? JSON.parse(sub.customer_phones) : sub.customer_phones;
          } catch (e) {}

          const targetPhone = Array.isArray(phones) ? phones[0] : null;
          if (!targetPhone) continue;

          const tpl = settings.whatsapp_reminder_template || `⏰ *URGENT: SUBSCRIPTION EXPIRING SOON*\n*{company_name}*\n\nHello *{customer_name}*,\nYour digital subscription for *{product_name}* is expiring in {days_left} (Renewal: *{expire_date}*)!\n\n🔗 Invoice: {invoice_url}\n\nThank you,\n*{company_name}*`;

          const invoiceUrl = `${baseUrl}/invoice/${sub.id}`;
          const msg = tpl
            .replace(/{customer_name}/g, sub.customer_name || 'Customer')
            .replace(/{product_name}/g, sub.service || 'Subscription')
            .replace(/{expire_date}/g, sub.renewal_date ? new Date(sub.renewal_date).toISOString().split('T')[0] : 'N/A')
            .replace(/{days_left}/g, `${leadDays} days`)
            .replace(/{invoice_number}/g, `INV-${sub.id}`)
            .replace(/{invoice_url}/g, invoiceUrl)
            .replace(/{company_name}/g, settings.company_name || 'MS Digital Store');

          try {
            await whatsappService.sendMessage(targetPhone, msg, sub.customer_name, { trigger: `AUTO_CRON_EXPIRING_${leadDays}D`, subId: sub.id });
            this.sentAlertsToday.add(alertKey);
            console.log(`🚀 [CronService][WhatsApp] Auto-sent ${leadDays}-day renewal reminder to ${targetPhone} for sub #${sub.id}`);
          } catch (err) {
            console.error(`❌ [CronService][WhatsApp] Failed auto-send:`, err.message);
          }
        }
      }

      // 2. Expired Today Notice
      if (settings?.auto_wa_expired) {
        const [expiredTodaySubs] = await conn.execute(`
          SELECT s.*, c.name AS customer_name, c.phones AS customer_phones
          FROM subscriptions s
          JOIN customers c ON s.customer_id = c.id
          WHERE s.renewal_date = CURDATE()
            AND s.status = 'EXPIRED'
        `);

        for (const sub of expiredTodaySubs) {
          const alertKey = `expired_today_${sub.id}_${todayStr}`;
          if (this.sentAlertsToday.has(alertKey)) continue;

          let phones = [];
          try {
            phones = typeof sub.customer_phones === 'string' ? JSON.parse(sub.customer_phones) : sub.customer_phones;
          } catch (e) {}

          const targetPhone = Array.isArray(phones) ? phones[0] : null;
          if (!targetPhone) continue;

          const invoiceUrl = `${baseUrl}/invoice/${sub.id}`;
          const msg = `🛑 *SUBSCRIPTION EXPIRED TODAY*\n*${settings.company_name || 'MS Digital Store'}*\n\nHello *${sub.customer_name || 'Customer'}*,\nYour subscription for *${sub.service}* has expired today. To continue using the service without disruption, please renew your account.\n\n🔗 Invoice & Payment: ${invoiceUrl}\n\nThank you!`;

          try {
            await whatsappService.sendMessage(targetPhone, msg, sub.customer_name, { trigger: 'AUTO_CRON_EXPIRED_TODAY', subId: sub.id });
            this.sentAlertsToday.add(alertKey);
            console.log(`🚀 [CronService][WhatsApp] Auto-sent expired notice to ${targetPhone} for sub #${sub.id}`);
          } catch (err) {
            console.error(`❌ [CronService][WhatsApp] Failed auto-send:`, err.message);
          }
        }
      }

      // 3. Due Balance Reminder (For Customers with Outstanding Due)
      if (settings?.auto_wa_due_reminder) {
        const [dueCustomers] = await conn.execute(`
          SELECT c.*, 
                 (SELECT s.id FROM subscriptions s WHERE s.customer_id = c.id AND s.due_amount > 0 LIMIT 1) AS due_sub_id,
                 (SELECT o.id FROM orders o WHERE o.customer_id = c.id AND o.due_amount > 0 LIMIT 1) AS due_order_id
          FROM customers c
          WHERE c.due_amount > 0
        `);

        for (const cust of dueCustomers) {
          const alertKey = `due_reminder_${cust.id}_${todayStr}`;
          if (this.sentAlertsToday.has(alertKey)) continue;

          let phones = [];
          try {
            phones = typeof cust.phones === 'string' ? JSON.parse(cust.phones) : cust.phones;
          } catch (e) {}

          if (!phones || phones.length === 0) {
            try {
              const [contactRows] = await conn.execute('SELECT contact_value FROM customer_contacts WHERE customer_id = ? AND contact_type = "phone"', [cust.id]);
              phones = contactRows.map(r => r.contact_value);
            } catch (e) {}
          }

          const targetPhone = Array.isArray(phones) ? phones[0] : null;
          if (!targetPhone) continue;

          const defaultDueTpl = `⚠️ *OFFICIAL PAYMENT DUE NOTICE*\n*{company_name}*\n\nHello *{customer_name}*,\nThis is a friendly reminder that you have an outstanding due balance of *{due_amount}* on your account.\n\n*Payment Instructions:*\n{payment_notice}\n\n🔗 View Details: {invoice_url}\n\nThank you for choosing *{company_name}*!`;

          const tpl = settings.whatsapp_due_template || defaultDueTpl;
          const invId = cust.due_sub_id || cust.due_order_id || cust.id;
          const invoiceUrl = `${baseUrl}/invoice/${invId}`;
          const dueNotice = settings.due_payment_notice || 'বিকাশ / নগদ (Personal): 01889560141';

          const msg = tpl
            .replace(/{customer_name}/g, cust.name || 'Customer')
            .replace(/{due_amount}/g, `৳${cust.due_amount}`)
            .replace(/{payment_notice}/g, dueNotice)
            .replace(/{due_notice}/g, dueNotice)
            .replace(/{invoice_number}/g, `INV-${invId}`)
            .replace(/{invoice_url}/g, invoiceUrl)
            .replace(/{company_name}/g, settings.company_name || 'MS Digital Store');

          try {
            await whatsappService.sendMessage(targetPhone, msg, cust.name, { trigger: 'AUTO_CRON_DUE_REMINDER', customerId: cust.id });
            this.sentAlertsToday.add(alertKey);
            console.log(`🚀 [CronService][WhatsApp] Auto-sent due reminder to ${targetPhone} for customer ${cust.name} (Due: ৳${cust.due_amount})`);
          } catch (err) {
            console.error(`❌ [CronService][WhatsApp] Failed auto-send due reminder:`, err.message);
          }
        }
      }
    } catch (err) {
      console.error('❌ [CronService][WhatsApp] Error in auto WhatsApp alerts:', err.message);
    }
  }

  start() {
    // Run once on startup
    this.runDailySubscriptionSync();

    // Schedule to run every 4 hours (14,400,000 ms)
    const FOUR_HOURS = 4 * 60 * 60 * 1000;
    this.intervalId = setInterval(() => {
      this.runDailySubscriptionSync();
    }, FOUR_HOURS);

    console.log('⚡ [CronService] Automated Background Scheduler Started (Interval: 4h).');
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

const cronService = new CronService();
module.exports = cronService;
