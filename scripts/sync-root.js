const ftp = require('basic-ftp');
const path = require('path');
const fs = require('fs');

async function syncRootFiles() {
  const client = new ftp.Client();
  const files = ['app.js', 'server.js', '.htaccess'];
  
  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    for (const file of files) {
      const src = path.resolve(__dirname, '../publish', file);
      if (fs.existsSync(src)) {
        console.log(`Uploading ${file}...`);
        await client.uploadFrom(src, file);
      }
    }
    console.log("✅ All root sync files uploaded successfully!");
  } catch (err) {
    console.error("Upload error:", err.message);
  } finally {
    client.close();
  }
}

syncRootFiles();
