const ftp = require('basic-ftp');
const fs = require('fs');

async function auditLiveSource() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    console.log('📡 Connected via FTP directly to Root Application Directory!');

    // 1. Check Root Directory
    const rootList = await client.list();
    console.log('\n--- 📂 Root Files & Directories ---');
    for (const item of rootList) {
      console.log(`- ${item.name} (${item.isDirectory ? 'DIR' : 'FILE'}, ${item.size} bytes)`);
    }

    // 2. Check Backend Directory
    const backendList = await client.list('backend');
    console.log('\n--- 📂 Backend Files & Directories ---');
    for (const item of backendList) {
      console.log(`- backend/${item.name} (${item.isDirectory ? 'DIR' : 'FILE'}, ${item.size} bytes)`);
    }

    // 3. Check Backend Services
    const servicesList = await client.list('backend/services');
    console.log('\n--- 📂 Backend Services ---');
    for (const item of servicesList) {
      console.log(`- backend/services/${item.name} (${item.size} bytes)`);
    }

    // 4. Check Assets Directory (Frontend Build)
    const assetsList = await client.list('assets');
    console.log('\n--- 📂 Frontend Assets (JS/CSS Bundle) ---');
    console.log(`Total build assets: ${assetsList.length} files`);
    for (const item of assetsList.slice(0, 10)) {
      console.log(`- assets/${item.name} (${item.size} bytes)`);
    }

    // 5. Download and inspect passenger.log
    if (rootList.some(i => i.name === 'passenger.log')) {
      await client.downloadTo('live_passenger.log', 'passenger.log');
      const logContent = fs.readFileSync('live_passenger.log', 'utf8');
      console.log('\n--- 📜 Recent Passenger Live Logs (Last 1000 chars) ---');
      console.log(logContent.slice(-1000));
    }

  } catch (err) {
    console.error('Audit Error:', err.message);
  } finally {
    client.close();
  }
}

auditLiveSource();
