const ftp = require('basic-ftp');
const fs = require('fs');

async function uploadHtaccess() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    const htaccessContent = `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION
PassengerAppRoot "/home/msdigita/crm.msdigitalstore.com"
PassengerBaseURI "/"
PassengerNodejs "/home/msdigita/nodevenv/crm.msdigitalstore.com/20/bin/node"
PassengerAppType node
PassengerStartupFile backend/server.js
PassengerAppLogFile "/home/msdigita/crm.msdigitalstore.com/passenger.log"
# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION

# Disable LiteSpeed and Browser HTML Cache
<IfModule LiteSpeed>
  CacheDisable public /
  CacheDisable private /
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "\\.(html|htm)$">
    Header set Cache-Control "no-cache, no-store, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
  </FilesMatch>
</IfModule>
`;
    
    const tmpFile = 'tmp_htaccess';
    fs.writeFileSync(tmpFile, htaccessContent, 'utf8');
    await client.uploadFrom(tmpFile, '.htaccess');
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    console.log('✅ .htaccess uploaded successfully!');

    // Trigger passenger restart
    await client.ensureDir('tmp');
    fs.writeFileSync(tmpFile, String(Date.now()));
    await client.uploadFrom(tmpFile, 'tmp/restart.txt');
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    console.log('🔄 Restart signal sent to Passenger via tmp/restart.txt!');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    client.close();
  }
}

uploadHtaccess();
