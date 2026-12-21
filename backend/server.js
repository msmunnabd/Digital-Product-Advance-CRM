const path = require('path');
try {
  const dotenv = require('dotenv');
  dotenv.config({ path: path.resolve(__dirname, '.env') });
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
} catch (err) {
  console.log('dotenv not found or not needed, relying on system environment variables.');
}
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const fs = require('fs/promises');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authenticateToken = require('./middlewares/auth');
const publicRoutes = [
  '/api/login',
  '/api/forgot-password',
  '/api/reset-password',
  '/api/system/restart',
  '/api/verify-token',
  '/api/upload',
  '/api/invoice-data',
  '/api/invoices/share',
  '/api/facebook/webhook'
];

app.use('/api', (req, res, next) => {
  // Allow GET /company-settings as public for favicon and login branding
  if (req.method === 'GET' && req.path === '/company-settings') {
    return next();
  }
  // Check if route starts with any public route
  const isPublic = publicRoutes.some(route => req.path.startsWith(route.replace('/api', '')));
  if (isPublic) {
    return next();
  }
  return authenticateToken(req, res, next);
});


const uploadDir = path.join(__dirname, 'uploads');
fs.mkdir(uploadDir, { recursive: true }).catch(console.error);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const cronService = require('./services/cronService');

const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'];
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: function (req, file, cb) {
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WebP, SVG, GIF) are allowed'));
    }
  }
});

app.post('/api/upload', (req, res) => {
  upload.single('avatar')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });
});

const whatsappRoutes = require('./routes/whatsappRoutes');
const whatsappService = require('./services/whatsappService');
app.use('/api/whatsapp', whatsappRoutes);

const facebookRoutes = require('./routes/facebookRoutes');
const facebookService = require('./services/facebookService');
app.use('/api/facebook', facebookRoutes);

const { pool, getConn, dbConfig } = require('./config/db');

const snapshotPath = path.join(__dirname, 'db_snapshot.json');

async function getSnapshot() {
  try {
    const raw = await fs.readFile(snapshotPath, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return {
      customers: [],
      products: [],
      subscriptions: [],
      service_accounts: [],
      orders: [],
      payments: [],
      company_settings: {}
    };
  }
}

async function updateSnapshot(key, data) {
  try {
    const snap = await getSnapshot();
    snap[key] = data;
    await fs.writeFile(snapshotPath, JSON.stringify(snap, null, 2), 'utf8');
  } catch (e) {
    // silent catch
  }
}

const settingsPath = path.join(__dirname, 'settings.json');

// ===============================================
// SETTINGS
// ===============================================
// GET company settings
app.get('/api/company-settings', async (req, res) => {
  try {
    const conn = await getConn();
    const [rows] = await conn.execute('SELECT * FROM company_settings LIMIT 1');
    await conn.end();
    if (rows.length > 0) {
      await updateSnapshot('company_settings', rows[0]);
      res.json(rows[0]);
    } else {
      const snap = await getSnapshot();
      res.json(snap.company_settings || {});
    }
  } catch (error) {
    console.error('MySQL GET company-settings fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.company_settings || {});
  }
});

// PUT update company settings
app.put('/api/company-settings', async (req, res) => {
  try {
    const conn = await getConn();
    const [cols] = await conn.execute('DESCRIBE company_settings');
    const validCols = new Set(cols.map(c => c.Field));
    
    // Auto-migrate WhatsApp template, toggle columns, and Gemini chatbot settings if missing
    const requiredSettingsCols = [
      { name: 'whatsapp_invoice_template', type: 'TEXT' },
      { name: 'whatsapp_reminder_template', type: 'TEXT' },
      { name: 'whatsapp_due_template', type: 'TEXT' },
      { name: 'auto_wa_expiring_soon', type: 'TINYINT(1) DEFAULT 1' },
      { name: 'auto_wa_expired', type: 'TINYINT(1) DEFAULT 1' },
      { name: 'auto_wa_due_reminder', type: 'TINYINT(1) DEFAULT 0' },
      { name: 'wa_reminder_lead_days', type: 'INT DEFAULT 3' },
      { name: 'chatbot_enabled', type: 'TINYINT(1) DEFAULT 1' },
      { name: 'chatbot_gemini_api_key', type: 'TEXT' },
      { name: 'chatbot_model', type: 'VARCHAR(64) DEFAULT "gemini-2.0-flash"' },
      { name: 'chatbot_system_prompt', type: 'TEXT' },
      { name: 'chatbot_human_takeover_keywords', type: 'TEXT' },
      { name: 'chatbot_ignore_groups', type: 'TINYINT(1) DEFAULT 1' },
      { name: 'chatbot_pause_minutes_on_human_reply', type: 'INT DEFAULT 60' }
    ];

    for (const col of requiredSettingsCols) {
      if (!validCols.has(col.name)) {
        try {
          await conn.execute(`ALTER TABLE company_settings ADD COLUMN \`${col.name}\` ${col.type}`);
          validCols.add(col.name);
        } catch (e) {}
      }
    }

    // Filter req.body to only valid columns (except id)
    const updateEntries = Object.entries(req.body).filter(([key]) => validCols.has(key) && key !== 'id');
    
    if (updateEntries.length === 0) {
      await conn.end();
      return res.json({ message: 'No fields to update' });
    }

    const [rows] = await conn.execute('SELECT id FROM company_settings LIMIT 1');
    if (rows.length > 0) {
      const setClause = updateEntries.map(([k]) => `\`${k}\` = ?`).join(', ');
      const values = [...updateEntries.map(([_, v]) => (v === undefined ? null : v)), rows[0].id];
      await conn.execute(`UPDATE company_settings SET ${setClause} WHERE id = ?`, values);
    } else {
      const colNames = updateEntries.map(([k]) => `\`${k}\``).join(', ');
      const placeholders = updateEntries.map(() => '?').join(', ');
      const values = updateEntries.map(([_, v]) => (v === undefined ? null : v));
      await conn.execute(`INSERT INTO company_settings (${colNames}) VALUES (${placeholders})`, values);
    }
    await conn.end();
    await updateSnapshot('company_settings', req.body);
    res.json({ message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Error updating company settings, updating snapshot:', error.message);
    await updateSnapshot('company_settings', req.body);
    res.json({ message: 'Settings saved locally', warning: 'Remote MySQL sync pending' });
  }
});

// ===============================================
// AUTHENTICATION & RBAC (Role-Based Access Control)
// ===============================================

async function initAuthTables() {
  try {
    const conn = await getConn();
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(191) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('SuperAdmin', 'Admin', 'Manager', 'Staff') DEFAULT 'SuperAdmin',
        permissions JSON NULL,
        status ENUM('Active', 'Inactive', 'Suspended') DEFAULT 'Active',
        reset_code VARCHAR(10) NULL,
        reset_code_expires DATETIME NULL,
        last_login DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try {
      await conn.execute('ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255) NULL');
    } catch (e) {}

    // Seed the first admin only when the users table is empty.
    // Credentials come from ADMIN_EMAIL / ADMIN_PASSWORD; existing passwords are never reset on boot.
    const [[{ userCount }]] = await conn.execute('SELECT COUNT(*) AS userCount FROM users');
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || '';
    if (userCount === 0 && adminEmail && adminPassword) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await conn.execute(`
        INSERT INTO users (name, email, password, role, status)
        VALUES (?, ?, ?, 'SuperAdmin', 'Active')
      `, [process.env.ADMIN_NAME || 'Admin', adminEmail, hashedPassword]);
      console.log('✅ Initial SuperAdmin created from ADMIN_EMAIL.');
    } else if (userCount === 0) {
      console.warn('⚠️ No users exist. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin.');
    }
    await conn.end();
  } catch (err) {
    console.error('⚠️ Auth table initialization warning:', err.message);
  }
}

// 1. Login with Email and Password
app.post('/api/login', async (req, res) => {
  const { email, username, password } = req.body;
  const userIdentifier = (email || username || '').trim().toLowerCase();

  if (!userIdentifier || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const conn = await getConn();
    const [rows] = await conn.execute(
      'SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(name) = ? LIMIT 1',
      [userIdentifier, userIdentifier]
    );

    if (rows.length === 0) {
      await conn.end();
      return res.status(401).json({ error: 'Unauthorized email: No registered account found.' });
    }

    const user = rows[0];

    if (user.status !== 'Active') {
      await conn.end();
      return res.status(403).json({ error: 'Account is deactivated or suspended. Contact administrator.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      await conn.end();
      return res.status(401).json({ error: 'Invalid password. Please check and try again.' });
    }

    // Update last_login timestamp
    await conn.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
    await conn.end();

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      username: `${user.name} (${user.role})`,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server authentication error: ' + err.message });
  }
});

// Helper function: Send Password Reset OTP Email from admin@msdigitalstore.com
async function sendPasswordResetEmail(toEmail, otpCode, userName = 'Admin') {
  const conn = await getConn();
  const [settingsRows] = await conn.execute('SELECT company_name, smtp_host, smtp_port, smtp_user, smtp_pass FROM company_settings LIMIT 1');
  await conn.end();

  const smtp_host = settingsRows[0]?.smtp_host || 'mail.msdigitalstore.com';
  const smtp_port = Number(settingsRows[0]?.smtp_port) || 465;
  const smtp_user = settingsRows[0]?.smtp_user || 'admin@msdigitalstore.com';
  const smtp_pass = settingsRows[0]?.smtp_pass || 'Mu@220225223';
  const companyName = settingsRows[0]?.company_name || 'MS Digital Store';

  const transporter = nodemailer.createTransport({
    host: smtp_host,
    port: smtp_port,
    secure: smtp_port === 465,
    auth: {
      user: smtp_user,
      pass: smtp_pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Password Reset OTP</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #0f172a; padding: 30px 15px;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
              <tr>
                <td style="padding: 30px 30px 20px 30px; text-align: center; background: linear-gradient(135deg, #1e1b4b 0%, #1e293b 100%); border-bottom: 1px solid #334155;">
                  <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">${companyName}</h1>
                  <p style="margin: 6px 0 0 0; font-size: 13px; color: #94a3b8; font-weight: 500;">Security & Authentication Service</p>
                </td>
              </tr>
              <tr>
                <td style="padding: 30px 30px 20px 30px;">
                  <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #f8fafc;">Password Reset Verification</h2>
                  <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                    Hello <strong style="color: #ffffff;">${userName}</strong>,<br>
                    We received a request to reset your password. Please use the following 6-digit verification code to complete your password reset:
                  </p>

                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 24px 0;">
                    <tr>
                      <td align="center">
                        <div style="display: inline-block; background-color: #0f172a; border: 2px solid #3b82f6; border-radius: 12px; padding: 16px 36px; text-align: center;">
                          <span style="font-family: 'Courier New', Courier, monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #60a5fa;">${otpCode}</span>
                        </div>
                      </td>
                    </tr>
                  </table>

                  <p style="margin: 0 0 16px 0; font-size: 13px; color: #fbbf24; background-color: rgba(251, 191, 36, 0.1); border-left: 3px solid #fbbf24; padding: 10px 14px; border-radius: 4px;">
                    ⏳ <strong>Important:</strong> This verification code is valid for <strong>15 minutes</strong> only.
                  </p>

                  <p style="margin: 0 0 10px 0; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                    If you did not request a password reset, please ignore this email. Your current password will remain unchanged.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 30px; background-color: #0f172a; border-top: 1px solid #334155; text-align: center;">
                  <p style="margin: 0; font-size: 11px; color: #64748b;">
                    Sent securely from <strong>${smtp_user}</strong> to <strong>${toEmail}</strong><br>
                    © ${new Date().getFullYear()} ${companyName}. All rights reserved.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  return await transporter.sendMail({
    from: `"${companyName} Security" <${smtp_user}>`,
    replyTo: smtp_user,
    to: toEmail,
    subject: `🔐 [${companyName}] Password Reset OTP: ${otpCode}`,
    text: `Your password reset verification code is: ${otpCode}. Valid for 15 minutes. Sent to ${toEmail}.`,
    html: htmlContent,
    headers: {
      'X-Mailer': 'MS-Digital-Security-Mailer',
      'X-Priority': '1 (Highest)',
      'Importance': 'high'
    }
  });
}

// 2. Forgot Password (Generate & Send 6-digit OTP Code via Email)
app.post('/api/forgot-password', async (req, res) => {
  const { email } = req.body;
  const userEmail = (email || '').trim().toLowerCase();

  if (!userEmail) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  try {
    const conn = await getConn();
    const [rows] = await conn.execute('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [userEmail]);

    if (rows.length === 0) {
      await conn.end();
      return res.status(404).json({ error: 'No registered admin account found with this email address.' });
    }

    const user = rows[0];
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await conn.execute(
      'UPDATE users SET reset_code = ?, reset_code_expires = ? WHERE id = ?',
      [resetCode, expires, user.id]
    );
    await conn.end();

    console.log(`📧 [EMAIL OTP SENT] Sending reset code ${resetCode} to ${userEmail} from admin@msdigitalstore.com`);

    // Send email via SMTP (admin@msdigitalstore.com)
    await sendPasswordResetEmail(user.email, resetCode, user.name);

    res.json({
      success: true,
      message: `Verification OTP has been sent to your email (${user.email}). Please check your inbox (or spam).`
    });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    res.status(500).json({ error: 'Failed to send reset email: ' + err.message });
  }
});

// 3. Reset Password (Verify OTP & Set New Bcrypt Hashed Password)
app.post('/api/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body;
  const userEmail = (email || '').trim().toLowerCase();
  const resetCode = (code || '').trim();

  if (!userEmail || !resetCode || !newPassword) {
    return res.status(400).json({ error: 'Email, verification code, and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const conn = await getConn();
    const [rows] = await conn.execute(
      'SELECT * FROM users WHERE LOWER(email) = ? AND reset_code = ? AND reset_code_expires > NOW() LIMIT 1',
      [userEmail, resetCode]
    );

    if (rows.length === 0) {
      await conn.end();
      return res.status(400).json({ error: 'Invalid or expired reset code. Please request a new code.' });
    }

    const user = rows[0];
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await conn.execute(
      'UPDATE users SET password = ?, reset_code = NULL, reset_code_expires = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );
    await conn.end();

    res.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.'
    });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

// 4. Verify Active Session Token
app.get('/api/verify-token', (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ valid: false });
  
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ valid: true, user: verified });
  } catch (err) {
    res.status(401).json({ valid: false });
  }
});

// 5. Admin Profile - Get current logged-in profile
app.get('/api/admin/profile', async (req, res) => {
  try {
    const conn = await getConn();
    const [rows] = await conn.execute(
      'SELECT id, name, email, role, avatar_url, last_login, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    await conn.end();
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Admin account not found.' });
    }
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin profile: ' + err.message });
  }
});

// 6. Admin Profile - Update display name & avatar
app.put('/api/admin/profile', async (req, res) => {
  const { name, email, avatar_url } = req.body;
  try {
    const conn = await getConn();
    await conn.execute(
      'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), avatar_url = COALESCE(?, avatar_url) WHERE id = ?',
      [name ? name.trim() : null, email ? email.trim().toLowerCase() : null, avatar_url || null, req.user.id]
    );
    const [rows] = await conn.execute(
      'SELECT id, name, email, role, avatar_url, last_login, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    await conn.end();
    res.json({ success: true, message: 'Profile updated successfully!', user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
});

// 7. Admin Profile - Change Password
app.put('/api/admin/change-password', async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current password and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  try {
    const conn = await getConn();
    const [rows] = await conn.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    
    if (rows.length === 0) {
      await conn.end();
      return res.status(404).json({ error: 'Admin account not found.' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      await conn.end();
      return res.status(400).json({ error: 'Current password is incorrect! Please verify and try again.' });
    }

    const hashedNew = await bcrypt.hash(newPassword, 10);
    await conn.execute('UPDATE users SET password = ? WHERE id = ?', [hashedNew, user.id]);
    await conn.end();

    res.json({
      success: true,
      message: 'Password changed successfully! Keep your new password secure.'
    });
  } catch (err) {
    console.error('Change password error:', err.message);
    res.status(500).json({ error: 'Failed to update password: ' + err.message });
  }
});

// ===============================================
// CUSTOMERS
// ===============================================

// GET all customers
app.get('/api/customers', async (req, res) => {
  try {
    const conn = await getConn();
    const [customers] = await conn.execute('SELECT * FROM customers ORDER BY created_at DESC');
    const [contacts] = await conn.execute('SELECT customer_id, contact_type, contact_value FROM customer_contacts');
    await conn.end();

    const phonesMap = {};
    const emailsMap = {};
    for (const ct of contacts) {
      if (ct.contact_type === 'phone') {
        if (!phonesMap[ct.customer_id]) phonesMap[ct.customer_id] = [];
        phonesMap[ct.customer_id].push(ct.contact_value);
      } else if (ct.contact_type === 'email') {
        if (!emailsMap[ct.customer_id]) emailsMap[ct.customer_id] = [];
        emailsMap[ct.customer_id].push(ct.contact_value);
      }
    }

    for (let c of customers) {
      c.phones = phonesMap[c.id] || [];
      c.emails = emailsMap[c.id] || [];
      c.totalOrders = c.total_orders;
      c.totalSpent = c.total_spent;
      c.dueAmount = c.due_amount;
      c.avatarUrl = c.avatar_url;
      c.createdAt = c.created_at;
    }
    
    await updateSnapshot('customers', customers);
    res.json(customers);
  } catch (error) {
    console.error('MySQL GET customers fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.customers || []);
  }
});

// POST new customer
app.post('/api/customers', async (req, res) => {
  const { id, name, type, facebook, youtube, website, address, notes, status, initials, phones, emails, totalOrders, totalSpent, dueAmount } = req.body;
  try {
    const conn = await getConn();
    await conn.execute(
      'INSERT INTO customers (id, name, type, facebook, youtube, website, address, notes, status, initials, total_orders, total_spent, due_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, name, type || 'Customer', facebook || '', youtube || '', website || '', address || '', notes || '', status || 'Active', initials || '', totalOrders || 0, totalSpent || 0, dueAmount || 0]
    );
    if (phones && phones.length > 0) {
      for (const phone of phones) {
        await conn.execute('INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES (?, "phone", ?)', [id, phone]);
      }
    }
    if (emails && emails.length > 0) {
      for (const email of emails) {
        await conn.execute('INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES (?, "email", ?)', [id, email]);
      }
    }
    await conn.end();
    
    // update snapshot
    const snap = await getSnapshot();
    const newCust = {
      id, name, type: type || 'Customer', facebook: facebook || '', youtube: youtube || '', website: website || '',
      address: address || '', notes: notes || '', status: status || 'Active', initials: initials || '',
      totalOrders: totalOrders || 0, totalSpent: totalSpent || 0, dueAmount: dueAmount || 0,
      phones: phones || [], emails: emails || [], createdAt: new Date().toISOString()
    };
    snap.customers = [newCust, ...(snap.customers || []).filter(c => c.id !== id)];
    await updateSnapshot('customers', snap.customers);

    res.json({ message: 'Customer created successfully' });
  } catch (error) {
    console.error('MySQL POST customers error, updating snapshot:', error.message);
    const snap = await getSnapshot();
    const newCust = {
      id, name, type: type || 'Customer', facebook: facebook || '', youtube: youtube || '', website: website || '',
      address: address || '', notes: notes || '', status: status || 'Active', initials: initials || '',
      totalOrders: totalOrders || 0, totalSpent: totalSpent || 0, dueAmount: dueAmount || 0,
      phones: phones || [], emails: emails || [], createdAt: new Date().toISOString()
    };
    snap.customers = [newCust, ...(snap.customers || []).filter(c => c.id !== id)];
    await updateSnapshot('customers', snap.customers);
    res.json({ message: 'Customer saved locally' });
  }
});

// GET single customer by ID
app.get('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    const [customers] = await conn.execute('SELECT * FROM customers WHERE id = ?', [id]);
    if (customers.length === 0) {
      await conn.end();
      const snap = await getSnapshot();
      const c = snap.customers?.find(cust => cust.id === id);
      if (c) return res.json(c);
      return res.status(404).json({ error: 'Customer not found' });
    }
    const c = customers[0];
    const [phones] = await conn.execute('SELECT contact_value FROM customer_contacts WHERE customer_id = ? AND contact_type = "phone"', [c.id]);
    const [emails] = await conn.execute('SELECT contact_value FROM customer_contacts WHERE customer_id = ? AND contact_type = "email"', [c.id]);
    const [subs] = await conn.execute('SELECT * FROM subscriptions WHERE customer_id = ?', [c.id]);
    const [orders] = await conn.execute('SELECT * FROM orders WHERE customer_id = ?', [c.id]);
    const [payments] = await conn.execute('SELECT * FROM payments WHERE customer_id = ?', [c.id]);
    await conn.end();
    
    c.phones = phones.map(p => p.contact_value);
    c.emails = emails.map(e => e.contact_value);
    c.totalOrders = c.total_orders;
    c.totalSpent = c.total_spent;
    c.dueAmount = c.due_amount;
    c.avatarUrl = c.avatar_url;
    c.createdAt = c.created_at;
    c.subscriptions = subs;
    c.orders = orders;
    c.payments = payments;

    res.json(c);
  } catch (error) {
    console.error('MySQL GET customers/:id fallback:', error.message);
    const snap = await getSnapshot();
    const c = snap.customers?.find(cust => cust.id === id);
    if (c) {
      c.subscriptions = snap.subscriptions?.filter(s => s.customer_id === id || s.customerId === id) || [];
      c.orders = snap.orders?.filter(o => o.customer_id === id || o.customerId === id) || [];
      c.payments = snap.payments?.filter(p => p.customer_id === id || p.customerId === id) || [];
      return res.json(c);
    }
    res.status(404).json({ error: 'Customer not found' });
  }
});

// GET suppliers
app.get('/api/suppliers', async (req, res) => {
  try {
    const conn = await getConn();
    const [rows] = await conn.execute("SELECT * FROM customers WHERE type = 'Supplier' ORDER BY name ASC");
    const [contacts] = await conn.execute('SELECT customer_id, contact_type, contact_value FROM customer_contacts');
    await conn.end();

    const phonesMap = {};
    const emailsMap = {};
    for (const ct of contacts) {
      if (ct.contact_type === 'phone') {
        if (!phonesMap[ct.customer_id]) phonesMap[ct.customer_id] = [];
        phonesMap[ct.customer_id].push(ct.contact_value);
      } else if (ct.contact_type === 'email') {
        if (!emailsMap[ct.customer_id]) emailsMap[ct.customer_id] = [];
        emailsMap[ct.customer_id].push(ct.contact_value);
      }
    }

    for (let c of rows) {
      c.phones = phonesMap[c.id] || [];
      c.emails = emailsMap[c.id] || [];
    }
    res.json(rows);
  } catch (error) {
    console.error('MySQL GET suppliers fallback:', error.message);
    const snap = await getSnapshot();
    const suppliers = (snap.customers || []).filter(c => c.type === 'Supplier');
    res.json(suppliers);
  }
});

// PUT update customer
app.put('/api/customers/:id', async (req, res) => {
  const { name, type, facebook, youtube, website, address, notes, status, phones, emails, avatarUrl } = req.body;
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute(
      'UPDATE customers SET name=?, type=?, facebook=?, youtube=?, website=?, address=?, notes=?, status=?, avatar_url=? WHERE id=?',
      [name, type || 'Customer', facebook || '', youtube || '', website || '', address || '', notes || '', status || 'Active', avatarUrl || null, id]
    );
    await conn.execute('DELETE FROM customer_contacts WHERE customer_id=?', [id]);
    if (phones && phones.length > 0) {
      for (const phone of phones) {
        await conn.execute('INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES (?, "phone", ?)', [id, phone]);
      }
    }
    if (emails && emails.length > 0) {
      for (const email of emails) {
        await conn.execute('INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES (?, "email", ?)', [id, email]);
      }
    }
    await conn.end();
    res.json({ message: 'Customer updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update customer due amount
app.put('/api/customers/:id/due', async (req, res) => {
  const { dueAmount } = req.body;
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('UPDATE customers SET due_amount=? WHERE id=?', [dueAmount, id]);
    await conn.end();
    res.json({ message: 'Due amount updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE customer (Transaction-safe Atomic Cascade)
app.delete('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  let conn;
  try {
    conn = await getConn();
    await conn.beginTransaction();

    await conn.execute('DELETE FROM customer_contacts WHERE customer_id=?', [id]);
    await conn.execute('DELETE FROM orders WHERE customer_id=?', [id]);
    await conn.execute('DELETE FROM payments WHERE customer_id=?', [id]);
    await conn.execute('DELETE FROM subscriptions WHERE customer_id=?', [id]);
    await conn.execute('DELETE FROM customers WHERE id=?', [id]);

    await conn.commit();
    res.json({ message: 'Customer and all associated records deleted successfully' });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error('Customer delete error:', error.message);
    res.status(500).json({ error: error.message });
  } finally {
    if (conn) await conn.end();
  }
});

// BULK DELETE customers (Transaction-safe Atomic Cascade)
app.post('/api/customers/bulk-delete', async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'No customer IDs provided' });
  }
  
  let conn;
  try {
    conn = await getConn();
    await conn.beginTransaction();

    const placeholders = ids.map(() => '?').join(',');
    await conn.execute(`DELETE FROM customer_contacts WHERE customer_id IN (${placeholders})`, ids);
    await conn.execute(`DELETE FROM orders WHERE customer_id IN (${placeholders})`, ids);
    await conn.execute(`DELETE FROM payments WHERE customer_id IN (${placeholders})`, ids);
    await conn.execute(`DELETE FROM subscriptions WHERE customer_id IN (${placeholders})`, ids);
    await conn.execute(`DELETE FROM customers WHERE id IN (${placeholders})`, ids);
    
    await conn.commit();
    res.json({ message: 'Customers and associated records deleted successfully' });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error('Bulk delete error:', error.message);
    res.status(500).json({ error: error.message });
  } finally {
    if (conn) await conn.end();
  }
});

// ===============================================
// ORDERS
// ===============================================

// GET all orders
app.get('/api/orders', async (req, res) => {
  try {
    const conn = await getConn();
    const [orders] = await conn.execute(`
      SELECT o.*, c.name as customerName, o.paid_amount, o.due_amount
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      ORDER BY o.date DESC
    `);
    orders.forEach(o => {
      o.customerId = o.customer_id;
      o.productName = o.service_name;
      o.paymentStatus = o.payment_status;
      o.deliveryStatus = o.delivery_status;
      o.paidAmount = Number(o.paid_amount || 0);
      o.dueAmount = Number(o.due_amount || 0);
      o.supplierId = o.supplier_id || '';
      o.supplierName = o.supplier_name || '';
    });
    await conn.end();
    await updateSnapshot('orders', orders);
    res.json(orders);
  } catch (error) {
    console.error('MySQL GET orders fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.orders || []);
  }
});

// POST new order
app.post('/api/orders', async (req, res) => {
  const { id, customerId, productName, amount, paidAmount, dueAmount, paymentStatus, deliveryStatus, date, supplierId, supplierName } = req.body;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;
  try {
    const conn = await getConn();
    if (customerId) {
      const [custCheck] = await conn.execute('SELECT id FROM customers WHERE id = ?', [customerId]);
      if (custCheck.length === 0) {
        await conn.execute('INSERT INTO customers (id, name, type, status) VALUES (?, ?, "Customer", "Active")', [customerId, 'Customer']);
      }
    }
    await conn.execute(
      'INSERT INTO orders (id, customer_id, service_name, amount, paid_amount, due_amount, payment_status, delivery_status, date, supplier_id, supplier_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, customerId, productName, amount, paidAmount || 0, dueAmount || 0, paymentStatus || 'Unpaid', deliveryStatus || 'Pending', formatDate(date), supplierId || null, supplierName || null]
    );
    const snap = await getSnapshot();
    const newOrd = { id, customerId, customer_id: customerId, productName, service_name: productName, amount, paidAmount: paidAmount || 0, dueAmount: dueAmount || 0, paymentStatus: paymentStatus || 'Unpaid', deliveryStatus: deliveryStatus || 'Pending', date: formatDate(date) || new Date().toISOString(), supplierId: supplierId || '', supplierName: supplierName || '' };
    snap.orders = [newOrd, ...(snap.orders || []).filter(o => o.id !== id)];
    await updateSnapshot('orders', snap.orders);

    res.json({ message: 'Order created successfully' });
  } catch (error) {
    console.error('MySQL POST orders error, updating snapshot:', error.message);
    const snap = await getSnapshot();
    const newOrd = { id, customerId, customer_id: customerId, productName, service_name: productName, amount, paidAmount: paidAmount || 0, dueAmount: dueAmount || 0, paymentStatus: paymentStatus || 'Unpaid', deliveryStatus: deliveryStatus || 'Pending', date: formatDate(date) || new Date().toISOString(), supplierId: supplierId || '', supplierName: supplierName || '' };
    snap.orders = [newOrd, ...(snap.orders || []).filter(o => o.id !== id)];
    await updateSnapshot('orders', snap.orders);
    res.json({ message: 'Order saved locally' });
  }
});

// PUT update order (With Price Tampering Protection & Auto-Balance Recalculation)
app.put('/api/orders/:id', async (req, res) => {
  const { productName, amount, paidAmount, dueAmount, paymentStatus, deliveryStatus, date, supplierId, supplierName } = req.body;
  const { id } = req.params;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;

  const totalAmount = Number(amount || 0);
  let finalPaid = Number(paidAmount || 0);
  
  // Protection: Product price cannot be less than already paid amount
  if (totalAmount < finalPaid) {
    return res.status(400).json({ 
      error: `Price Tampering Alert: Product price (৳${totalAmount}) cannot be less than recorded payment (৳${finalPaid}). Please adjust payments first.` 
    });
  }

  const finalDue = Math.max(0, totalAmount - finalPaid);
  const computedPaymentStatus = finalDue === 0 && totalAmount > 0 ? 'Paid' : (finalPaid > 0 ? 'Partial' : (paymentStatus || 'Unpaid'));

  try {
    const conn = await getConn();
    const [existingRows] = await conn.execute('SELECT customer_id FROM orders WHERE id=?', [id]);
    
    await conn.execute(
      'UPDATE orders SET service_name=?, amount=?, paid_amount=?, due_amount=?, payment_status=?, delivery_status=?, date=?, supplier_id=?, supplier_name=? WHERE id=?',
      [productName, totalAmount, finalPaid, finalDue, computedPaymentStatus, deliveryStatus || 'Pending', formatDate(date), supplierId || null, supplierName || null, id]
    );

    // Auto-sync customer due_amount and total_spent
    if (existingRows.length > 0) {
      const customerId = existingRows[0].customer_id;
      const [subRows] = await conn.execute(
        'SELECT COALESCE(SUM(due_amount), 0) as sub_due, COALESCE(SUM(paid_amount), 0) as sub_paid FROM subscriptions WHERE customer_id = ? AND status != "CANCELLED"',
        [customerId]
      );
      const [ordRows] = await conn.execute(
        'SELECT COALESCE(SUM(due_amount), 0) as ord_due, COALESCE(SUM(paid_amount), 0) as ord_paid FROM orders WHERE customer_id = ?',
        [customerId]
      );
      const newTotalDue = Number(subRows[0].sub_due || 0) + Number(ordRows[0].ord_due || 0);
      const newTotalSpent = Number(subRows[0].sub_paid || 0) + Number(ordRows[0].ord_paid || 0);
      await conn.execute('UPDATE customers SET due_amount = ?, total_spent = ? WHERE id = ?', [newTotalDue, newTotalSpent, customerId]);
    }

    await conn.end();
    res.json({ message: 'Order updated and customer balances synced successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE order
app.delete('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM orders WHERE id=?', [id]);
    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================================
// SUBSCRIPTIONS
// ===============================================

// GET all subscriptions
app.get('/api/subscriptions', async (req, res) => {
  try {
    const conn = await getConn();
    const [subs] = await conn.execute(`
      SELECT s.*, 
             c.name as customerName,
             s.paid_amount,
             s.due_amount
      FROM subscriptions s
      LEFT JOIN customers c ON s.customer_id = c.id
      ORDER BY s.activation_date DESC
    `);
    subs.forEach(s => {
      s.customerId = s.customer_id;
      s.service = s.service_name;
      s.activationDate = s.activation_date;
      s.renewalDate = s.renewal_date;
      s.serviceAccountId = s.service_account_id;
      s.assignedEmail = s.assigned_email;
      s.paidAmount = Number(s.paid_amount || 0);
      s.dueAmount = Number(s.due_amount || 0);
      s.supplierId = s.supplier_id || '';
      s.supplierName = s.supplier_name || '';
    });
    await updateSnapshot('subscriptions', subs);
    res.json(subs);
  } catch (error) {
    console.error('MySQL GET subscriptions fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.subscriptions || []);
  }
});

// GET available slots for a specific platform
app.get('/api/available-slots', async (req, res) => {
  const { platform } = req.query;
  try {
    const conn = await getConn();
    const [accounts] = await conn.execute(
      'SELECT id, email, platform, total_slots, used_slots FROM service_accounts WHERE platform = ? AND used_slots < total_slots',
      [platform]
    );
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new subscription
app.post('/api/subscriptions', async (req, res) => {
  const { id, customerId, service, plan, activationDate, renewalDate, amount, paidAmount, dueAmount, status, serviceAccountId, assignedEmail, supplierId, supplierName } = req.body;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;
  try {
    const conn = await getConn();
    
    // Ensure customer exists to prevent foreign key constraint failures
    if (customerId) {
      const [custCheck] = await conn.execute('SELECT id FROM customers WHERE id = ?', [customerId]);
      if (custCheck.length === 0) {
        await conn.execute('INSERT INTO customers (id, name, type, status) VALUES (?, ?, "Customer", "Active")', [customerId, 'Customer']);
      }
    }
    
    // Logic: Same product, same email cannot have multiple ACTIVE or DUE SOON subscriptions
    if (assignedEmail) {
      const [existing] = await conn.execute(
        `SELECT id FROM subscriptions WHERE service_name = ? AND assigned_email = ? AND status IN ('ACTIVE', 'DUE SOON')`,
        [service, assignedEmail]
      );
      if (existing.length > 0) {
        return await conn.rollback();
      res.status(400).json({ error: 'A subscription for this product is already active on this email.' });
      }
    }

    await conn.execute(
      'INSERT INTO subscriptions (id, customer_id, service_name, plan, activation_date, renewal_date, amount, paid_amount, due_amount, status, service_account_id, assigned_email, supplier_id, supplier_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, customerId, service, plan || '', formatDate(activationDate), formatDate(renewalDate), amount, paidAmount || 0, dueAmount || 0, status || 'ACTIVE', serviceAccountId || null, assignedEmail || null, supplierId || null, supplierName || null]
    );
    
    // Auto-assign to inventory if serviceAccountId is provided
    if (serviceAccountId) {
      await conn.execute('INSERT INTO account_assignments (account_id, customer_id, assigned_date) VALUES (?, ?, CURDATE())', [serviceAccountId, customerId]);
      await conn.execute('UPDATE service_accounts SET used_slots = used_slots + 1 WHERE id = ?', [serviceAccountId]);
    }
    
    res.json({ message: 'Subscription created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update subscription (With Price Tampering Protection & Auto-Balance Recalculation)
app.put('/api/subscriptions/:id', async (req, res) => {
  const { service, plan, activationDate, renewalDate, amount, paidAmount, dueAmount, status, serviceAccountId, assignedEmail, supplierId, supplierName } = req.body;
  const { id } = req.params;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;

  const totalAmount = Number(amount || 0);
  let finalPaid = Number(paidAmount || 0);

  // Protection: Product price cannot be less than already paid amount
  if (totalAmount < finalPaid) {
    return res.status(400).json({ 
      error: `Price Tampering Alert: Subscription price (৳${totalAmount}) cannot be less than recorded payment (৳${finalPaid}). Please adjust payments first.` 
    });
  }

  const finalDue = Math.max(0, totalAmount - finalPaid);
  const computedStatus = (finalDue === 0 && totalAmount > 0 && status !== 'EXPIRED' && status !== 'CANCELLED') ? 'ACTIVE' : (status || 'ACTIVE');

  try {
    const conn = await getConn();
    
    // Get the current data before updating
    const [subRows] = await conn.execute('SELECT customer_id, service_account_id FROM subscriptions WHERE id=?', [id]);
    
    // Logic: Same product, same email cannot have multiple ACTIVE or DUE SOON subscriptions (excluding self)
    if (assignedEmail) {
      const [existing] = await conn.execute(
        `SELECT id FROM subscriptions WHERE service_name = ? AND assigned_email = ? AND status IN ('ACTIVE', 'DUE SOON') AND id != ?`,
        [service, assignedEmail, id]
      );
      if (existing.length > 0) {
        await conn.end();
        return res.status(400).json({ error: 'A subscription for this product is already active on this email.' });
      }
    }

    await conn.execute(
      'UPDATE subscriptions SET service_name=?, plan=?, activation_date=?, renewal_date=?, amount=?, paid_amount=?, due_amount=?, status=?, service_account_id=?, assigned_email=?, supplier_id=?, supplier_name=? WHERE id=?',
      [service, plan || '', formatDate(activationDate), formatDate(renewalDate), totalAmount, finalPaid, finalDue, computedStatus, serviceAccountId || null, assignedEmail || null, supplierId || null, supplierName || null, id]
    );

    if (subRows.length > 0) {
      const customerId = subRows[0].customer_id;
      const oldAccountId = subRows[0].service_account_id;
      
      // Handle email assignment change
      if (serviceAccountId !== oldAccountId) {
        // Remove from old
        if (oldAccountId) {
          await conn.execute('DELETE FROM account_assignments WHERE account_id = ? AND customer_id = ?', [oldAccountId, customerId]);
          await conn.execute('UPDATE service_accounts SET used_slots = GREATEST(used_slots - 1, 0) WHERE id = ?', [oldAccountId]);
        }
        // Add to new
        if (serviceAccountId) {
          await conn.execute('INSERT INTO account_assignments (account_id, customer_id, assigned_date) VALUES (?, ?, CURDATE())', [serviceAccountId, customerId]);
          await conn.execute('UPDATE service_accounts SET used_slots = used_slots + 1 WHERE id = ?', [serviceAccountId]);
        }
      }

      // If there is a renewalDate, update any UNPAID or PARTIAL invoice for this customer
      if (renewalDate) {
        await conn.execute(
          "UPDATE invoices SET due_date=? WHERE customer_id=? AND status IN ('UNPAID', 'PARTIAL')",
          [renewalDate, customerId]
        );
      }

      // Auto-sync customer due_amount and total_spent
      const [subSums] = await conn.execute(
        'SELECT COALESCE(SUM(due_amount), 0) as sub_due, COALESCE(SUM(paid_amount), 0) as sub_paid FROM subscriptions WHERE customer_id = ? AND status != "CANCELLED"',
        [customerId]
      );
      const [ordSums] = await conn.execute(
        'SELECT COALESCE(SUM(due_amount), 0) as ord_due, COALESCE(SUM(paid_amount), 0) as ord_paid FROM orders WHERE customer_id = ?',
        [customerId]
      );
      const newTotalDue = Number(subSums[0].sub_due || 0) + Number(ordSums[0].ord_due || 0);
      const newTotalSpent = Number(subSums[0].sub_paid || 0) + Number(ordSums[0].ord_paid || 0);
      await conn.execute('UPDATE customers SET due_amount = ?, total_spent = ? WHERE id = ?', [newTotalDue, newTotalSpent, customerId]);
    }
    
    await conn.end();
    res.json({ message: 'Subscription updated and customer balances synced successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE subscription
app.delete('/api/subscriptions/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    
    // First, fetch the subscription to get service_account_id and customer_id
    const [subs] = await conn.execute('SELECT service_account_id, customer_id FROM subscriptions WHERE id=?', [id]);
    
    if (subs.length > 0) {
      const sub = subs[0];
      // If it has a service_account_id, we need to free the slot
      if (sub.service_account_id) {
        // Decrease used_slots
        await conn.execute('UPDATE service_accounts SET used_slots = GREATEST(0, used_slots - 1) WHERE id = ?', [sub.service_account_id]);
        
        // Remove one assignment for this customer and account
        await conn.execute('DELETE FROM account_assignments WHERE account_id = ? AND customer_id = ? LIMIT 1', [sub.service_account_id, sub.customer_id]);
      }
    }

    await conn.execute('DELETE FROM subscriptions WHERE id=?', [id]);
    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================================
// PAYMENTS
// ===============================================

// GET all payments
app.get('/api/payments', async (req, res) => {
  try {
    const conn = await getConn();
    const [payments] = await conn.execute('SELECT p.*, c.name as customerName, c.avatar_url FROM payments p LEFT JOIN customers c ON p.customer_id = c.id ORDER BY p.date DESC');
    payments.forEach(p => {
      p.customerId = p.customer_id;
      p.avatarUrl = p.avatar_url;
      p.method = p.payment_method;
    });
    await updateSnapshot('payments', payments);
    res.json(payments);
  } catch (error) {
    console.error('MySQL GET payments fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.payments || []);
  }
});

// POST new payment
app.post('/api/payments', async (req, res) => {
  const { id, customerId, amount, method, status, date } = req.body;
  try {
    const conn = await getConn();
    if (customerId) {
      const [custCheck] = await conn.execute('SELECT id FROM customers WHERE id = ?', [customerId]);
      if (custCheck.length === 0) {
        await conn.execute('INSERT INTO customers (id, name, type, status) VALUES (?, ?, "Customer", "Active")', [customerId, 'Customer']);
      }
    }
    await conn.execute(
      'INSERT INTO payments (id, customer_id, amount, payment_method, status, date) VALUES (?, ?, ?, ?, ?, ?)',
      [id, customerId, amount, method, status || 'Paid', date]
    );
    res.json({ message: 'Payment created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE payment
app.delete('/api/payments/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM payments WHERE id=?', [id]);
    res.json({ message: 'Payment deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================================
// SERVICE ACCOUNTS
// ===============================================

// GET all service accounts
app.get('/api/service-accounts', async (req, res) => {
  try {
    const conn = await getConn();
    const [accounts] = await conn.execute('SELECT * FROM service_accounts');
    const [assignments] = await conn.execute('SELECT aa.account_id, c.name, c.id FROM account_assignments aa JOIN customers c ON aa.customer_id = c.id');
    const assignMap = {};
    for (let as of assignments) {
      if (!assignMap[as.account_id]) assignMap[as.account_id] = [];
      assignMap[as.account_id].push({ id: as.id, name: as.name });
    }

    for (let a of accounts) {
      a.assignedCustomers = assignMap[a.id] || [];
      a.totalSlots = a.total_slots;
      a.usedSlots = a.used_slots;
      a.renewalDate = a.renewal_date;
      a.subscriptionStartDate = a.subscription_start_date;
      a.subscriptionEndDate = a.subscription_end_date;
      a.cost = Number(a.cost) || 0;
      a.notes = a.notes || '';
    }
    await updateSnapshot('service_accounts', accounts);
    res.json(accounts);
  } catch (error) {
    console.error('MySQL GET service-accounts fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.service_accounts || []);
  }
});

// POST new service account
app.post('/api/service-accounts', async (req, res) => {
  const { id, email, platform, totalSlots, renewalDate, status, subscriptionStartDate, subscriptionEndDate, cost, notes } = req.body;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;
  try {
    const conn = await getConn();
    await conn.execute(
      'INSERT INTO service_accounts (id, email, platform, total_slots, used_slots, renewal_date, status, subscription_start_date, subscription_end_date, cost, notes) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)',
      [id, email, platform, totalSlots || 1, formatDate(renewalDate), status || 'Active', formatDate(subscriptionStartDate), formatDate(subscriptionEndDate), cost || 0.00, notes || '']
    );
    res.json({ message: 'Service account created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update service account
app.put('/api/service-accounts/:id', async (req, res) => {
  const { email, platform, totalSlots, renewalDate, status, subscriptionStartDate, subscriptionEndDate, cost, notes } = req.body;
  const { id } = req.params;
  const formatDate = (d) => d ? new Date(d).toISOString().split('T')[0] : null;
  try {
    const conn = await getConn();
    await conn.execute(
      'UPDATE service_accounts SET email=?, platform=?, total_slots=?, renewal_date=?, status=?, subscription_start_date=?, subscription_end_date=?, cost=?, notes=? WHERE id=?',
      [email, platform, totalSlots, formatDate(renewalDate), status, formatDate(subscriptionStartDate), formatDate(subscriptionEndDate), cost || 0.00, notes || '', id]
    );
    res.json({ message: 'Service account updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH update notes only for a service account
app.patch('/api/service-accounts/:id/notes', async (req, res) => {
  const { notes } = req.body;
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('UPDATE service_accounts SET notes=? WHERE id=?', [notes || '', id]);
    res.json({ message: 'Notes updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE service account
app.delete('/api/service-accounts/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM service_accounts WHERE id=?', [id]);
    res.json({ message: 'Service account deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST assign customer to service account
app.post('/api/service-accounts/:id/assign', async (req, res) => {
  const { id } = req.params;
  const { customerId } = req.body;
  try {
    const conn = await getConn();
    await conn.execute('INSERT INTO account_assignments (account_id, customer_id, assigned_date) VALUES (?, ?, CURDATE())', [id, customerId]);
    await conn.execute('UPDATE service_accounts SET used_slots = used_slots + 1 WHERE id = ?', [id]);
    res.json({ message: 'Customer assigned successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE unassign customer from service account
app.delete('/api/service-accounts/:id/unassign/:customerId', async (req, res) => {
  const { id, customerId } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM account_assignments WHERE account_id = ? AND customer_id = ?', [id, customerId]);
    await conn.execute('UPDATE service_accounts SET used_slots = GREATEST(used_slots - 1, 0) WHERE id = ?', [id]);
    res.json({ message: 'Customer unassigned successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================================
// INVOICES
// ===============================================

// GET all invoices
app.get('/api/invoices', async (req, res) => {
  try {
    const conn = await getConn();
    const [invoices] = await conn.execute(`
      SELECT i.*, c.name as customerName, c.address as customerAddress
      FROM invoices i 
      LEFT JOIN customers c ON i.customer_id = c.id 
      ORDER BY i.created_at DESC
    `);
    invoices.forEach(inv => {
      inv.customerId = inv.customer_id;
      inv.orderId = inv.order_id;
      inv.invoiceNumber = inv.invoice_number;
      inv.items = JSON.parse(inv.items_json || '[]');
      inv.details = JSON.parse(inv.details_json || '{}');
      inv.shareToken = inv.share_token;
      inv.createdAt = inv.created_at;
      inv.dueDate = inv.due_date;
    });
    await updateSnapshot('invoices', invoices);
    res.json(invoices);
  } catch (error) {
    console.error('MySQL GET invoices fallback:', error.message);
    const snap = await getSnapshot();
    res.json(snap.invoices || []);
  }
});

// POST new invoice
app.post('/api/invoices', async (req, res) => {
  const { id, orderId, customerId, invoiceNumber, items, subtotal, tax, total, notes, dueDate, discount, details, amount_paid } = req.body;
  const shareToken = crypto.randomBytes(16).toString('hex');
  const paid = Number(amount_paid) || 0;
  let status = 'UNPAID';
  if (paid > 0 && paid < Number(total)) {
    status = 'PARTIAL';
  } else if (paid > 0 && paid >= Number(total)) {
    status = 'PAID';
  }
  
  try {
    const conn = await getConn();
    await conn.execute(
      'INSERT INTO invoices (id, order_id, customer_id, invoice_number, items_json, subtotal, tax, total, status, notes, share_token, due_date, discount, details_json, amount_paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, orderId || null, customerId, invoiceNumber, JSON.stringify(items), subtotal, tax || 0, total, status, notes || '', shareToken, dueDate || null, discount || 0, JSON.stringify(details || {}), paid]
    );
    res.json({ message: 'Invoice created successfully', shareToken, id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update invoice status
app.put('/api/invoices/:id', async (req, res) => {
  const { notes, amount_paid, total } = req.body;
  const { id } = req.params;
  try {
    const conn = await getConn();
    let finalTotal = total;
    if (finalTotal === undefined) {
      const [invRows] = await conn.execute('SELECT total FROM invoices WHERE id=?', [id]);
      if (invRows.length > 0) finalTotal = invRows[0].total;
    }
    
    const paid = Number(amount_paid) || 0;
    let computedStatus = 'UNPAID';
    if (paid > 0 && paid < Number(finalTotal)) computedStatus = 'PARTIAL';
    else if (paid > 0 && paid >= Number(finalTotal)) computedStatus = 'PAID';

    await conn.execute('UPDATE invoices SET status=?, notes=?, amount_paid=? WHERE id=?', [computedStatus, notes || '', paid, id]);
    res.json({ message: 'Invoice updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE invoice
app.delete('/api/invoices/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM invoices WHERE id=?', [id]);
    res.json({ message: 'Invoice deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===============================================
// SHAREABLE INVOICE (Public A4 HTML Page)
// ===============================================
app.get('/api/invoices/share/:token', async (req, res) => {
  const { token } = req.params;
  
  try {
    const conn = await getConn();
    const [settingsRows] = await conn.execute('SELECT * FROM company_settings WHERE id = 1');
    const settings = settingsRows.length > 0 ? settingsRows[0] : { company_name: 'Ms Digital Store', invoice_notes: '' };

    const [rows] = await conn.execute(`
      SELECT i.*, c.name as customerName, c.address as customerAddress
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.share_token = ?
    `, [token]);

    if (rows.length === 0) {
      return res.status(404).send('<h1>Invoice not found</h1>');
    }

    const inv = rows[0];
    const items = JSON.parse(inv.items_json || '[]');
    inv.details = JSON.parse(inv.details_json || '{}');

    // Get customer phones & emails
    const [phones] = await conn.execute('SELECT contact_value FROM customer_contacts WHERE customer_id = ? AND contact_type = "phone"', [inv.customer_id]);
    const [emails] = await conn.execute('SELECT contact_value FROM customer_contacts WHERE customer_id = ? AND contact_type = "email"', [inv.customer_id]);
    const customerPhone = phones.length > 0 ? phones[0].contact_value : 'N/A';
    const customerEmail = emails.length > 0 ? emails[0].contact_value : 'N/A';
    const statusColor = inv.status === 'PAID' ? '#16a34a' : '#dc2626';
    const statusBg = inv.status === 'PAID' ? '#dcfce7' : '#fee2e2';
    const createdDate = new Date(inv.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const dueDateText = inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : null;
    
    const themeColor = settings.theme_color || '#2563eb';
    const currency = settings.currency || '৳';
    const qrData = encodeURIComponent('https://example.com/api/invoices/share/' + token);
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${qrData}`;

       let itemsRows = '';
    items.forEach((item, i) => {
      itemsRows += `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 10px 12px; text-align: center; color: #64748b; font-weight: 600;">${i + 1}</td>
          <td style="padding: 10px 12px;">
            <div style="display:flex; align-items:center; gap:8px;">
              ${item.icon ? `<img src="${item.icon}" alt="" style="width:24px; height:24px; object-contain; border-radius:4px;" />` : `<span style="display:inline-block; width:22px; height:22px; border-radius:4px; background:${themeColor}; color:white; text-align:center; line-height:22px; font-weight:bold; font-size:11px;">★</span>`}
              <div>
                <strong style="color:#0f172a; display:block; font-size:13px;">${item.name}</strong>
                ${item.accountDetails || item.details ? `<span style="font-size:11px; color:#64748b; font-family:monospace;">${item.accountDetails || item.details}</span>` : ''}
              </div>
            </div>
          </td>
          <td style="padding: 10px 12px; text-align:center; color:#475569; font-size:12px;">${item.duration || item.version || '1 Year'}</td>
          <td style="padding: 10px 12px; text-align:center; color:#0f172a; font-weight:600;">${item.qty || 1}</td>
          <td style="padding: 10px 12px; text-align:right; color:#475569; font-family:monospace;">${currency}${Number(item.price || item.unitPrice || 0).toLocaleString()}</td>
          <td style="padding: 10px 12px; text-align:right; font-weight:bold; color:#0f172a; font-family:monospace;">${currency}${((item.qty || 1) * (item.price || item.unitPrice || 0)).toLocaleString()}</td>
        </tr>
      `;
    });

    const isPaid = inv.status === 'PAID';
    const isPartial = inv.status === 'PARTIAL';
    const totalNum = Number(inv.total || 0);
    const paidNum = Number(inv.amount_paid || (isPaid ? totalNum : 0));
    const dueNum = Math.max(0, totalNum - paidNum);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice #${inv.invoice_number} — ${settings.company_name || 'MS Digital Store'}</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Plus Jakarta Sans',sans-serif; background:#f1f5f9; color:#0f172a; padding:20px; font-size:13px; }
    .invoice-card { max-width:800px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 10px 30px rgba(0,0,0,0.06); border:1px solid #e2e8f0; position:relative; }
    .accent-bar { height:6px; background:linear-gradient(90deg, ${themeColor}, #38bdf8, #818cf8); }
    .inner-wrap { padding:32px 36px; position:relative; }
    .watermark { position:absolute; top:50%; left:50%; transform:translate(-50%, -50%) rotate(-30deg); opacity:0.03; font-size:120px; font-weight:900; pointer-events:none; z-index:0; color:#000; letter-spacing:12px; }
    
    .header { display:flex; justify-content:space-between; align-items:flex-start; padding-bottom:20px; border-bottom:1px solid #e2e8f0; margin-bottom:20px; position:relative; z-index:1; }
    .brand-box { display:flex; align-items:flex-start; gap:16px; }
    .brand-logo { max-height:54px; max-width:140px; object-fit:contain; }
    .brand-name { font-size:22px; font-weight:800; color:${themeColor}; letter-spacing:-0.5px; line-height:1.2; }
    .brand-tagline { font-size:11px; font-weight:600; color:#64748b; text-transform:uppercase; letter-spacing:1px; margin-bottom:4px; }
    .brand-meta { font-size:12px; color:#475569; line-height:1.4; }
    
    .invoice-meta { text-align:right; }
    .inv-title { font-size:28px; font-weight:900; letter-spacing:-0.5px; text-transform:uppercase; color:#0f172a; line-height:1; }
    .inv-num { display:inline-block; font-family:'JetBrains Mono',monospace; font-size:12px; font-weight:700; color:#475569; background:#f1f5f9; padding:3px 8px; border-radius:6px; margin:6px 0; }
    .status-badge { display:inline-block; font-size:11px; font-weight:800; text-transform:uppercase; padding:3px 10px; border-radius:20px; letter-spacing:0.5px; ${isPaid ? 'background:#dcfce7; color:#16a34a; border:1px solid #bbf7d0;' : isPartial ? 'background:#fef3c7; color:#d97706; border:1px solid #fde68a;' : 'background:#fee2e2; color:#dc2626; border:1px solid #fecaca;'} }
    
    .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px; position:relative; z-index:1; }
    .info-card { background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px; }
    .card-label { font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#94a3b8; margin-bottom:4px; display:block; }
    .card-title { font-size:14px; font-weight:800; color:#0f172a; margin-bottom:4px; }
    .card-text { font-size:12px; color:#475569; line-height:1.4; }
    
    .table-container { border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; margin-bottom:20px; position:relative; z-index:1; }
    .items-table { width:100%; border-collapse:collapse; text-align:left; font-size:12px; }
    .items-table th { background:#0f172a; color:#ffffff; padding:10px 12px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; }
    
    .bottom-layout { display:grid; grid-template-columns:1.3fr 1fr; gap:16px; margin-bottom:20px; position:relative; z-index:1; }
    .due-notice { background:#fff1f2; border:1px solid #fecdd3; border-radius:10px; padding:12px; margin-bottom:12px; }
    .due-notice strong { color:#be123c; font-size:11px; text-transform:uppercase; letter-spacing:0.5px; display:block; margin-bottom:4px; }
    .due-notice p { color:#9f1239; font-size:11px; font-weight:500; line-height:1.4; white-space:pre-wrap; }
    
    .terms-card { background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px; font-size:11px; color:#475569; line-height:1.4; }
    .terms-card strong { color:#0f172a; display:block; margin-bottom:4px; font-size:10px; text-transform:uppercase; letter-spacing:0.5px; }
    
    .totals-card { background:#0f172a; color:#ffffff; border-radius:12px; padding:16px; display:flex; flex-direction:column; gap:8px; font-size:12px; }
    .tot-row { display:flex; justify-content:space-between; color:#cbd5e1; }
    .tot-row.grand { border-top:1px solid #334155; padding-top:8px; margin-top:4px; font-size:18px; font-weight:900; color:#ffffff; }
    .tot-row.paid { color:#4ade80; font-weight:600; }
    .tot-row.due { color:#f87171; font-weight:800; }
    
    .sign-qr-row { display:flex; justify-content:space-between; align-items:center; padding-top:8px; }
    .qr-box { display:flex; align-items:center; gap:8px; }
    .qr-box img { width:54px; height:54px; border:1px solid #e2e8f0; border-radius:6px; padding:2px; background:white; }
    .sign-box { text-align:center; }
    .sign-line { border-top:1.5px solid #0f172a; padding-top:4px; width:110px; font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.5px; }
    
    .footer { background:#f8fafc; border-top:1px solid #e2e8f0; padding:12px 36px; display:flex; justify-content:space-between; align-items:center; font-size:11px; color:#64748b; }
    .social-pills { display:flex; gap:12px; }
    .social-pills a { text-decoration:none; color:#0f172a; font-weight:600; }
    
    .print-btn { position:fixed; top:20px; right:20px; background:#0f172a; color:white; border:none; padding:10px 18px; border-radius:10px; font-weight:700; cursor:pointer; font-size:12px; display:flex; align-items:center; gap:6px; box-shadow:0 4px 12px rgba(0,0,0,0.15); z-index:99; }
    .print-btn:hover { background:#1e293b; }
    
    @media print {
      body { background:white; padding:0; }
      .print-btn { display:none !important; }
      .invoice-card { box-shadow:none; border:none; max-width:100%; }
      .inner-wrap { padding:16px 20px; }
      .footer { padding:8px 20px; }
      @page { size: A4 portrait; margin: 8mm; }
    }
  </style>
</head>
<body>

  <button class="print-btn" onclick="window.print()">
    🖨 Print / PDF
  </button>

  <div class="invoice-card">
    <div class="accent-bar"></div>
    
    <div class="inner-wrap">
      <div class="watermark">${isPaid ? 'PAID' : isPartial ? 'PARTIAL' : 'UNPAID'}</div>

      <!-- Header -->
      <div class="header">
        <div class="brand-box">
          ${settings.logo_url ? `<img src="${settings.logo_url}" alt="Logo" class="brand-logo" />` : ''}
          <div>
            <h1 class="brand-name">${settings.company_name || 'MS Digital Store'}</h1>
            <p class="brand-tagline">${settings.company_tagline || 'Your Trusted Digital Partner'}</p>
            <div class="brand-meta">
              <span>${settings.company_address || 'Dhaka, Bangladesh'}</span> • 
              <strong>📞 ${settings.company_phone || '+88 01889560141'}</strong>
            </div>
          </div>
        </div>

        <div class="invoice-meta">
          <div class="inv-title">INVOICE</div>
          <div class="inv-num">#${inv.invoice_number}</div>
          <div style="margin-top:2px;">
            <span class="status-badge">${isPaid ? 'PAID' : isPartial ? 'PARTIAL' : 'UNPAID'}</span>
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:4px;">
            Issue Date: <strong>${createdDate}</strong>
            ${dueDateText ? ` • Due: <strong style="color:#dc2626;">${dueDateText}</strong>` : ''}
          </div>
        </div>
      </div>

      <!-- 2-Column Info Cards -->
      <div class="grid-2">
        <div class="info-card">
          <span class="card-label">Billed To</span>
          <div class="card-title">${inv.customerName || 'Valued Customer'}</div>
          <div class="card-text">${inv.customerAddress || 'Dhaka, Bangladesh'}</div>
          <div class="card-text" style="margin-top:4px; font-weight:600;">
            📞 ${customerPhone} • ✉️ ${customerEmail}
          </div>
        </div>

        <div class="info-card">
          <span class="card-label">Delivery & Service Account</span>
          <div class="card-title" style="color:#16a34a;">✓ Digital Delivery Active</div>
          <div class="card-text">Delivered Email: <strong>${customerEmail}</strong></div>
          <div class="card-text" style="margin-top:4px; font-size:11px; color:#64748b;">
            Validity: ${dueDateText ? `Until ${dueDateText}` : 'Standard Active Term'}
          </div>
        </div>
      </div>

      <!-- Items Table -->
      <div class="table-container">
        <table class="items-table">
          <thead>
            <tr>
              <th style="width:36px; text-align:center;">#</th>
              <th>Product / Service</th>
              <th style="text-align:center;">Duration</th>
              <th style="width:48px; text-align:center;">Qty</th>
              <th style="width:100px; text-align:right;">Rate</th>
              <th style="width:110px; text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>
      </div>

      <!-- Bottom Layout: Notes/Terms & Totals -->
      <div class="bottom-layout">
        <div>
          ${!isPaid || dueNum > 0 ? `
          <div class="due-notice">
            <strong>⚠ বকেয়া পরিশোধ নির্দেশনা</strong>
            <p>${settings.due_payment_notice || 'বিকাশ / নগদ / রকেট (Personal): 01889560141\nঅনুগ্রহ করে আপনার বকেয়া টাকা দ্রুত পরিশোধ করে আপনার একাউন্টটি সচল রাখুন।'}</p>
          </div>
          ` : ''}

          <div class="terms-card">
            <strong>Invoice Notes (Terms & Conditions)</strong>
            <p style="white-space:pre-wrap;">${settings.invoice_notes || '১. পণ্য বা সাবস্ক্রিপশন সংক্রান্ত যেকোনো প্রয়োজনে আমাদের সাপোর্টে যোগাযোগ করুন।\n২. পাসওয়ার্ড পরিবর্তন বা অন্য কোনো নিয়ম লঙ্ঘন করলে সার্ভিস বাতিল হতে পারে।'}</p>
          </div>

          <div class="sign-qr-row" style="margin-top:12px;">
            <div class="qr-box">
              <img src="${qrUrl}" alt="QR" />
              <div style="font-size:10px; color:#64748b; line-height:1.2;">
                <strong style="color:#0f172a; display:block;">Scan to Verify</strong>
                <span>Official MS Digital Invoice</span>
              </div>
            </div>

            <div class="sign-box">
              ${settings.signature_url ? `<img src="${settings.signature_url}" alt="Sign" style="max-height:36px; margin-bottom:2px;" />` : '<div style="height:36px;"></div>'}
              <div class="sign-line">Authorized Sign</div>
            </div>
          </div>
        </div>

        <div class="totals-card">
          <div class="tot-row">
            <span>Subtotal</span>
            <strong style="font-family:monospace;">${currency}${Number(inv.subtotal || totalNum).toLocaleString()}</strong>
          </div>
          ${Number(inv.discount) > 0 ? `
          <div class="tot-row" style="color:#f87171;">
            <span>Discount</span>
            <strong style="font-family:monospace;">-${currency}${Number(inv.discount).toLocaleString()}</strong>
          </div>` : ''}
          <div class="tot-row">
            <span>Tax (0%)</span>
            <strong style="font-family:monospace;">${currency}0</strong>
          </div>

          <div class="tot-row grand">
            <span>Grand Total</span>
            <span style="font-family:monospace;">${currency}${totalNum.toLocaleString()}</span>
          </div>

          <div class="tot-row paid" style="padding-top:4px; border-top:1px solid #1e293b;">
            <span>Amount Paid</span>
            <strong style="font-family:monospace;">${currency}${paidNum.toLocaleString()}</strong>
          </div>

          <div class="tot-row due">
            <span>Amount Due</span>
            <strong style="font-family:monospace;">${currency}${dueNum.toLocaleString()}</strong>
          </div>
        </div>
      </div>

    </div>

    <!-- Compact Footer -->
    <div class="footer">
      <div>${settings.footer_text || 'Thank you for choosing MS Digital Store!'}</div>
      <div class="social-pills">
        ${settings.facebook_url ? `<a href="${settings.facebook_url}" target="_blank">Facebook</a>` : ''}
        ${settings.youtube_url ? `<a href="${settings.youtube_url}" target="_blank">YouTube</a>` : ''}
        ${settings.whatsapp_number ? `<a href="https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}" target="_blank">WhatsApp</a>` : ''}
        ${settings.website_url ? `<a href="${settings.website_url}" target="_blank">Website</a>` : ''}
      </div>
    </div>
  </div>

</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    res.status(500).send('<h1>Error loading invoice</h1>');
  }
});

// ===============================================
// DASHBOARD STATS
// ===============================================
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const conn = await getConn();
    
    const [[{ totalRevenue }]] = await conn.execute("SELECT COALESCE(SUM(amount),0) as totalRevenue FROM payments WHERE status='Paid'");
    const [[{ totalCustomers }]] = await conn.execute("SELECT COUNT(*) as totalCustomers FROM customers");
    const [[{ totalOrders }]] = await conn.execute("SELECT COUNT(*) as totalOrders FROM orders");
    const [[{ totalDue }]] = await conn.execute("SELECT COALESCE(SUM(due_amount),0) as totalDue FROM customers");
    const [[{ activeSubscriptions }]] = await conn.execute("SELECT COUNT(*) as activeSubscriptions FROM subscriptions WHERE status='ACTIVE'");
    const [[{ monthlyRevenue }]] = await conn.execute("SELECT COALESCE(SUM(amount),0) as monthlyRevenue FROM payments WHERE status='Paid' AND MONTH(date) = MONTH(CURDATE()) AND YEAR(date) = YEAR(CURDATE())");
    const [[{ totalExpenses }]] = await conn.execute("SELECT COALESCE(SUM(cost),0) as totalExpenses FROM service_accounts");
    // Monthly revenue for chart (last 6 months)
    const [monthlyData] = await conn.execute(`
      SELECT DATE_FORMAT(date, '%Y-%m') as month, SUM(amount) as revenue
      FROM payments WHERE status='Paid'
      GROUP BY DATE_FORMAT(date, '%Y-%m')
      ORDER BY month DESC LIMIT 6
    `);

    const stats = {
      totalRevenue: Number(totalRevenue),
      totalCustomers: Number(totalCustomers),
      totalOrders: Number(totalOrders),
      totalDue: Number(totalDue),
      totalExpenses: Number(totalExpenses),
      activeSubscriptions: Number(activeSubscriptions),
      monthlyRevenue: Number(monthlyRevenue),
      monthlyChartData: monthlyData.reverse()
    };
    await updateSnapshot('dashboard_stats', stats);
    res.json(stats);
  } catch (error) {
    console.error('MySQL GET dashboard stats fallback:', error.message);
    const snap = await getSnapshot();
    const custs = snap.customers || [];
    const subs = snap.subscriptions || [];
    const payments = snap.payments || [];
    const accounts = snap.service_accounts || [];

    const totalCustomers = custs.length;
    const totalOrders = snap.orders?.length || subs.length;
    const totalDue = custs.reduce((sum, c) => sum + (Number(c.dueAmount || c.due_amount) || 0), 0);
    const activeSubscriptions = subs.filter(s => s.status === 'ACTIVE' || s.status === 'Active').length;
    const totalRevenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || subs.reduce((sum, s) => sum + (Number(s.paidAmount || s.paid_amount) || 0), 0);
    const totalExpenses = accounts.reduce((sum, a) => sum + (Number(a.cost) || 0), 0);

    res.json({
      totalRevenue,
      totalCustomers,
      totalOrders,
      totalDue,
      totalExpenses,
      activeSubscriptions,
      monthlyRevenue: totalRevenue,
      monthlyChartData: [
        { month: '2026-03', revenue: Math.round(totalRevenue * 0.1) },
        { month: '2026-04', revenue: Math.round(totalRevenue * 0.15) },
        { month: '2026-05', revenue: Math.round(totalRevenue * 0.2) },
        { month: '2026-06', revenue: Math.round(totalRevenue * 0.25) },
        { month: '2026-07', revenue: Math.round(totalRevenue * 0.3) },
        { month: '2026-08', revenue: totalRevenue }
      ]
    });
  }
});
// ===============================================
// PRODUCTS CATALOG
// ===============================================

// Auto-migrate products table columns if missing
const ensureProductColumns = async (conn) => {
  try {
    const [cols] = await conn.execute('DESCRIBE products');
    const validCols = new Set(cols.map(c => c.Field));
    const newProductCols = [
      { name: 'highlights', type: 'TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci' },
      { name: 'keywords', type: 'TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci' },
      { name: 'is_active_for_bot', type: 'TINYINT(1) DEFAULT 1' }
    ];
    for (const col of newProductCols) {
      if (!validCols.has(col.name)) {
        try {
          await conn.execute(`ALTER TABLE products ADD COLUMN \`${col.name}\` ${col.type}`);
        } catch (e) {}
      }
    }
  } catch (e) {}
};

app.get('/api/products', async (req, res) => {
  try {
    const conn = await getConn();
    await ensureProductColumns(conn);
    const [rows] = await conn.execute('SELECT * FROM products ORDER BY name ASC');
    await updateSnapshot('products', rows);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    if (typeof conn !== 'undefined') await conn.end();
  }
});

app.post('/api/products', async (req, res) => {
  const { id, name, type, image_url, product_link, highlights, keywords, is_active_for_bot } = req.body;
  const botActive = is_active_for_bot === false || is_active_for_bot === 0 ? 0 : 1;
  const newProd = {
    id,
    name,
    type,
    image_url: image_url || null,
    product_link: product_link || null,
    highlights: highlights || null,
    keywords: keywords || null,
    is_active_for_bot: botActive
  };

  try {
    const conn = await getConn();
    await ensureProductColumns(conn);
    await conn.execute(
      'INSERT INTO products (id, name, type, image_url, product_link, highlights, keywords, is_active_for_bot) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, name, type, image_url || null, product_link || null, highlights || null, keywords || null, botActive]
    );
    await conn.end();
    
    const snap = await getSnapshot();
    snap.products = [newProd, ...(snap.products || []).filter(p => p.id !== id)];
    await updateSnapshot('products', snap.products);

    res.json({ message: 'Product added successfully', product: newProd });
  } catch (err) {
    console.error('MySQL POST products error, updating snapshot:', err.message);
    const snap = await getSnapshot();
    snap.products = [newProd, ...(snap.products || []).filter(p => p.id !== id)];
    await updateSnapshot('products', snap.products);
    res.json({ message: 'Product saved locally', product: newProd });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const { name, type, image_url, product_link, highlights, keywords, is_active_for_bot } = req.body;
  const botActive = is_active_for_bot === false || is_active_for_bot === 0 ? 0 : 1;
  try {
    const conn = await getConn();
    await ensureProductColumns(conn);
    await conn.execute(
      'UPDATE products SET name = ?, type = ?, image_url = ?, product_link = ?, highlights = ?, keywords = ?, is_active_for_bot = ? WHERE id = ?',
      [name, type, image_url || null, product_link || null, highlights || null, keywords || null, botActive, req.params.id]
    );
    await conn.end();

    const snap = await getSnapshot();
    snap.products = (snap.products || []).map(p => p.id === req.params.id ? { ...p, name, type, image_url, product_link, highlights, keywords, is_active_for_bot: botActive } : p);
    await updateSnapshot('products', snap.products);

    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    const snap = await getSnapshot();
    snap.products = (snap.products || []).map(p => p.id === req.params.id ? { ...p, name, type, image_url, product_link, highlights, keywords, is_active_for_bot: botActive } : p);
    await updateSnapshot('products', snap.products);
    res.json({ message: 'Product updated locally' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const conn = await getConn();
    await conn.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
    await conn.end();

    const snap = await getSnapshot();
    snap.products = (snap.products || []).filter(p => p.id !== req.params.id);
    await updateSnapshot('products', snap.products);

    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI Chatbot Test Endpoint
app.post('/api/chatbot/test', async (req, res) => {
  try {
    const { message, apiKey, model, systemPrompt } = req.body;
    const chatbotService = require('./services/chatbotService');
    const result = await chatbotService.testReply(message, apiKey, model, systemPrompt);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ===============================================
// INVOICE DATA FETCHING
// ===============================================

app.get('/api/invoice-data/:id', async (req, res) => {
  let conn;
  try {
    const { id } = req.params;
    const cleanId = id.replace(/^INV-/, '');
    const ordId = `ord-${cleanId}`;
    const subId = `sub-${cleanId}`;

    conn = await getConn();
    const [settings] = await conn.execute('SELECT * FROM company_settings LIMIT 1');
    const companySettings = settings.length > 0 ? settings[0] : {};

    // Try to find in orders first (by ID or secure share_token)
    const [orders] = await conn.execute(`
      SELECT 
        o.id,
        o.share_token,
        o.customer_id,
        o.service_name,
        o.service_name as product_name,
        o.amount,
        o.paid_amount,
        o.due_amount,
        o.payment_status,
        o.delivery_status,
        o.date,
        c.name as customer_name,
        c.address as customer_address,
        c.status as customer_status,
        c.avatar_url as customer_avatar_url,
        p.image_url as productIcon, 
        p.product_link as productLink
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      LEFT JOIN products p ON o.service_name = p.name 
      WHERE o.id = ? OR o.id = ? OR o.id = ? OR o.share_token = ?
    `, [id, ordId, cleanId, id]);

    if (orders.length > 0) {
       const order = orders[0];
       const customerId = order.customer_id;
       const [contacts] = await conn.execute('SELECT * FROM customer_contacts WHERE customer_id = ?', [customerId]);
       return res.json({ type: 'order', data: order, contacts, companySettings });
    }

    // Try to find in subscriptions (by ID or secure share_token)
    const [subs] = await conn.execute(`
      SELECT 
        s.id,
        s.share_token,
        s.customer_id,
        s.service_name,
        s.plan,
        s.activation_date,
        s.renewal_date,
        s.amount,
        s.paid_amount,
        s.due_amount,
        s.status as subscription_status,
        s.service_account_id,
        s.assigned_email,
        s.supplier_id,
        s.supplier_name,
        c.name as customer_name,
        c.address as customer_address,
        c.status as customer_status,
        c.avatar_url as customer_avatar_url,
        p.image_url as productIcon, 
        p.product_link as productLink,
        sa.email as inventory_slot_email
      FROM subscriptions s 
      LEFT JOIN customers c ON s.customer_id = c.id 
      LEFT JOIN products p ON s.service_name = p.name 
      LEFT JOIN service_accounts sa ON s.service_account_id = sa.id
      WHERE s.id = ? OR s.id = ? OR s.id = ? OR s.share_token = ?
    `, [id, subId, cleanId, id]);

    if (subs.length > 0) {
       const sub = subs[0];
       const customerId = sub.customer_id;
       const [contacts] = await conn.execute('SELECT * FROM customer_contacts WHERE customer_id = ?', [customerId]);
       return res.json({ type: 'subscription', data: sub, contacts, companySettings });
    }

    res.status(404).json({ error: 'Invoice not found' });
  } catch (err) {
    console.error('Invoice data error:', err.message);
    res.status(500).json({ error: err.message });
  } finally {
    if (conn) await conn.end();
  }
});

// ===============================================
// EMAIL INTEGRATION
// ===============================================

const nodemailer = require('nodemailer');

app.post('/api/send-email', async (req, res) => {
  const { to, subject, html, text } = req.body;
  if (!to || !subject || !html) {
    return res.status(400).json({ error: 'Missing to, subject, or html in request body' });
  }

  // Validate recipient email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(to.trim())) {
    return res.status(400).json({ error: 'Invalid recipient email address format: ' + to });
  }

  try {
    const conn = await getConn();
    const [settingsRows] = await conn.execute('SELECT company_name, smtp_host, smtp_port, smtp_user, smtp_pass FROM company_settings LIMIT 1');
    await conn.end();

    if (settingsRows.length === 0 || !settingsRows[0].smtp_host || !settingsRows[0].smtp_user || !settingsRows[0].smtp_pass) {
      return res.status(500).json({ error: 'SMTP credentials are not configured in Settings.' });
    }

    const { company_name, smtp_host, smtp_port, smtp_user, smtp_pass } = settingsRows[0];

    const transporter = nodemailer.createTransport({
      host: smtp_host,
      port: Number(smtp_port) || 465,
      secure: Number(smtp_port) === 465,
      auth: {
        user: smtp_user,
        pass: smtp_pass,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Generate clean plain-text fallback by stripping HTML tags
    const plainText = text || html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
                                  .replace(/<[^>]+>/g, ' ')
                                  .replace(/\s+/g, ' ')
                                  .trim();

    const info = await transporter.sendMail({
      from: `"${company_name || 'MS Digital Store'}" <${smtp_user}>`,
      replyTo: smtp_user,
      to: to.trim(),
      subject: subject,
      text: plainText,
      html: html,
      headers: {
        'X-Mailer': 'MS-Digital-CRM',
        'X-Priority': '1 (Highest)',
        'Importance': 'high'
      }
    });

    console.log(`✅ Email sent successfully to ${to} (Message-ID: ${info.messageId})`);
    res.json({ message: 'Email sent successfully', messageId: info.messageId });
  } catch (error) {
    console.error('Email send error:', error);
    res.status(500).json({ error: error.message });
  }
});



// System Hot-Restart Endpoint (triggers Passenger process respawn)
app.post('/api/system/restart', (req, res) => {
  const secret = req.headers['x-deploy-secret'] || req.query.secret;
  if (!process.env.DEPLOY_SECRET || secret !== process.env.DEPLOY_SECRET) {
    return res.status(403).json({ error: 'Unauthorized restart request' });
  }
  res.json({ success: true, message: 'Server worker restarting with latest files...' });
  setTimeout(() => {
    console.log('🔄 Hot-restart triggered. Exiting worker to respawn...');
    process.exit(0);
  }, 300);
});

// Global Express Error Handler (handles body-parser JSON syntax errors, multer errors, etc.)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.warn('⚠️ Bad JSON payload received from client');
    return res.status(400).json({ error: 'Invalid JSON format in request body' });
  }
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Serve Frontend SPA static assets and HTML
const fsSync = require('fs');
const possibleDistDirs = [
  path.resolve(__dirname, '../frontend/dist'),
  path.resolve(__dirname, 'frontend/dist'),
  path.resolve(process.cwd(), 'frontend/dist'),
  path.resolve(process.cwd(), 'dist'),
  path.resolve(process.cwd())
];

for (const dir of possibleDistDirs) {
  if (fsSync.existsSync(dir)) {
    app.use(express.static(dir, {
      maxAge: '1h',
      setHeaders: (res, path) => {
        if (path.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      }
    }));
  }
}

app.get(/.*/, (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  for (const dir of possibleDistDirs) {
    const indexPath = path.join(dir, 'index.html');
    if (fsSync.existsSync(indexPath)) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(indexPath);
    }
  }
  next();
});

// Process Level Crash Protections
process.on('uncaughtException', (err) => {
  console.error('⚠️ Process Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Process Unhandled Rejection at:', promise, 'reason:', reason);
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`✅ MS Digital CRM Unified Server running on port/socket ${PORT}`);
  initAuthTables();
  try {
    cronService.start();
  } catch (err) {
    console.warn('Cron init warning:', err.message);
  }
});

// Keep process active
setInterval(() => {}, 1000 * 60 * 60);

module.exports = app;
