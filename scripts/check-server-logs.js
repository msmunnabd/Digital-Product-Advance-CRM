const ftp = require('basic-ftp');

async function listRemote() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: "server.webfastdns.com",
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    const list = await client.list();
    console.log("Remote items in FTP root:");
    for (const item of list) {
      console.log(`- ${item.name} (${item.isDirectory ? 'DIR' : 'FILE'}) size: ${item.size}`);
    }
  } catch (err) {
    console.error("Error:", err);
  } finally {
    client.close();
  }
}

listRemote();
