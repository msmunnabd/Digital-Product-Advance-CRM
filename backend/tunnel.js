const localtunnel = require('localtunnel');

const subdomain = 'msdigital-crm-7225';

async function startTunnel() {
  try {
    const tunnel = await localtunnel({ port: 3000, subdomain });
    console.log(`\n========================================`);
    console.log(`🚀 PUBLIC WEBHOOK URL IS READY:`);
    console.log(`${tunnel.url}/api/facebook/webhook`);
    console.log(`========================================\n`);

    tunnel.on('close', () => {
      console.log('Tunnel closed. Reconnecting in 3s...');
      setTimeout(startTunnel, 3000);
    });

    tunnel.on('error', (err) => {
      console.error('Tunnel error:', err.message);
      setTimeout(startTunnel, 3000);
    });
  } catch (e) {
    console.error('Failed to create tunnel:', e.message);
    setTimeout(startTunnel, 3000);
  }
}

startTunnel();
