const ftp = require('basic-ftp');
const fs = require('fs');

async function checkPassengerLog() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    const list = await client.list();
    console.log('Files in root:', list.map(i => `${i.name} (${i.size} bytes)`));

    for (const item of list) {
      if (item.name.includes('.log') || item.name.includes('stderr') || item.name === 'restart.txt') {
        await client.downloadTo('remote_' + item.name, item.name);
        console.log(`=== ${item.name} ===:\n`, fs.readFileSync('remote_' + item.name, 'utf8'));
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    client.close();
  }
}

checkPassengerLog();
