const ftp = require('basic-ftp');

async function testUsers() {
  const users = [
    'crm@crm.msdigitalstore.com',
    'crm@msdigitalstore.com',
    'manager@msdigitalstore.com',
    'crm',
    'msdigita'
  ];
  
  for (const user of users) {
    const client = new ftp.Client();
    try {
      await client.access({
        host: 'server.webfastdns.com',
        user: user,
        password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
        secure: false
      });
      console.log('🎉 SUCCESSFUL FTP LOGIN WITH USER:', user);
      const list = await client.list();
      console.log('Root files count:', list.length);
      console.log('Files:', list.map(i => i.name));
      client.close();
      return;
    } catch (err) {
      console.log(`Failed user [${user}]: ${err.message}`);
      client.close();
    }
  }
}

testUsers();
