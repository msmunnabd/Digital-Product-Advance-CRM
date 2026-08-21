const ftp = require('basic-ftp');
const fs = require('fs');

async function fixHtaccess() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    const cleanHtaccess = `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION BEGIN
PassengerAppRoot "/home/msdigita/crm.msdigitalstore.com"
PassengerBaseURI "/"
PassengerNodejs "/home/msdigita/nodevenv/crm.msdigitalstore.com/20/bin/node"
PassengerAppType node
PassengerStartupFile backend/server.js
PassengerAppLogFile "/home/msdigita/crm.msdigitalstore.com/passenger.log"
# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION END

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

# DO NOT REMOVE OR MODIFY. CLOUDLINUX ENV VARS CONFIGURATION BEGIN
<IfModule Litespeed>
SetEnv DB_HOST localhost
SetEnv DB_USER msdigita_crm
SetEnv DB_NAME msdigita_crm
SetEnv JWT_SECRET ms_digital_store_crm_secret_key_2026
SetEnv NODE_ENV production
SetEnv DB_PASSWORD Aa@220225223
</IfModule>
# DO NOT REMOVE OR MODIFY. CLOUDLINUX ENV VARS CONFIGURATION END
`;

    fs.writeFileSync('clean_htaccess.txt', cleanHtaccess, 'utf8');
    await client.uploadFrom('clean_htaccess.txt', '.htaccess');
    if (fs.existsSync('clean_htaccess.txt')) fs.unlinkSync('clean_htaccess.txt');
    console.log('✅ Clean .htaccess uploaded successfully!');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    client.close();
  }
}

fixHtaccess();
