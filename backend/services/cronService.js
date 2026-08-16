const { getConn } = require('../config/db');

/**
 * Automated Cron Service
 * Handles automatic subscription lifecycle transitions (ACTIVE -> DUE SOON -> EXPIRED)
 * and database maintenance.
 */
class CronService {
  constructor() {
    this.intervalId = null;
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
    } catch (error) {
      console.error('❌ [CronService] Error running subscription sync:', error.message);
    } finally {
      if (conn) await conn.end();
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
