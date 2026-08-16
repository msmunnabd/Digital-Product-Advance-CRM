require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { getConn } = require('../config/db');
const crypto = require('crypto');

async function runOptimizationMigration() {
  console.log('🚀 Starting Database Optimization & Indexing Migration...');
  let conn;
  try {
    conn = await getConn();

    // 1. Check and add share_token to orders
    const [ordCols] = await conn.execute('DESCRIBE orders');
    const ordColNames = ordCols.map(c => c.Field);
    if (!ordColNames.includes('share_token')) {
      console.log('Adding share_token column to orders table...');
      await conn.execute('ALTER TABLE orders ADD COLUMN share_token VARCHAR(64) NULL AFTER id');
      await conn.execute('CREATE UNIQUE INDEX idx_orders_share_token ON orders(share_token)');
    }

    // 2. Check and add share_token to subscriptions
    const [subCols] = await conn.execute('DESCRIBE subscriptions');
    const subColNames = subCols.map(c => c.Field);
    if (!subColNames.includes('share_token')) {
      console.log('Adding share_token column to subscriptions table...');
      await conn.execute('ALTER TABLE subscriptions ADD COLUMN share_token VARCHAR(64) NULL AFTER id');
      await conn.execute('CREATE UNIQUE INDEX idx_subs_share_token ON subscriptions(share_token)');
    }

    // 3. Populate empty share_tokens with secure crypto random strings
    const [emptyOrd] = await conn.execute('SELECT id FROM orders WHERE share_token IS NULL OR share_token = ""');
    for (const row of emptyOrd) {
      const token = 'inv_' + crypto.randomBytes(16).toString('hex');
      await conn.execute('UPDATE orders SET share_token = ? WHERE id = ?', [token, row.id]);
    }
    console.log(`Generated share_tokens for ${emptyOrd.length} orders.`);

    const [emptySub] = await conn.execute('SELECT id FROM subscriptions WHERE share_token IS NULL OR share_token = ""');
    for (const row of emptySub) {
      const token = 'inv_' + crypto.randomBytes(16).toString('hex');
      await conn.execute('UPDATE subscriptions SET share_token = ? WHERE id = ?', [token, row.id]);
    }
    console.log(`Generated share_tokens for ${emptySub.length} subscriptions.`);

    // 4. Helper function to safely create indexes
    async function safeCreateIndex(table, indexName, columns) {
      try {
        const [existing] = await conn.execute(
          `SELECT COUNT(1) as count FROM INFORMATION_SCHEMA.STATISTICS WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?`,
          [table, indexName]
        );
        if (existing[0].count === 0) {
          console.log(`Creating index ${indexName} on ${table}(${columns})...`);
          await conn.execute(`CREATE INDEX ${indexName} ON \`${table}\`(${columns})`);
        } else {
          console.log(`Index ${indexName} already exists on ${table}.`);
        }
      } catch (err) {
        console.warn(`Index warning on ${table} (${indexName}):`, err.message);
      }
    }

    // 5. Add strategic indexes
    await safeCreateIndex('orders', 'idx_orders_customer_date', 'customer_id, date');
    await safeCreateIndex('subscriptions', 'idx_subs_customer_renewal', 'customer_id, renewal_date, status');
    await safeCreateIndex('payments', 'idx_payments_customer_date', 'customer_id, date, status');
    await safeCreateIndex('customer_contacts', 'idx_contacts_customer_type', 'customer_id, contact_type');
    await safeCreateIndex('service_accounts', 'idx_sa_platform', 'platform');

    console.log('✅ Database Optimization & Indexing Migration Completed Successfully!');
  } catch (error) {
    console.error('❌ Migration Error:', error);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

runOptimizationMigration();
