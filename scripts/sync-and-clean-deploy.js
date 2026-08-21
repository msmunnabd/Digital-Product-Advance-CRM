const ftp = require('basic-ftp');
const fs = require('fs');
const path = require('path');

const publishDir = path.resolve(__dirname, '../../publish');

const PRESERVE_REMOTE_PATHS = [
  'node_modules',
  'backend/node_modules',
  'backend/baileys_auth_info',
  'backend/.env',
  '.env',
  'tmp',
  '.ftpquota',
  'passenger.log'
];

async function syncAndCleanDeploy() {
  const client = new ftp.Client();
  client.ftp.verbose = false;

  console.log('📡 [1/5] Connecting to cPanel via FTP (crm@msdigitalstore.com)...');

  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });

    console.log('✅ FTP Connected to Root Application Directory!');

    // Upload & Sync from publishDir to FTP root
    console.log('🚀 [2/5] Syncing fresh release files from publish folder to live server...');
    await client.uploadFromDir(publishDir);
    console.log('✅ All release files synced successfully!');

    // Clean up obsolete assets on remote server
    console.log('🧹 [3/5] Checking and cleaning obsolete files on live server...');
    
    // Clean old hashed assets in assets/
    const localAssetsDir = path.join(publishDir, 'assets');
    const localAssets = fs.existsSync(localAssetsDir) ? fs.readdirSync(localAssetsDir) : [];
    
    try {
      const remoteAssets = await client.list('assets');
      for (const rItem of remoteAssets) {
        if (!rItem.isDirectory && !localAssets.includes(rItem.name)) {
          console.log(`  🗑️ Removing obsolete asset: assets/${rItem.name}`);
          await client.remove(`assets/${rItem.name}`);
        }
      }
    } catch (e) {
      console.warn('  ⚠️ Asset cleanup notice:', e.message);
    }

    // Clean up temporary test files on remote root
    const testFilesToRemove = ['db_test.php', 'unzip_root.php', 'htaccess.bak', 'tmp_htaccess', 'temp_htaccess'];
    const remoteRootItems = await client.list();
    for (const item of remoteRootItems) {
      if (testFilesToRemove.includes(item.name)) {
        console.log(`  🗑️ Removing cleanup file: ${item.name}`);
        await client.remove(item.name);
      }
    }

    // [4/5] Touch restart.txt to restart passenger
    console.log('🔄 [4/5] Sending restart signal to Passenger (tmp/restart.txt)...');
    try {
      await client.ensureDir('tmp');
      const tmpRestart = 'tmp_restart.txt';
      fs.writeFileSync(tmpRestart, String(Date.now()));
      await client.uploadFrom(tmpRestart, 'tmp/restart.txt');
      if (fs.existsSync(tmpRestart)) fs.unlinkSync(tmpRestart);
      console.log('✅ Restart signal sent successfully!');
    } catch (e) {
      console.warn('  ⚠️ Restart touch notice:', e.message);
    }

    console.log('✨ [5/5] Deployment & Cleanup Complete!');
    console.log('🌐 Live CRM Subdomain: https://crm.msdigitalstore.com');

  } catch (err) {
    console.error('❌ Deployment Failed:', err.message);
  } finally {
    client.close();
  }
}

syncAndCleanDeploy();
