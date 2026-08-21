const ftp = require('basic-ftp');
const path = require('path');
const fs = require('fs');

async function deployDirectFiles() {
  const client = new ftp.Client();
  client.ftp.verbose = true;
  
  const publishDir = path.resolve(__dirname, '../publish');
  if (!fs.existsSync(publishDir)) {
    console.error("❌ publish directory not found:", publishDir);
    return;
  }

  console.log("🚀 Uploading all extracted production files to cPanel via FTP...");
  
  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    console.log("Connected! Uploading directory structure...");
    await client.uploadFromDir(publishDir);
    console.log("✅ Successfully uploaded all files directly to cPanel!");
  } catch (err) {
    console.error("❌ Upload error:", err.message);
  } finally {
    client.close();
  }
}

deployDirectFiles();
