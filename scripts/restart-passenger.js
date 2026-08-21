const ftp = require('basic-ftp');
const path = require('path');
const fs = require('fs');

async function restartPassenger() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    console.log("Creating tmp/restart.txt to restart Passenger...");
    await client.ensureDir("tmp");
    
    // Upload restart.txt with current timestamp
    const tempFile = path.resolve(__dirname, '../publish/tmp_restart.txt');
    fs.writeFileSync(tempFile, String(Date.now()));
    await client.uploadFrom(tempFile, "restart.txt");
    if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    
    console.log("✅ Passenger restart triggered via tmp/restart.txt!");
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    client.close();
  }
}

restartPassenger();
