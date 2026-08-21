const ftp = require('basic-ftp');
const path = require('path');
const fs = require('fs');

// Protected remote files and folders that must NEVER be deleted automatically
const PROTECTED_REMOTE_NAMES = [
  'node_modules',
  'uploads',
  'baileys_auth_info',
  '.ftpquota',
  '.env',
  'tmp',
  'passenger.log',
  'stderr.log',
  'error.log',
  'whatsapp_messages.json',
  'whatsapp_contacts.json',
  'whatsapp_history.json',
  'facebook_config.json'
];

async function cleanOrphanedFiles(client, localDir, remoteDir = "") {
  try {
    await client.ensureDir(remoteDir || "/");
    const remoteList = await client.list();
    const localEntries = fs.existsSync(localDir) ? fs.readdirSync(localDir) : [];

    for (const remoteItem of remoteList) {
      if (remoteItem.name === '.' || remoteItem.name === '..') continue;
      if (PROTECTED_REMOTE_NAMES.includes(remoteItem.name)) continue;

      const existsLocally = localEntries.includes(remoteItem.name);
      const remoteItemPath = remoteDir ? `${remoteDir}/${remoteItem.name}` : remoteItem.name;

      if (!existsLocally) {
        if (remoteItem.isDirectory) {
          console.log(`🗑️ Auto-cleaning deleted remote folder: ${remoteItemPath}`);
          try {
            await client.removeDir(remoteItem.name);
          } catch (e) {
            console.warn(`Could not remove dir ${remoteItemPath}:`, e.message);
          }
        } else {
          console.log(`🗑️ Auto-cleaning deleted remote file: ${remoteItemPath}`);
          try {
            await client.remove(remoteItem.name);
          } catch (e) {
            console.warn(`Could not remove file ${remoteItemPath}:`, e.message);
          }
        }
      }
    }
  } catch (err) {
    console.warn("Cleanup warning:", err.message);
  }
}

async function runDeploy() {
  const client = new ftp.Client();
  client.ftp.verbose = true;
  client.ftp.timeout = 60000; // 60 seconds
  
  const publishDir = path.resolve(__dirname, '../../publish');
  if (!fs.existsSync(publishDir)) {
    console.error("❌ publish directory not found:", publishDir);
    return;
  }

  console.log("🚀 Starting High-Speed FTP Sync to cPanel Server...");

  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });

    console.log("📡 Connected to FTP server.");

    // Clean remote root of deleted artifacts
    await cleanOrphanedFiles(client, publishDir, "");

    // High-speed bulk upload from publish directory
    console.log("⬆️ Uploading all updated files and assets to live website...");
    await client.cd("/");
    await client.uploadFromDir(publishDir);

    // Trigger Passenger restart
    await client.ensureDir("tmp");
    const tempFile = path.resolve(__dirname, '../../publish/tmp_restart.txt');
    fs.writeFileSync(tempFile, String(Date.now()));
    await client.uploadFrom(tempFile, "restart.txt");
    if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);

    console.log("✅ High-Speed Deployment Completed! All files live on cPanel.");
    console.log("🔄 Live Server Auto-Restarted (Zero Downtime).");
  } catch (err) {
    console.error("❌ Deployment error:", err.message);
  } finally {
    client.close();
  }
}

runDeploy();
