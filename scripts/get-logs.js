const ftp = require('basic-ftp');
const fs = require('fs');

async function downloadLogs() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    const rootList = await client.list();
    const backendList = await client.list('backend');
    const allFiles = [...rootList.map(f => ({...f, path: f.name})), ...backendList.map(f => ({...f, path: 'backend/' + f.name}))];
    const hasNodeModules = allFiles.some(f => f.path.includes('node_modules'));
    console.log("Has node_modules?", hasNodeModules);
    console.log("All items:", allFiles.map(f => f.path));
    
    for (const f of allFiles) {
      if (f.name.endsWith('.log') || f.name.includes('error') || f.name.includes('stderr') || f.name === '.env') {
        console.log(`Downloading: ${f.path}`);
        await client.downloadTo(f.name, f.path);
        console.log(`Content of ${f.path}:\n`, fs.readFileSync(f.name, 'utf8'));
      }
    }
  } catch (err) {
    console.error("Error:", err);
  } finally {
    client.close();
  }
}

downloadLogs();
